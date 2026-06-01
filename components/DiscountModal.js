// Discount Modal — percentage/flat discount with floor enforcement visual feedback
import React, { useState, useEffect } from 'react';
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
import { applyDiscount } from '../utils/discount';

export default function DiscountModal({ visible, onClose, item, onApply, onRequestOverride }) {
    const [discountType, setDiscountType] = useState('percentage');
    const [discountValue, setDiscountValue] = useState('');
    const [result, setResult] = useState(null);
    const [shakeAnim] = useState(new Animated.Value(0));

    useEffect(() => {
        if (visible) {
            setDiscountValue('');
            setResult(null);
        }
    }, [visible]);

    useEffect(() => {
        if (!discountValue || !item) {
            setResult(null);
            return;
        }

        const value = parseFloat(discountValue);
        if (isNaN(value) || value <= 0) {
            setResult(null);
            return;
        }

        const discResult = applyDiscount(
            item.unit_price,
            discountType,
            value,
            item.min_selling_price || item.unit_price
        );
        setResult(discResult);

        if (discResult.wasAutoCapped) {
            // Shake animation
            Animated.sequence([
                Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
                Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
                Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
                Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
            ]).start();
        }
    }, [discountValue, discountType]);

    const handleApply = () => {
        if (result) {
            onApply({
                product_id: item.product_id,
                discount_amount: result.discountAmount,
                final_price: result.finalPrice,
                was_auto_capped: result.wasAutoCapped,
            });
            onClose();
        }
    };

    if (!item) return null;

    return (
        <Modal visible={visible} transparent animationType="slide">
            <View style={styles.overlay}>
                <Animated.View style={[styles.content, { transform: [{ translateX: shakeAnim }] }]}>
                    <View style={styles.header}>
                        <Text style={styles.title}>Apply Discount</Text>
                        <TouchableOpacity onPress={onClose}>
                            <Ionicons name="close" size={24} color={COLORS.textSecondary} />
                        </TouchableOpacity>
                    </View>

                    <Text style={styles.productName}>{item.product_name}</Text>
                    <Text style={styles.currentPrice}>Current Price: ₹{item.unit_price.toFixed(2)}</Text>
                    {item.min_selling_price > 0 && (
                        <Text style={styles.floorPrice}>
                            Floor Price: ₹{item.min_selling_price.toFixed(2)}
                        </Text>
                    )}

                    {/* Discount Type Toggle */}
                    <View style={styles.toggleContainer}>
                        <TouchableOpacity
                            style={[styles.toggleButton, discountType === 'percentage' && styles.toggleActive]}
                            onPress={() => setDiscountType('percentage')}
                        >
                            <Ionicons name="trending-down" size={16} color={discountType === 'percentage' ? COLORS.textOnPrimary : COLORS.textSecondary} />
                            <Text style={[styles.toggleText, discountType === 'percentage' && styles.toggleTextActive]}>
                                Percentage (%)
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.toggleButton, discountType === 'flat' && styles.toggleActive]}
                            onPress={() => setDiscountType('flat')}
                        >
                            <Ionicons name="cash-outline" size={16} color={discountType === 'flat' ? COLORS.textOnPrimary : COLORS.textSecondary} />
                            <Text style={[styles.toggleText, discountType === 'flat' && styles.toggleTextActive]}>
                                Flat (₹)
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {/* Input */}
                    <TextInput
                        style={styles.input}
                        value={discountValue}
                        onChangeText={setDiscountValue}
                        placeholder={discountType === 'percentage' ? 'Enter % (e.g., 10)' : 'Enter amount (e.g., 50)'}
                        placeholderTextColor={COLORS.textTertiary}
                        keyboardType="decimal-pad"
                        autoFocus
                    />

                    {/* Result Preview */}
                    {result && (
                        <View style={styles.resultContainer}>
                            {result.wasAutoCapped && (
                                <View style={styles.warningBanner}>
                                    <Ionicons name="warning" size={18} color={COLORS.warningDark} />
                                    <Text style={styles.warningText}>
                                        Discount capped! Max allowed: {discountType === 'percentage'
                                            ? `${result.maxAllowedPercentage}%`
                                            : `₹${result.maxAllowedDiscount.toFixed(2)}`}
                                    </Text>
                                </View>
                            )}
                            <View style={styles.resultRow}>
                                <Text style={styles.resultLabel}>Discount:</Text>
                                <Text style={styles.resultValue}>-₹{result.discountAmount.toFixed(2)}</Text>
                            </View>
                            <View style={styles.resultRow}>
                                <Text style={styles.resultLabel}>Final Price:</Text>
                                <Text style={[styles.resultValue, styles.finalPrice]}>₹{result.finalPrice.toFixed(2)}</Text>
                            </View>
                        </View>
                    )}

                    {/* Actions */}
                    <View style={styles.actions}>
                        {result?.wasAutoCapped && onRequestOverride && (
                            <TouchableOpacity
                                style={styles.overrideButton}
                                onPress={() => {
                                    onRequestOverride(item);
                                    onClose();
                                }}
                            >
                                <Ionicons name="key-outline" size={16} color={COLORS.warning} />
                                <Text style={styles.overrideText}>Override with PIN</Text>
                            </TouchableOpacity>
                        )}
                        <TouchableOpacity
                            style={[styles.applyButton, !result && styles.disabledButton]}
                            onPress={handleApply}
                            disabled={!result}
                        >
                            <Text style={styles.applyText}>Apply Discount</Text>
                        </TouchableOpacity>
                    </View>
                </Animated.View>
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
        padding: SPACING.xxl,
        ...SHADOWS.lg,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: SPACING.lg,
    },
    title: {
        fontSize: FONT_SIZE.xl,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.textPrimary,
    },
    productName: {
        fontSize: FONT_SIZE.body,
        fontWeight: FONT_WEIGHT.semibold,
        color: COLORS.textPrimary,
    },
    currentPrice: {
        fontSize: FONT_SIZE.md,
        color: COLORS.textSecondary,
        marginTop: 4,
    },
    floorPrice: {
        fontSize: FONT_SIZE.sm,
        color: COLORS.warning,
        marginTop: 2,
        fontWeight: FONT_WEIGHT.medium,
    },
    toggleContainer: {
        flexDirection: 'row',
        marginTop: SPACING.lg,
        backgroundColor: COLORS.background,
        borderRadius: BORDER_RADIUS.md,
        padding: 3,
    },
    toggleButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: SPACING.md,
        borderRadius: BORDER_RADIUS.sm,
        gap: SPACING.xs,
    },
    toggleActive: {
        backgroundColor: COLORS.primary,
        ...SHADOWS.sm,
    },
    toggleText: {
        fontSize: FONT_SIZE.md,
        color: COLORS.textSecondary,
        fontWeight: FONT_WEIGHT.medium,
    },
    toggleTextActive: {
        color: COLORS.textOnPrimary,
    },
    input: {
        borderWidth: 1.5,
        borderColor: COLORS.border,
        borderRadius: BORDER_RADIUS.md,
        padding: SPACING.lg,
        fontSize: FONT_SIZE.lg,
        color: COLORS.textPrimary,
        backgroundColor: COLORS.background,
        marginTop: SPACING.lg,
        fontWeight: FONT_WEIGHT.semibold,
    },
    resultContainer: {
        marginTop: SPACING.lg,
        backgroundColor: COLORS.background,
        borderRadius: BORDER_RADIUS.md,
        padding: SPACING.lg,
    },
    warningBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.warningSoft,
        padding: SPACING.md,
        borderRadius: BORDER_RADIUS.sm,
        gap: SPACING.sm,
        marginBottom: SPACING.md,
    },
    warningText: {
        color: COLORS.warningDark,
        fontSize: FONT_SIZE.sm,
        fontWeight: FONT_WEIGHT.medium,
        flex: 1,
    },
    resultRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 4,
    },
    resultLabel: {
        fontSize: FONT_SIZE.md,
        color: COLORS.textSecondary,
    },
    resultValue: {
        fontSize: FONT_SIZE.body,
        fontWeight: FONT_WEIGHT.semibold,
        color: COLORS.accent,
    },
    finalPrice: {
        fontSize: FONT_SIZE.xl,
        color: COLORS.primary,
        fontWeight: FONT_WEIGHT.bold,
    },
    actions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: SPACING.md,
        marginTop: SPACING.xl,
    },
    overrideButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: SPACING.lg,
        paddingVertical: SPACING.md,
        borderRadius: BORDER_RADIUS.md,
        borderWidth: 1.5,
        borderColor: COLORS.warning,
        gap: SPACING.xs,
    },
    overrideText: {
        color: COLORS.warning,
        fontWeight: FONT_WEIGHT.semibold,
        fontSize: FONT_SIZE.md,
    },
    applyButton: {
        backgroundColor: COLORS.primary,
        paddingHorizontal: SPACING.xxl,
        paddingVertical: SPACING.md,
        borderRadius: BORDER_RADIUS.md,
    },
    disabledButton: {
        opacity: 0.4,
    },
    applyText: {
        color: COLORS.textOnPrimary,
        fontWeight: FONT_WEIGHT.semibold,
        fontSize: FONT_SIZE.body,
    },
});
