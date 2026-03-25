// Payment Sheet — UPI QR + Cash payment flow
import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    TextInput,
    Modal,
    ScrollView,
    Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';
import { COLORS, SPACING, FONT_SIZE, FONT_WEIGHT, BORDER_RADIUS, SHADOWS } from '../constants/theme';
import { buildUpiDeepLink } from '../utils/upi';

export default function PaymentSheet({
    visible,
    onClose,
    grandTotal,
    storeName,
    upiId,
    onPaymentComplete,
}) {
    const [paymentMethod, setPaymentMethod] = useState(null);
    const [upiLink, setUpiLink] = useState(null);
    const [cashTendered, setCashTendered] = useState('');
    const [upiRef, setUpiRef] = useState('');

    useEffect(() => {
        if (visible) {
            setPaymentMethod(null);
            setUpiLink(null);
            setCashTendered('');
            setUpiRef('');
        }
    }, [visible]);

    const generateQR = () => {
        try {
            const deepLink = buildUpiDeepLink({
                upiId,
                storeName,
                amount: grandTotal,
                transactionRef: `RS-${Date.now()}`,
            });
            setUpiLink(deepLink);
        } catch (error) {
            Alert.alert('Error', 'Failed to generate UPI link');
        }
    };

    const handleSelectUPI = () => {
        setPaymentMethod('UPI');
        if (upiId) {
            generateQR();
        } else {
            Alert.alert('No UPI ID', 'Please set up a UPI ID in Settings first.');
        }
    };

    const handleMarkAsPaid = () => {
        onPaymentComplete({
            payment_method: 'UPI',
            upi_ref: upiRef || null,
        });
    };

    const handleCashPayment = () => {
        const tendered = parseFloat(cashTendered);
        if (isNaN(tendered) || tendered < grandTotal) {
            Alert.alert('Insufficient Amount', `Amount must be at least ₹${grandTotal.toFixed(2)}`);
            return;
        }
        onPaymentComplete({
            payment_method: 'CASH',
            upi_ref: null,
        });
    };

    const changeAmount = () => {
        const tendered = parseFloat(cashTendered);
        if (isNaN(tendered) || tendered < grandTotal) return 0;
        return tendered - grandTotal;
    };

    return (
        <Modal visible={visible} transparent animationType="slide">
            <View style={styles.overlay}>
                <View style={styles.content}>
                    {/* Header */}
                    <View style={styles.header}>
                        <TouchableOpacity
                            onPress={paymentMethod ? () => setPaymentMethod(null) : onClose}
                        >
                            <Ionicons
                                name={paymentMethod ? 'arrow-back' : 'close'}
                                size={24}
                                color={COLORS.textSecondary}
                            />
                        </TouchableOpacity>
                        <Text style={styles.title}>Payment</Text>
                        <View style={{ width: 24 }} />
                    </View>

                    {/* Total */}
                    <View style={styles.totalSection}>
                        <Text style={styles.totalLabel}>Total Amount</Text>
                        <Text style={styles.totalAmount}>₹{grandTotal.toFixed(2)}</Text>
                    </View>

                    {!paymentMethod ? (
                        /* Method Selection */
                        <View style={styles.methodsContainer}>
                            <TouchableOpacity style={styles.methodCard} onPress={handleSelectUPI}>
                                <View style={[styles.methodIcon, { backgroundColor: COLORS.upiBackground }]}>
                                    <Ionicons name="qr-code-outline" size={32} color={COLORS.upiGreen} />
                                </View>
                                <Text style={styles.methodTitle}>UPI QR</Text>
                                <Text style={styles.methodDesc}>Show QR to customer</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.methodCard}
                                onPress={() => setPaymentMethod('CASH')}
                            >
                                <View style={[styles.methodIcon, { backgroundColor: COLORS.cashBackground }]}>
                                    <Ionicons name="cash-outline" size={32} color={COLORS.cashAmber} />
                                </View>
                                <Text style={styles.methodTitle}>Cash</Text>
                                <Text style={styles.methodDesc}>Cash payment</Text>
                            </TouchableOpacity>
                        </View>
                    ) : paymentMethod === 'UPI' ? (
                        /* UPI QR Flow */
                        <ScrollView contentContainerStyle={styles.upiContainer}>
                            {upiLink ? (
                                <>
                                    <View style={styles.qrWrapper}>
                                        <QRCode
                                            value={upiLink}
                                            size={240}
                                            color="#000000"
                                            backgroundColor="#FFFFFF"
                                            ecl="M"
                                        />
                                    </View>
                                    <Text style={styles.upiHint}>Ask customer to scan and pay</Text>

                                    <TextInput
                                        style={styles.utrInput}
                                        value={upiRef}
                                        onChangeText={setUpiRef}
                                        placeholder="UTR / Reference (optional)"
                                        placeholderTextColor={COLORS.textTertiary}
                                    />

                                    <TouchableOpacity style={styles.markPaidButton} onPress={handleMarkAsPaid}>
                                        <Ionicons name="checkmark-circle" size={22} color={COLORS.textOnPrimary} />
                                        <Text style={styles.markPaidText}>Mark as Paid</Text>
                                    </TouchableOpacity>
                                </>
                            ) : null}
                        </ScrollView>
                    ) : (
                        /* Cash Flow */
                        <View style={styles.cashContainer}>
                            <Text style={styles.cashLabel}>Amount Tendered</Text>
                            <TextInput
                                style={styles.cashInput}
                                value={cashTendered}
                                onChangeText={setCashTendered}
                                placeholder="Enter amount received"
                                placeholderTextColor={COLORS.textTertiary}
                                keyboardType="decimal-pad"
                                autoFocus
                            />

                            {parseFloat(cashTendered) >= grandTotal && (
                                <View style={styles.changeContainer}>
                                    <Text style={styles.changeLabel}>Change to Return</Text>
                                    <Text style={styles.changeAmount}>₹{changeAmount().toFixed(2)}</Text>
                                </View>
                            )}

                            <TouchableOpacity
                                style={[
                                    styles.confirmCashButton,
                                    (!cashTendered || parseFloat(cashTendered) < grandTotal) && styles.disabledButton,
                                ]}
                                onPress={handleCashPayment}
                                disabled={!cashTendered || parseFloat(cashTendered) < grandTotal}
                            >
                                <Ionicons name="checkmark-circle" size={22} color={COLORS.textOnPrimary} />
                                <Text style={styles.confirmCashText}>Confirm Payment</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: COLORS.overlay,
        justifyContent: 'flex-end',
    },
    content: {
        backgroundColor: COLORS.surface,
        borderTopLeftRadius: BORDER_RADIUS.xl,
        borderTopRightRadius: BORDER_RADIUS.xl,
        minHeight: '60%',
        maxHeight: '90%',
        ...SHADOWS.lg,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: SPACING.xl,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.borderLight,
    },
    title: {
        fontSize: FONT_SIZE.xl,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.textPrimary,
    },
    totalSection: {
        alignItems: 'center',
        paddingVertical: SPACING.xl,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.borderLight,
    },
    totalLabel: {
        fontSize: FONT_SIZE.md,
        color: COLORS.textSecondary,
        marginBottom: SPACING.xs,
    },
    totalAmount: {
        fontSize: FONT_SIZE.hero,
        fontWeight: FONT_WEIGHT.extrabold,
        color: COLORS.primary,
    },
    methodsContainer: {
        flexDirection: 'row',
        padding: SPACING.xl,
        gap: SPACING.lg,
    },
    methodCard: {
        flex: 1,
        backgroundColor: COLORS.background,
        borderRadius: BORDER_RADIUS.lg,
        padding: SPACING.xl,
        alignItems: 'center',
        ...SHADOWS.sm,
    },
    methodIcon: {
        width: 64,
        height: 64,
        borderRadius: 32,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: SPACING.md,
    },
    methodTitle: {
        fontSize: FONT_SIZE.lg,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.textPrimary,
        marginBottom: 4,
    },
    methodDesc: {
        fontSize: FONT_SIZE.sm,
        color: COLORS.textTertiary,
    },
    upiContainer: {
        alignItems: 'center',
        padding: SPACING.xl,
    },
    qrLoading: {
        alignItems: 'center',
        paddingVertical: SPACING.xxxxl,
    },
    qrLoadingText: {
        marginTop: SPACING.lg,
        color: COLORS.textSecondary,
        fontSize: FONT_SIZE.md,
    },
    qrWrapper: {
        backgroundColor: COLORS.surface,
        padding: SPACING.xl,
        borderRadius: BORDER_RADIUS.lg,
        ...SHADOWS.md,
        marginBottom: SPACING.lg,
    },
    qrImage: {
        width: 240,
        height: 240,
    },
    upiHint: {
        fontSize: FONT_SIZE.md,
        color: COLORS.textSecondary,
        marginBottom: SPACING.xl,
    },
    utrInput: {
        width: '100%',
        borderWidth: 1.5,
        borderColor: COLORS.border,
        borderRadius: BORDER_RADIUS.md,
        padding: SPACING.lg,
        fontSize: FONT_SIZE.body,
        color: COLORS.textPrimary,
        backgroundColor: COLORS.background,
        marginBottom: SPACING.xl,
    },
    markPaidButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: COLORS.accent,
        paddingHorizontal: SPACING.xxxl,
        paddingVertical: SPACING.lg,
        borderRadius: BORDER_RADIUS.full,
        gap: SPACING.sm,
        width: '100%',
        ...SHADOWS.md,
    },
    markPaidText: {
        color: COLORS.textOnPrimary,
        fontSize: FONT_SIZE.lg,
        fontWeight: FONT_WEIGHT.bold,
    },
    cashContainer: {
        padding: SPACING.xl,
    },
    cashLabel: {
        fontSize: FONT_SIZE.body,
        fontWeight: FONT_WEIGHT.semibold,
        color: COLORS.textPrimary,
        marginBottom: SPACING.md,
    },
    cashInput: {
        borderWidth: 1.5,
        borderColor: COLORS.border,
        borderRadius: BORDER_RADIUS.md,
        padding: SPACING.lg,
        fontSize: FONT_SIZE.xxl,
        color: COLORS.textPrimary,
        backgroundColor: COLORS.background,
        fontWeight: FONT_WEIGHT.bold,
        textAlign: 'center',
    },
    changeContainer: {
        alignItems: 'center',
        marginTop: SPACING.xl,
        padding: SPACING.lg,
        backgroundColor: COLORS.accentSoft,
        borderRadius: BORDER_RADIUS.md,
    },
    changeLabel: {
        fontSize: FONT_SIZE.md,
        color: COLORS.textSecondary,
        marginBottom: SPACING.xs,
    },
    changeAmount: {
        fontSize: FONT_SIZE.xxxl,
        fontWeight: FONT_WEIGHT.extrabold,
        color: COLORS.accent,
    },
    confirmCashButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: COLORS.accent,
        paddingVertical: SPACING.lg,
        borderRadius: BORDER_RADIUS.full,
        gap: SPACING.sm,
        marginTop: SPACING.xl,
        ...SHADOWS.md,
    },
    disabledButton: {
        opacity: 0.4,
    },
    confirmCashText: {
        color: COLORS.textOnPrimary,
        fontSize: FONT_SIZE.lg,
        fontWeight: FONT_WEIGHT.bold,
    },
});
