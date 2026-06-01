// Barcode Scanner Component — uses expo-camera
// Supports three scan modes: Batch Scan, Tap to Scan, Manual Entry
import React, { useState, useEffect, useRef, useCallback, forwardRef, useImperativeHandle } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    TextInput,
    Animated,
    Dimensions,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Audio } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZE, FONT_WEIGHT, BORDER_RADIUS, SHADOWS } from '../constants/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const MODES = {
    BATCH: 'batch',     // Continuous auto-scan, beeps once per product
    TAP: 'tap',         // Camera live, scans only when user taps capture button
    MANUAL: 'manual',   // Type barcode manually
};

const BarcodeScanner = forwardRef(({ onScan, onOpenWeightModal, onClose, continuous = false, hideInternalTapButton = false, onModeChange, onTapReadyChange }, ref) => {
    const [permission, requestPermission] = useCameraPermissions();
    const [scanned, setScanned] = useState(false);
    const [scanMode, setScanMode] = useState(continuous ? MODES.BATCH : MODES.TAP);
    const [manualCode, setManualCode] = useState('');
    const [flashAnim] = useState(new Animated.Value(0));
    const [tapReady, setTapReady] = useState(false);    // tap mode: waiting for barcode
    const [lastTapResult, setLastTapResult] = useState(null); // show last scanned code in tap mode

    useImperativeHandle(ref, () => ({
        triggerTap: () => setTapReady(true)
    }));

    useEffect(() => {
        if (onModeChange) onModeChange(scanMode);
    }, [scanMode]);

    useEffect(() => {
        if (onTapReadyChange) onTapReadyChange(tapReady);
    }, [tapReady]);
    const beepRef = useRef(null);
    const lastScannedRef = useRef(null);   // tracks barcode currently in frame (batch mode)
    const resetTimerRef = useRef(null);    // timer to detect barcode leaving frame (batch mode)

    // Load beep sound (programmatic short beep)
    useEffect(() => {
        const loadBeep = async () => {
            try {
                await Audio.setAudioModeAsync({
                    playsInSilentModeIOS: true,
                    shouldDuckAndroid: true,
                });
                // Generate a simple beep WAV in base64
                const sampleRate = 8000;
                const duration = 0.15; // 150ms
                const frequency = 3000; // 3kHz
                const numSamples = Math.floor(sampleRate * duration);
                const samples = new Array(numSamples);
                for (let i = 0; i < numSamples; i++) {
                    samples[i] = Math.floor(127 + 100 * Math.sin(2 * Math.PI * frequency * i / sampleRate));
                }

                // WAV header (44 bytes) + PCM data
                const dataSize = numSamples;
                const fileSize = 36 + dataSize;
                const header = [
                    82, 73, 70, 70,  // "RIFF"
                    fileSize & 0xff, (fileSize >> 8) & 0xff, (fileSize >> 16) & 0xff, (fileSize >> 24) & 0xff,
                    87, 65, 86, 69,  // "WAVE"
                    102, 109, 116, 32,  // "fmt "
                    16, 0, 0, 0,  // chunk size
                    1, 0,  // audio format (PCM)
                    1, 0,  // mono
                    sampleRate & 0xff, (sampleRate >> 8) & 0xff, 0, 0,  // sample rate
                    sampleRate & 0xff, (sampleRate >> 8) & 0xff, 0, 0,  // byte rate
                    1, 0,  // block align
                    8, 0,  // bits per sample
                    100, 97, 116, 97,  // "data"
                    dataSize & 0xff, (dataSize >> 8) & 0xff, (dataSize >> 16) & 0xff, (dataSize >> 24) & 0xff,
                ];

                const wavBytes = [...header, ...samples];
                const base64 = btoa(String.fromCharCode(...wavBytes));
                const uri = `data:audio/wav;base64,${base64}`;

                const { sound } = await Audio.Sound.createAsync(
                    { uri },
                    { shouldPlay: false }
                );
                beepRef.current = sound;
            } catch (err) {
                console.warn('Could not load beep sound:', err);
            }
        };
        loadBeep();
        return () => {
            if (beepRef.current) {
                beepRef.current.unloadAsync();
            }
            if (resetTimerRef.current) {
                clearTimeout(resetTimerRef.current);
            }
        };
    }, []);

    // Flash animation on scan
    const triggerFlash = () => {
        Animated.sequence([
            Animated.timing(flashAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
            Animated.timing(flashAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
        ]).start();
    };

    const playBeep = () => {
        if (beepRef.current) {
            beepRef.current.replayAsync().catch(() => { });
        }
    };

    // Reset batch tracking when switching modes
    useEffect(() => {
        lastScannedRef.current = null;
        if (resetTimerRef.current) {
            clearTimeout(resetTimerRef.current);
            resetTimerRef.current = null;
        }
        setTapReady(false);
        setLastTapResult(null);
        setScanned(false);
    }, [scanMode]);

    const handleBarCodeScanned = useCallback(({ type, data }) => {
        if (scanMode === MODES.BATCH) {
            // ── Batch mode: single-beep-per-product logic ──
            if (resetTimerRef.current) {
                clearTimeout(resetTimerRef.current);
            }

            // Same barcode still in frame → restart "left frame" timer, skip beep
            if (lastScannedRef.current === data) {
                resetTimerRef.current = setTimeout(() => {
                    lastScannedRef.current = null;
                }, 3000);
                return;
            }

            // New barcode detected
            lastScannedRef.current = data;
            triggerFlash();
            playBeep();
            if (onScan) onScan(data);

            // Start "left frame" timer
            resetTimerRef.current = setTimeout(() => {
                lastScannedRef.current = null;
            }, 3000);

        } else if (scanMode === MODES.TAP) {
            // ── Tap mode: only process if user has tapped the capture button ──
            if (!tapReady) return;

            triggerFlash();
            playBeep();
            setTapReady(false);
            setLastTapResult(data);
            if (onScan) onScan(data);

            // Auto-reset tap result label after 2s
            setTimeout(() => setLastTapResult(null), 2000);
        }
        // Manual mode: camera scanning is disabled (handler not attached)
    }, [scanMode, tapReady, onScan]);

    const handleManualSubmit = () => {
        if (manualCode.trim()) {
            playBeep();
            triggerFlash();
            onScan(manualCode.trim());
            setManualCode('');
        }
    };

    // Should the camera scanner be active?
    const isCameraScanning = scanMode === MODES.BATCH || (scanMode === MODES.TAP && tapReady);

    if (!permission) {
        return (
            <View style={styles.container}>
                <Text style={styles.loadingText}>Requesting camera permission...</Text>
            </View>
        );
    }

    if (!permission.granted) {
        return (
            <View style={styles.permissionContainer}>
                <Ionicons name="camera-outline" size={64} color={COLORS.textTertiary} />
                <Text style={styles.permissionTitle}>Camera Access Required</Text>
                <Text style={styles.permissionText}>
                    RetailScan Pro needs camera access to scan barcodes
                </Text>
                <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
                    <Text style={styles.permissionButtonText}>Grant Permission</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.manualEntryLink}
                    onPress={() => setScanMode(MODES.MANUAL)}
                >
                    <Text style={styles.manualEntryLinkText}>Enter code manually instead</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* Camera area — shown in batch and tap modes */}
            {(scanMode === MODES.BATCH || scanMode === MODES.TAP) ? (
                <View style={styles.cameraWrapper}>
                    <CameraView
                        style={StyleSheet.absoluteFillObject}
                        facing="back"
                        barcodeScannerSettings={{
                            barcodeTypes: [
                                'ean13', 'ean8', 'upc_a', 'upc_e',
                                'code128', 'code39', 'code93',
                                'codabar', 'itf14', 'qr',
                            ],
                        }}
                        onBarcodeScanned={isCameraScanning ? handleBarCodeScanned : undefined}
                    />

                    {/* Scan overlay */}
                    <View style={[styles.overlay, StyleSheet.absoluteFillObject]} pointerEvents="none">
                        <View style={styles.topOverlay} />
                        <View style={styles.middleRow}>
                            <View style={styles.sideOverlay} />
                            <View style={styles.scanArea}>
                                <View style={[styles.corner, styles.topLeft]} />
                                <View style={[styles.corner, styles.topRight]} />
                                <View style={[styles.corner, styles.bottomLeft]} />
                                <View style={[styles.corner, styles.bottomRight]} />
                            </View>
                            <View style={styles.sideOverlay} />
                        </View>
                        <View style={styles.bottomOverlay}>
                            <Text style={styles.scanHint}>
                                {scanMode === MODES.BATCH
                                    ? 'Batch mode — auto-scanning'
                                    : tapReady
                                        ? 'Point at barcode…'
                                        : lastTapResult
                                            ? `✓ Scanned: ${lastTapResult}`
                                            : 'Tap the button to scan'}
                            </Text>
                        </View>
                    </View>

                    {/* Flash animation */}
                    <Animated.View
                        style={[styles.flashOverlay, { opacity: flashAnim }]}
                        pointerEvents="none"
                    />

                    {/* Tap-to-scan capture button — overlaid on camera */}
                    {scanMode === MODES.TAP && !hideInternalTapButton && (
                        <View style={styles.tapButtonContainer} pointerEvents="box-none">
                            <TouchableOpacity
                                style={[
                                    styles.captureButton,
                                    tapReady && styles.captureButtonActive,
                                ]}
                                onPress={() => setTapReady(true)}
                                activeOpacity={0.7}
                            >
                                <View style={[
                                    styles.captureButtonInner,
                                    tapReady && styles.captureButtonInnerActive,
                                ]}>
                                    <Ionicons
                                        name={tapReady ? 'radio-button-on' : 'scan-outline'}
                                        size={28}
                                        color={tapReady ? COLORS.danger : COLORS.textOnPrimary}
                                    />
                                </View>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>
            ) : (
                /* Manual entry area — shown in manual mode */
                <View style={styles.manualEntryContainer}>
                    <Ionicons name="search-outline" size={48} color={COLORS.textTertiary} style={{ marginBottom: SPACING.lg }} />
                    <Text style={styles.manualEntryTitle}>Search or Enter Code</Text>
                    <View style={styles.manualInputRow}>
                        <TextInput
                            style={styles.manualInput}
                            value={manualCode}
                            onChangeText={setManualCode}
                            placeholder="Type product name or barcode..."
                            placeholderTextColor={COLORS.textTertiary}
                            autoFocus
                            keyboardType="default"
                            returnKeyType="search"
                            onSubmitEditing={handleManualSubmit}
                        />
                        <TouchableOpacity
                            style={[
                                styles.manualSubmitButton,
                                !manualCode.trim() && styles.manualSubmitButtonDisabled,
                            ]}
                            onPress={handleManualSubmit}
                            disabled={!manualCode.trim()}
                        >
                            <Ionicons name="arrow-forward" size={22} color={COLORS.textOnPrimary} />
                        </TouchableOpacity>
                    </View>
                </View>
            )}

            {/* Mode selector bar */}
            <View style={styles.modeBar}>
                <TouchableOpacity
                    style={[styles.modeButton, scanMode === MODES.BATCH && styles.modeButtonActive]}
                    onPress={() => setScanMode(MODES.BATCH)}
                >
                    <Ionicons
                        name="layers-outline"
                        size={20}
                        color={scanMode === MODES.BATCH ? COLORS.primary : COLORS.textTertiary}
                    />
                    <Text style={[
                        styles.modeLabel,
                        scanMode === MODES.BATCH && styles.modeLabelActive,
                    ]}>Batch</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.modeButton, scanMode === MODES.TAP && styles.modeButtonActive]}
                    onPress={() => setScanMode(MODES.TAP)}
                >
                    <Ionicons
                        name="scan-outline"
                        size={20}
                        color={scanMode === MODES.TAP ? COLORS.primary : COLORS.textTertiary}
                    />
                    <Text style={[
                        styles.modeLabel,
                        scanMode === MODES.TAP && styles.modeLabelActive,
                    ]}>Tap Scan</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.modeButton, scanMode === MODES.MANUAL && styles.modeButtonActive]}
                    onPress={() => setScanMode(MODES.MANUAL)}
                >
                    <Ionicons
                        name="search-outline"
                        size={20}
                        color={scanMode === MODES.MANUAL ? COLORS.primary : COLORS.textTertiary}
                    />
                    <Text style={[
                        styles.modeLabel,
                        scanMode === MODES.MANUAL && styles.modeLabelActive,
                    ]}>Manual</Text>
                </TouchableOpacity>

                {/* <TouchableOpacity
                    style={styles.modeButton}
                    onPress={() => onOpenWeightModal && onOpenWeightModal()}
                >
                    <Ionicons
                        name="scale-outline"
                        size={20}
                        color={COLORS.textTertiary}
                    />
                    <Text style={styles.modeLabel}>Weight</Text>
                </TouchableOpacity> */}
                
                {!!onOpenWeightModal && (
                    <TouchableOpacity
                        style={styles.modeButton}
                        onPress={() => onOpenWeightModal()}
                    >
                        <Ionicons
                            name="scale-outline"
                            size={20}
                            color={COLORS.textTertiary}
                        />
                        <Text style={styles.modeLabel}>Weight</Text>
                    </TouchableOpacity>
                )}

                {onClose && (
                    <TouchableOpacity style={styles.modeCloseButton} onPress={onClose}>
                        <Ionicons name="close" size={20} color={COLORS.danger} />
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );
});

const SCAN_AREA_SIZE = SCREEN_WIDTH * 0.65;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.scannerOverlay,
    },
    cameraWrapper: {
        flex: 1,
        position: 'relative',
    },
    overlay: {
        flex: 1,
    },
    topOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
    },
    middleRow: {
        flexDirection: 'row',
    },
    sideOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
    },
    scanArea: {
        width: SCAN_AREA_SIZE,
        height: SCAN_AREA_SIZE * 0.6,
        position: 'relative',
    },
    corner: {
        position: 'absolute',
        width: 24,
        height: 24,
        borderColor: COLORS.primary,
        borderWidth: 3,
    },
    topLeft: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0 },
    topRight: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0 },
    bottomLeft: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0 },
    bottomRight: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0 },
    bottomOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        alignItems: 'center',
        paddingTop: SPACING.xl,
    },
    scanHint: {
        color: COLORS.textOnPrimary,
        fontSize: FONT_SIZE.md,
        fontWeight: FONT_WEIGHT.medium,
        textAlign: 'center',
        paddingHorizontal: SPACING.xl,
    },
    flashOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: COLORS.surface,
    },

    // ── Tap-to-scan capture button ──
    tapButtonContainer: {
        position: 'absolute',
        bottom: SPACING.section,
        left: 0,
        right: 0,
        alignItems: 'center',
    },
    captureButton: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(255,255,255,0.3)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: 'rgba(255,255,255,0.7)',
        ...SHADOWS.glow,
    },
    captureButtonActive: {
        borderColor: COLORS.danger,
        backgroundColor: 'rgba(255,80,80,0.25)',
    },
    captureButtonInner: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    captureButtonInnerActive: {
        backgroundColor: 'rgba(255,80,80,0.2)',
    },

    // ── Manual entry area ──
    manualEntryContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: COLORS.background,
        paddingHorizontal: SPACING.xxl,
    },
    manualEntryTitle: {
        fontSize: FONT_SIZE.lg,
        fontWeight: FONT_WEIGHT.semibold,
        color: COLORS.textSecondary,
        marginBottom: SPACING.xl,
    },
    manualInputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
        gap: SPACING.sm,
    },
    manualInput: {
        flex: 1,
        borderWidth: 1.5,
        borderColor: COLORS.border,
        borderRadius: BORDER_RADIUS.md,
        padding: SPACING.lg,
        fontSize: FONT_SIZE.body,
        color: COLORS.textPrimary,
        backgroundColor: COLORS.surface,
    },
    manualSubmitButton: {
        width: 48,
        height: 48,
        borderRadius: BORDER_RADIUS.md,
        backgroundColor: COLORS.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    manualSubmitButtonDisabled: {
        opacity: 0.4,
    },

    // ── Mode selector bar ──
    modeBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: SPACING.md,
        paddingHorizontal: SPACING.lg,
        backgroundColor: COLORS.surface,
        gap: SPACING.xs,
        ...SHADOWS.md,
    },
    modeButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: SPACING.sm,
        paddingHorizontal: SPACING.md,
        borderRadius: BORDER_RADIUS.full,
        gap: 6,
        backgroundColor: 'transparent',
    },
    modeButtonActive: {
        backgroundColor: COLORS.primarySoft,
    },
    modeLabel: {
        fontSize: FONT_SIZE.xs,
        fontWeight: FONT_WEIGHT.semibold,
        color: COLORS.textTertiary,
    },
    modeLabelActive: {
        color: COLORS.primary,
    },
    modeCloseButton: {
        padding: SPACING.sm,
        marginLeft: SPACING.xs,
    },

    // ── Permission / loading ──
    loadingText: {
        color: COLORS.textOnPrimary,
        fontSize: FONT_SIZE.body,
        textAlign: 'center',
        marginTop: 100,
    },
    permissionContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: COLORS.background,
        padding: SPACING.xxxl,
    },
    permissionTitle: {
        fontSize: FONT_SIZE.xl,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.textPrimary,
        marginTop: SPACING.xl,
        marginBottom: SPACING.sm,
    },
    permissionText: {
        fontSize: FONT_SIZE.body,
        color: COLORS.textSecondary,
        textAlign: 'center',
        marginBottom: SPACING.xxl,
    },
    permissionButton: {
        backgroundColor: COLORS.primary,
        paddingHorizontal: SPACING.xxxl,
        paddingVertical: SPACING.lg,
        borderRadius: BORDER_RADIUS.full,
    },
    permissionButtonText: {
        color: COLORS.textOnPrimary,
        fontWeight: FONT_WEIGHT.semibold,
        fontSize: FONT_SIZE.body,
    },
    manualEntryLink: {
        marginTop: SPACING.xl,
    },
    manualEntryLinkText: {
        color: COLORS.primary,
        fontSize: FONT_SIZE.md,
        fontWeight: FONT_WEIGHT.medium,
    },
});

export default BarcodeScanner;

