// Receipt Preview Component — displays after transaction completion
import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Alert,
    ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZE, FONT_WEIGHT, BORDER_RADIUS, SHADOWS } from '../constants/theme';
import { generateReceiptHtml, exportReceiptPdf, shareReceipt } from '../utils/receipt';

export default function ReceiptPreview({
    storeName,
    transaction,
    items,
    onNewSale,
}) {
    const [exporting, setExporting] = useState(false);

    const date = new Date(transaction.created_at);
    const formattedDate = date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
    const formattedTime = date.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
    });

    const handleExportPdf = async () => {
        setExporting(true);
        try {
            const html = generateReceiptHtml({
                storeName,
                transaction,
                items,
                paymentMethod: transaction.payment_method,
                upiRef: transaction.upi_ref,
            });
            const uri = await exportReceiptPdf(html);
            await shareReceipt(uri);
        } catch (error) {
            Alert.alert('Error', 'Failed to export receipt');
        } finally {
            setExporting(false);
        }
    };

    const handleWhatsAppShare = async () => {
        setExporting(true);
        try {
            const html = generateReceiptHtml({
                storeName,
                transaction,
                items,
                paymentMethod: transaction.payment_method,
                upiRef: transaction.upi_ref,
            });
            const uri = await exportReceiptPdf(html);
            await shareReceipt(uri);
        } catch (error) {
            Alert.alert('Error', 'Failed to share receipt');
        } finally {
            setExporting(false);
        }
    };

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
            {/* Success Header */}
            <View style={styles.successHeader}>
                <View style={styles.successIcon}>
                    <Ionicons name="checkmark-circle" size={56} color={COLORS.accent} />
                </View>
                <Text style={styles.successTitle}>Payment Successful!</Text>
                <Text style={styles.successAmount}>₹{transaction.grand_total.toFixed(2)}</Text>
                <View style={[styles.paymentBadge, transaction.payment_method === 'UPI' ? styles.upiBadge : styles.cashBadge]}>
                    <Ionicons
                        name={transaction.payment_method === 'UPI' ? 'qr-code-outline' : 'cash-outline'}
                        size={14}
                        color={transaction.payment_method === 'UPI' ? COLORS.upiGreen : COLORS.cashAmber}
                    />
                    <Text style={[styles.paymentBadgeText, { color: transaction.payment_method === 'UPI' ? COLORS.upiGreen : COLORS.cashAmber }]}>
                        {transaction.payment_method}
                    </Text>
                </View>
            </View>

            {/* Receipt Card */}
            <View style={styles.receiptCard}>
                <View style={styles.receiptHeader}>
                    <Text style={styles.storeName}>{storeName}</Text>
                    <Text style={styles.receiptDate}>{formattedDate} • {formattedTime}</Text>
                    <Text style={styles.invoiceId}>Receipt #{transaction.receipt_number || transaction.id.substring(0, 8).toUpperCase()}</Text>
                </View>

                {/* Items list */}
                <View style={styles.itemsSection}>
                    <View style={styles.itemHeader}>
                        <Text style={[styles.itemHeaderText, { flex: 2 }]}>Item</Text>
                        <Text style={[styles.itemHeaderText, { flex: 0.5, textAlign: 'center' }]}>Qty</Text>
                        <Text style={[styles.itemHeaderText, { flex: 1, textAlign: 'right' }]}>Price</Text>
                        <Text style={[styles.itemHeaderText, { flex: 1, textAlign: 'right' }]}>Total</Text>
                    </View>
                    {items.map((item, index) => (
                        <View key={index} style={styles.itemRow}>
                            <Text style={[styles.itemText, { flex: 2 }]} numberOfLines={1}>{item.product_name}</Text>
                            <Text style={[styles.itemText, { flex: 0.5, textAlign: 'center' }]}>{item.quantity}</Text>
                            <Text style={[styles.itemText, { flex: 1, textAlign: 'right' }]}>₹{item.unit_price.toFixed(2)}</Text>
                            <Text style={[styles.itemText, { flex: 1, textAlign: 'right' }]}>₹{item.line_total.toFixed(2)}</Text>
                        </View>
                    ))}
                </View>

                {/* Totals */}
                <View style={styles.totalsSection}>
                    <View style={styles.totalRow}>
                        <Text style={styles.totalLabel}>Subtotal</Text>
                        <Text style={styles.totalValue}>₹{transaction.subtotal.toFixed(2)}</Text>
                    </View>
                    {transaction.discount_total > 0 && (
                        <View style={styles.totalRow}>
                            <Text style={[styles.totalLabel, { color: COLORS.accent }]}>Discount</Text>
                            <Text style={[styles.totalValue, { color: COLORS.accent }]}>
                                -₹{transaction.discount_total.toFixed(2)}
                            </Text>
                        </View>
                    )}
                    <View style={[styles.totalRow, styles.grandTotalRow]}>
                        <Text style={styles.grandTotalLabel}>Total</Text>
                        <Text style={styles.grandTotalValue}>₹{transaction.grand_total.toFixed(2)}</Text>
                    </View>
                </View>

                {transaction.upi_ref && (
                    <Text style={styles.upiRefText}>UTR: {transaction.upi_ref}</Text>
                )}
            </View>

            {/* Actions */}
            <View style={styles.actions}>
                <TouchableOpacity style={styles.shareButton} onPress={handleExportPdf} disabled={exporting}>
                    {exporting ? (
                        <ActivityIndicator size="small" color={COLORS.primary} />
                    ) : (
                        <>
                            <Ionicons name="document-outline" size={20} color={COLORS.primary} />
                            <Text style={styles.shareButtonText}>PDF</Text>
                        </>
                    )}
                </TouchableOpacity>

                <TouchableOpacity style={styles.shareButton} onPress={handleWhatsAppShare} disabled={exporting}>
                    <Ionicons name="logo-whatsapp" size={20} color="#25D366" />
                    <Text style={[styles.shareButtonText, { color: '#25D366' }]}>WhatsApp</Text>
                </TouchableOpacity>
            </View>

            {/* New Sale */}
            <TouchableOpacity style={styles.newSaleButton} onPress={onNewSale}>
                <Ionicons name="add-circle-outline" size={22} color={COLORS.textOnPrimary} />
                <Text style={styles.newSaleText}>New Sale</Text>
            </TouchableOpacity>

            <Text style={styles.footer}>Powered by RetailScan Pro</Text>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    contentContainer: {
        padding: SPACING.xl,
        paddingBottom: SPACING.xxxxl,
    },
    successHeader: {
        alignItems: 'center',
        paddingVertical: SPACING.xxl,
    },
    successIcon: {
        marginBottom: SPACING.md,
    },
    successTitle: {
        fontSize: FONT_SIZE.xxl,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.textPrimary,
        marginBottom: SPACING.sm,
    },
    successAmount: {
        fontSize: FONT_SIZE.hero,
        fontWeight: FONT_WEIGHT.extrabold,
        color: COLORS.primary,
        marginBottom: SPACING.md,
    },
    paymentBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.xs,
        paddingHorizontal: SPACING.lg,
        paddingVertical: SPACING.xs,
        borderRadius: BORDER_RADIUS.full,
    },
    upiBadge: {
        backgroundColor: COLORS.upiBackground,
    },
    cashBadge: {
        backgroundColor: COLORS.cashBackground,
    },
    paymentBadgeText: {
        fontWeight: FONT_WEIGHT.semibold,
        fontSize: FONT_SIZE.sm,
    },
    receiptCard: {
        backgroundColor: COLORS.surface,
        borderRadius: BORDER_RADIUS.lg,
        padding: SPACING.xl,
        ...SHADOWS.md,
    },
    receiptHeader: {
        alignItems: 'center',
        paddingBottom: SPACING.lg,
        borderBottomWidth: 2,
        borderBottomColor: COLORS.primary,
    },
    storeName: {
        fontSize: FONT_SIZE.xl,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.primary,
    },
    receiptDate: {
        fontSize: FONT_SIZE.sm,
        color: COLORS.textTertiary,
        marginTop: 4,
    },
    invoiceId: {
        fontSize: FONT_SIZE.sm,
        color: COLORS.textTertiary,
        marginTop: 2,
    },
    itemsSection: {
        paddingTop: SPACING.lg,
    },
    itemHeader: {
        flexDirection: 'row',
        paddingBottom: SPACING.sm,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.borderLight,
    },
    itemHeaderText: {
        fontSize: FONT_SIZE.xs,
        fontWeight: FONT_WEIGHT.semibold,
        color: COLORS.primary,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    itemRow: {
        flexDirection: 'row',
        paddingVertical: SPACING.sm,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.borderLight,
    },
    itemText: {
        fontSize: FONT_SIZE.md,
        color: COLORS.textPrimary,
    },
    totalsSection: {
        borderTopWidth: 2,
        borderTopColor: COLORS.textPrimary,
        paddingTop: SPACING.md,
        marginTop: SPACING.sm,
    },
    totalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 4,
    },
    totalLabel: {
        fontSize: FONT_SIZE.md,
        color: COLORS.textSecondary,
    },
    totalValue: {
        fontSize: FONT_SIZE.md,
        fontWeight: FONT_WEIGHT.semibold,
        color: COLORS.textPrimary,
    },
    grandTotalRow: {
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
        paddingTop: SPACING.sm,
        marginTop: SPACING.xs,
    },
    grandTotalLabel: {
        fontSize: FONT_SIZE.lg,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.textPrimary,
    },
    grandTotalValue: {
        fontSize: FONT_SIZE.xl,
        fontWeight: FONT_WEIGHT.extrabold,
        color: COLORS.primary,
    },
    upiRefText: {
        fontSize: FONT_SIZE.sm,
        color: COLORS.textTertiary,
        textAlign: 'center',
        marginTop: SPACING.md,
    },
    actions: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: SPACING.lg,
        marginTop: SPACING.xl,
    },
    shareButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.sm,
        paddingHorizontal: SPACING.xl,
        paddingVertical: SPACING.md,
        backgroundColor: COLORS.surface,
        borderRadius: BORDER_RADIUS.full,
        ...SHADOWS.sm,
    },
    shareButtonText: {
        fontSize: FONT_SIZE.md,
        fontWeight: FONT_WEIGHT.semibold,
        color: COLORS.primary,
    },
    newSaleButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: COLORS.primary,
        paddingVertical: SPACING.lg,
        borderRadius: BORDER_RADIUS.full,
        gap: SPACING.sm,
        marginTop: SPACING.xl,
        ...SHADOWS.lg,
    },
    newSaleText: {
        color: COLORS.textOnPrimary,
        fontSize: FONT_SIZE.lg,
        fontWeight: FONT_WEIGHT.bold,
    },
    footer: {
        textAlign: 'center',
        color: COLORS.textTertiary,
        fontSize: FONT_SIZE.xs,
        marginTop: SPACING.xl,
    },
});
