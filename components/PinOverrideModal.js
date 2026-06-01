// PIN Override Modal — 4-digit PIN entry with verification
import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    TextInput,
    Modal,
    Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZE, FONT_WEIGHT, BORDER_RADIUS, SHADOWS } from '../constants/theme';
import { verifyManagerPin } from '../db/settings';

export default function PinOverrideModal({ visible, onClose, onSuccess, onFail }) {
    const [pin, setPin] = useState('');
    const [error, setError] = useState('');
    const [verifying, setVerifying] = useState(false);
    const [shakeAnim] = useState(new Animated.Value(0));
    const inputRef = useRef(null);

    useEffect(() => {
        if (visible) {
            setPin('');
            setError('');
            setTimeout(() => inputRef.current?.focus(), 300);
        }
    }, [visible]);

    const handlePinChange = async (value) => {
        // Only allow digits
        const cleaned = value.replace(/[^0-9]/g, '');
        if (cleaned.length > 4) return;
        setPin(cleaned);
        setError('');

        // Auto-verify when 4 digits entered
        if (cleaned.length === 4) {
            setVerifying(true);
            try {
                const result = await verifyManagerPin(cleaned);
                if (result.valid) {
                    onSuccess();
                    onClose();
                } else {
                    setError('Incorrect PIN');
                    setPin('');
                    // Shake animation
                    Animated.sequence([
                        Animated.timing(shakeAnim, { toValue: 15, duration: 50, useNativeDriver: true }),
                        Animated.timing(shakeAnim, { toValue: -15, duration: 50, useNativeDriver: true }),
                        Animated.timing(shakeAnim, { toValue: 15, duration: 50, useNativeDriver: true }),
                        Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
                    ]).start();
                    if (onFail) onFail();
                }
            } catch (e) {
                setError('Verification failed');
                setPin('');
            } finally {
                setVerifying(false);
            }
        }
    };

    return (
        <Modal visible={visible} transparent animationType="fade">
            <View style={styles.overlay}>
                <Animated.View style={[styles.content, { transform: [{ translateX: shakeAnim }] }]}>
                    <View style={styles.iconContainer}>
                        <Ionicons name="shield-checkmark" size={40} color={COLORS.primary} />
                    </View>

                    <Text style={styles.title}>Manager Override</Text>
                    <Text style={styles.subtitle}>Enter 4-digit Manager PIN to approve</Text>

                    {/* Hidden text input for keyboard */}
                    <TextInput
                        ref={inputRef}
                        style={styles.hiddenInput}
                        value={pin}
                        onChangeText={handlePinChange}
                        keyboardType="number-pad"
                        maxLength={4}
                        secureTextEntry
                    />

                    {/* PIN dots display */}
                    <TouchableOpacity
                        style={styles.dotsContainer}
                        onPress={() => inputRef.current?.focus()}
                        activeOpacity={0.8}
                    >
                        {[0, 1, 2, 3].map((i) => (
                            <View
                                key={i}
                                style={[
                                    styles.dot,
                                    pin.length > i && styles.dotFilled,
                                    error && styles.dotError,
                                ]}
                            />
                        ))}
                    </TouchableOpacity>

                    {error ? (
                        <Text style={styles.errorText}>{error}</Text>
                    ) : verifying ? (
                        <Text style={styles.verifyingText}>Verifying...</Text>
                    ) : null}

                    <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
                        <Text style={styles.cancelText}>Cancel</Text>
                    </TouchableOpacity>
                </Animated.View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: COLORS.overlay,
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        backgroundColor: COLORS.surface,
        borderRadius: BORDER_RADIUS.xl,
        padding: SPACING.xxxl,
        alignItems: 'center',
        width: '80%',
        maxWidth: 340,
        ...SHADOWS.xl,
    },
    iconContainer: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: COLORS.primarySoft,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: SPACING.lg,
    },
    title: {
        fontSize: FONT_SIZE.xl,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.textPrimary,
        marginBottom: SPACING.xs,
    },
    subtitle: {
        fontSize: FONT_SIZE.md,
        color: COLORS.textSecondary,
        textAlign: 'center',
        marginBottom: SPACING.xxl,
    },
    hiddenInput: {
        position: 'absolute',
        opacity: 0,
        height: 0,
        width: 0,
    },
    dotsContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: SPACING.lg,
        marginBottom: SPACING.xxl,
    },
    dot: {
        width: 18,
        height: 18,
        borderRadius: 9,
        borderWidth: 2,
        borderColor: COLORS.border,
        backgroundColor: COLORS.background,
    },
    dotFilled: {
        backgroundColor: COLORS.primary,
        borderColor: COLORS.primary,
    },
    dotError: {
        borderColor: COLORS.danger,
        backgroundColor: COLORS.dangerSoft,
    },
    errorText: {
        color: COLORS.danger,
        fontSize: FONT_SIZE.md,
        fontWeight: FONT_WEIGHT.medium,
        marginBottom: SPACING.lg,
    },
    verifyingText: {
        color: COLORS.textSecondary,
        fontSize: FONT_SIZE.md,
        marginBottom: SPACING.lg,
    },
    cancelButton: {
        paddingHorizontal: SPACING.xxl,
        paddingVertical: SPACING.md,
    },
    cancelText: {
        color: COLORS.textSecondary,
        fontSize: FONT_SIZE.body,
        fontWeight: FONT_WEIGHT.medium,
    },
});
