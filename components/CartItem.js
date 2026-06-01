// Cart Item Component — shows product in cart with quantity controls
import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZE, FONT_WEIGHT, BORDER_RADIUS, SHADOWS } from '../constants/theme';

export default function CartItem({ item, onIncrement, onDecrement, onRemove, onDiscount, onEditQuantity }) {
    const hasDiscount = item.discount_amount > 0;
    const [localQty, setLocalQty] = React.useState(String(Number.isInteger(item.quantity) ? item.quantity : item.quantity.toFixed(3)));

    React.useEffect(() => {
        setLocalQty(String(Number.isInteger(item.quantity) ? item.quantity : item.quantity.toFixed(3)));
    }, [item.quantity]);

    return (
        <View style={styles.container}>
            <View style={styles.topRow}>
                <View style={styles.productInfo}>
                    <Text style={styles.productName} numberOfLines={1}>{item.product_name}</Text>
                    <Text style={styles.priceText}>
                        ₹{item.unit_price.toFixed(2)}
                        {hasDiscount && (
                            <Text style={styles.discountText}> → ₹{item.final_price.toFixed(2)}</Text>
                        )}
                    </Text>
                </View>
                <Text style={styles.lineTotal}>₹{item.line_total.toFixed(2)}</Text>
            </View>

            <View style={styles.bottomRow}>
                <View style={styles.quantityControls}>
                    <TouchableOpacity
                        style={styles.qtyButton}
                        onPress={() => onDecrement(item.product_id)}
                    >
                        <Ionicons name="remove" size={18} color={COLORS.textPrimary} />
                    </TouchableOpacity>
                    {/* <Text style={styles.qtyText}>
                        {Number.isInteger(item.quantity) ? item.quantity : item.quantity.toFixed(3)} {item.unit !== 'pcs' && item.unit ? item.unit : ''}
                    </Text> */}
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <TextInput
                            style={[
                                styles.qtyText, 
                                { padding: 0, minWidth: 40, borderBottomWidth: 1, borderColor: COLORS.border }
                            ]}
                            value={localQty}
                            onChangeText={setLocalQty}
                            keyboardType="numeric"
                            selectTextOnFocus
                            onBlur={() => {
                                const parsed = parseFloat(localQty);
                                if (!isNaN(parsed) && parsed > 0 && onEditQuantity) {
                                    onEditQuantity(item.product_id, parsed);
                                } else {
                                    setLocalQty(String(Number.isInteger(item.quantity) ? item.quantity : item.quantity.toFixed(3)));
                                }
                            }}
                            onSubmitEditing={(e) => {
                                const parsed = parseFloat(e.nativeEvent.text);
                                if (!isNaN(parsed) && parsed > 0 && onEditQuantity) {
                                    onEditQuantity(item.product_id, parsed);
                                } else {
                                    setLocalQty(String(Number.isInteger(item.quantity) ? item.quantity : item.quantity.toFixed(3)));
                                }
                            }}
                        />
                        {item.unit !== 'pcs' && item.unit && (
                            <Text style={{ color: COLORS.textPrimary, fontSize: FONT_SIZE.xs, fontWeight: FONT_WEIGHT.medium, marginLeft: 2 }}>
                                {item.unit}
                            </Text>
                        )}
                    </View>
                    <TouchableOpacity
                        style={styles.qtyButton}
                        onPress={() => onIncrement(item.product_id)}
                    >
                        <Ionicons name="add" size={18} color={COLORS.textPrimary} />
                    </TouchableOpacity>
                </View>

                <View style={styles.actions}>
                    {onDiscount && (
                        <TouchableOpacity
                            style={styles.actionButton}
                            onPress={() => onDiscount(item)}
                        >
                            <Ionicons name="pricetag-outline" size={16} color={COLORS.warning} />
                        </TouchableOpacity>
                    )}
                    <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => onRemove(item.product_id)}
                    >
                        <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
                    </TouchableOpacity>
                </View>
            </View>

            {hasDiscount && (
                <View style={styles.discountBadge}>
                    <Ionicons name="pricetag" size={10} color={COLORS.accent} />
                    <Text style={styles.discountBadgeText}>
                        -₹{(item.discount_amount * item.quantity).toFixed(2)} discount
                    </Text>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: COLORS.surface,
        borderRadius: BORDER_RADIUS.md,
        padding: SPACING.lg,
        marginBottom: SPACING.sm,
        ...SHADOWS.sm,
    },
    topRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    productInfo: {
        flex: 1,
        marginRight: SPACING.md,
    },
    productName: {
        fontSize: FONT_SIZE.body,
        fontWeight: FONT_WEIGHT.semibold,
        color: COLORS.textPrimary,
    },
    priceText: {
        fontSize: FONT_SIZE.sm,
        color: COLORS.textSecondary,
        marginTop: 2,
    },
    discountText: {
        color: COLORS.accent,
        fontWeight: FONT_WEIGHT.medium,
    },
    lineTotal: {
        fontSize: FONT_SIZE.lg,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.textPrimary,
    },
    bottomRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: SPACING.md,
    },
    quantityControls: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.background,
        borderRadius: BORDER_RADIUS.full,
        paddingHorizontal: SPACING.xs,
        paddingVertical: SPACING.xs,
    },
    qtyButton: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: COLORS.surface,
        justifyContent: 'center',
        alignItems: 'center',
        ...SHADOWS.sm,
    },
    qtyText: {
        fontSize: FONT_SIZE.body,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.textPrimary,
        marginHorizontal: SPACING.lg,
        minWidth: 24,
        textAlign: 'center',
    },
    actions: {
        flexDirection: 'row',
        gap: SPACING.sm,
    },
    actionButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: COLORS.background,
        justifyContent: 'center',
        alignItems: 'center',
    },
    discountBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginTop: SPACING.sm,
        paddingHorizontal: SPACING.sm,
        paddingVertical: 3,
        backgroundColor: COLORS.accentSoft,
        borderRadius: BORDER_RADIUS.full,
        alignSelf: 'flex-start',
    },
    discountBadgeText: {
        fontSize: FONT_SIZE.xs,
        color: COLORS.accent,
        fontWeight: FONT_WEIGHT.medium,
    },
});
