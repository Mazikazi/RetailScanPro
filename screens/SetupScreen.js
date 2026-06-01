// Setup Screen — First-time store configuration
import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    ScrollView,
    KeyboardAvoidingView,
    Platform,
    Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZE, FONT_WEIGHT, BORDER_RADIUS, SHADOWS } from '../constants/theme';
import { saveSettings } from '../db/settings';

export default function SetupScreen({ onSetupComplete }) {
    const [storeName, setStoreName] = useState('');
    const [upiId, setUpiId] = useState('');
    const [managerPin, setManagerPin] = useState('');
    const [confirmPin, setConfirmPin] = useState('');
    const [saving, setSaving] = useState(false);

    const handleSave = async () => {
        if (!storeName.trim()) {
            Alert.alert('Required', 'Please enter your store name');
            return;
        }

        if (managerPin && managerPin.length !== 4) {
            Alert.alert('Invalid PIN', 'Manager PIN must be exactly 4 digits');
            return;
        }

        if (managerPin && managerPin !== confirmPin) {
            Alert.alert('PIN Mismatch', 'PINs do not match. Please try again.');
            return;
        }

        setSaving(true);
        try {
            await saveSettings({
                store_name: storeName.trim(),
                upi_id: upiId.trim() || null,
                manager_pin: managerPin || null,
            });
            onSetupComplete();
        } catch (error) {
            Alert.alert('Error', 'Failed to save settings. Please try again.');
            console.error('Setup save error:', error);
        } finally {
            setSaving(false);
        }
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
                {/* Hero */}
                <View style={styles.hero}>
                    <View style={styles.iconCircle}>
                        <Ionicons name="storefront" size={40} color={COLORS.primary} />
                    </View>
                    <Text style={styles.heroTitle}>RetailScan Pro</Text>
                    <Text style={styles.heroSubtitle}>Let's set up your store</Text>
                </View>

                {/* Form */}
                <View style={styles.formCard}>
                    {/* Store Name */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Store Name *</Text>
                        <View style={styles.inputWrapper}>
                            <Ionicons name="business-outline" size={20} color={COLORS.textTertiary} style={styles.inputIcon} />
                            <TextInput
                                style={styles.input}
                                value={storeName}
                                onChangeText={setStoreName}
                                placeholder="e.g., Krishna General Store"
                                placeholderTextColor={COLORS.textTertiary}
                            />
                        </View>
                    </View>

                    {/* UPI ID */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>UPI ID (Optional)</Text>
                        <View style={styles.inputWrapper}>
                            <Ionicons name="qr-code-outline" size={20} color={COLORS.textTertiary} style={styles.inputIcon} />
                            <TextInput
                                style={styles.input}
                                value={upiId}
                                onChangeText={setUpiId}
                                placeholder="e.g., store@upi"
                                placeholderTextColor={COLORS.textTertiary}
                                autoCapitalize="none"
                            />
                        </View>
                        <Text style={styles.hint}>Required for UPI QR payments</Text>
                    </View>

                    {/* Manager PIN */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Manager PIN (Optional)</Text>
                        <View style={styles.inputWrapper}>
                            <Ionicons name="key-outline" size={20} color={COLORS.textTertiary} style={styles.inputIcon} />
                            <TextInput
                                style={styles.input}
                                value={managerPin}
                                onChangeText={(v) => setManagerPin(v.replace(/[^0-9]/g, '').slice(0, 4))}
                                placeholder="4-digit PIN"
                                placeholderTextColor={COLORS.textTertiary}
                                keyboardType="number-pad"
                                maxLength={4}
                                secureTextEntry
                            />
                        </View>
                        <Text style={styles.hint}>Used to override discount limits</Text>
                    </View>

                    {/* Confirm PIN */}
                    {managerPin.length > 0 && (
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Confirm PIN</Text>
                            <View style={styles.inputWrapper}>
                                <Ionicons name="shield-checkmark-outline" size={20} color={COLORS.textTertiary} style={styles.inputIcon} />
                                <TextInput
                                    style={styles.input}
                                    value={confirmPin}
                                    onChangeText={(v) => setConfirmPin(v.replace(/[^0-9]/g, '').slice(0, 4))}
                                    placeholder="Re-enter PIN"
                                    placeholderTextColor={COLORS.textTertiary}
                                    keyboardType="number-pad"
                                    maxLength={4}
                                    secureTextEntry
                                />
                            </View>
                        </View>
                    )}
                </View>

                {/* Save Button */}
                <TouchableOpacity
                    style={[styles.saveButton, saving && styles.disabledButton]}
                    onPress={handleSave}
                    disabled={saving}
                >
                    <Text style={styles.saveButtonText}>
                        {saving ? 'Setting up...' : 'Get Started'}
                    </Text>
                    {!saving && <Ionicons name="arrow-forward" size={20} color={COLORS.textOnPrimary} />}
                </TouchableOpacity>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    scrollContent: {
        flexGrow: 1,
        padding: SPACING.xl,
        paddingTop: SPACING.xxxxl + 20,
    },
    hero: {
        alignItems: 'center',
        marginBottom: SPACING.xxxl,
    },
    iconCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: COLORS.primarySoft,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: SPACING.lg,
    },
    heroTitle: {
        fontSize: FONT_SIZE.title,
        fontWeight: FONT_WEIGHT.extrabold,
        color: COLORS.primary,
        marginBottom: SPACING.xs,
    },
    heroSubtitle: {
        fontSize: FONT_SIZE.body,
        color: COLORS.textSecondary,
    },
    formCard: {
        backgroundColor: COLORS.surface,
        borderRadius: BORDER_RADIUS.lg,
        padding: SPACING.xl,
        ...SHADOWS.md,
    },
    inputGroup: {
        marginBottom: SPACING.xl,
    },
    label: {
        fontSize: FONT_SIZE.md,
        fontWeight: FONT_WEIGHT.semibold,
        color: COLORS.textPrimary,
        marginBottom: SPACING.sm,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: COLORS.border,
        borderRadius: BORDER_RADIUS.md,
        backgroundColor: COLORS.background,
    },
    inputIcon: {
        marginLeft: SPACING.md,
    },
    input: {
        flex: 1,
        padding: SPACING.lg,
        fontSize: FONT_SIZE.body,
        color: COLORS.textPrimary,
    },
    hint: {
        fontSize: FONT_SIZE.xs,
        color: COLORS.textTertiary,
        marginTop: SPACING.xs,
        marginLeft: SPACING.xs,
    },
    saveButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: COLORS.primary,
        paddingVertical: SPACING.lg,
        borderRadius: BORDER_RADIUS.full,
        marginTop: SPACING.xxl,
        gap: SPACING.sm,
        ...SHADOWS.lg,
    },
    disabledButton: {
        opacity: 0.6,
    },
    saveButtonText: {
        color: COLORS.textOnPrimary,
        fontSize: FONT_SIZE.lg,
        fontWeight: FONT_WEIGHT.bold,
    },
});
