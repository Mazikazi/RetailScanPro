import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZE, FONT_WEIGHT, BORDER_RADIUS, SHADOWS } from '../constants/theme';
import { getProductSalesInsights } from '../db/transactions';

export default function ProductInsightsScreen() {
    const [insightsTimeframe, setInsightsTimeframe] = useState('week');
    const [insightsData, setInsightsData] = useState([]);
    const [expandedInsightCategory, setExpandedInsightCategory] = useState(null);
    const [loading, setLoading] = useState(true);

    const loadInsights = useCallback(async (timeframe) => {
        setLoading(true);
        try {
            const data = await getProductSalesInsights(timeframe);
            setInsightsData(data);
        } catch (err) {
            console.error('Load insights error:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadInsights(insightsTimeframe);
        }, [insightsTimeframe, loadInsights])
    );

    // Group insights by category
    const groupedInsights = useMemo(() => {
        if (!insightsData || insightsData.length === 0) return [];

        const groups = {};
        insightsData.forEach(item => {
            const cat = item.category || 'Uncategorized';
            if (!groups[cat]) {
                groups[cat] = {
                    category: cat,
                    total_sold: 0,
                    items: []
                };
            }
            groups[cat].total_sold += item.sold_qty;
            groups[cat].items.push(item);
        });

        // Ensure each group's items are sorted by sold_qty
        Object.values(groups).forEach(g => {
             g.items.sort((a,b) => b.sold_qty - a.sold_qty);
        });

        // Sort categories by total_sold descending
        return Object.values(groups).sort((a, b) => b.total_sold - a.total_sold);
    }, [insightsData]);

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <View style={styles.header}>
                <View style={styles.headerLeft}>
                    <Ionicons name="trending-up-outline" size={24} color={COLORS.primary} />
                    <Text style={styles.headerTitle}>Product Insights</Text>
                </View>
                <Text style={styles.headerSubtitle}>Velocity & Restock</Text>
            </View>

            <View style={styles.filterContainer}>
                <View style={styles.timeframeTabs}>
                    {['day', 'week', 'month', '3months'].map(tf => (
                        <TouchableOpacity 
                            key={tf}
                            style={[styles.timeframeTab, insightsTimeframe === tf && styles.timeframeTabActive]}
                            onPress={() => setInsightsTimeframe(tf)}
                        >
                            <Text style={[styles.timeframeTabText, insightsTimeframe === tf && styles.timeframeTabTextActive]}>
                                {tf === 'day' ? 'Day' : tf === 'week' ? 'Week' : tf === 'month' ? 'Month' : '3 Months'}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                </View>
            ) : (
                <ScrollView contentContainerStyle={styles.scrollContent}>
                    {groupedInsights.length > 0 ? (
                        <View style={styles.card}>
                            {groupedInsights.map((group, index) => {
                                const isExpanded = expandedInsightCategory === group.category;
                                return (
                                    <View key={group.category} style={styles.categoryAccordionGroup}>
                                        <TouchableOpacity 
                                            style={styles.categoryAccordionHeader} 
                                            onPress={() => setExpandedInsightCategory(isExpanded ? null : group.category)}
                                        >
                                            <View style={styles.categoryAccordionHeaderLeft}>
                                                <Text style={styles.categoryAccordionTitle}>{group.category}</Text>
                                                <View style={styles.categoryAccordionBadge}>
                                                    <Text style={styles.categoryAccordionBadgeText}>{group.total_sold} Sold</Text>
                                                </View>
                                            </View>
                                            <Ionicons name={isExpanded ? "chevron-up" : "chevron-down"} size={18} color={COLORS.textTertiary} />
                                        </TouchableOpacity>

                                        {isExpanded && (
                                            <View style={styles.categoryAccordionContent}>
                                                <View style={styles.tableHeaderRow}>
                                                    <Text style={[styles.tableHeaderCell, { flex: 2 }]}>Product</Text>
                                                    <Text style={[styles.tableHeaderCell, { flex: 0.8, textAlign: 'center' }]}>Sold</Text>
                                                    <Text style={[styles.tableHeaderCell, { flex: 0.8, textAlign: 'right' }]}>Stock</Text>
                                                </View>
                                                {group.items.map((row, i) => (
                                                    <View key={row.product_id || i}>
                                                        <View style={styles.tableRow}>
                                                            <View style={{ flex: 2 }}>
                                                                <Text style={styles.tableCell} numberOfLines={1}>{row.product_name}</Text>
                                                            </View>
                                                            <Text style={[styles.tableCell, { flex: 0.8, textAlign: 'center', fontWeight: 'bold' }]}>{row.sold_qty}</Text>
                                                            <Text style={[styles.tableCell, { 
                                                                flex: 0.8, 
                                                                textAlign: 'right', 
                                                                color: row.current_stock <= row.sold_qty ? COLORS.danger : COLORS.textPrimary,
                                                                fontWeight: row.current_stock <= row.sold_qty ? 'bold' : 'normal'
                                                            }]}>
                                                                {row.current_stock}
                                                            </Text>
                                                        </View>
                                                        {i < group.items.length - 1 && <View style={styles.tableDivider} />}
                                                    </View>
                                                ))}
                                            </View>
                                        )}
                                        {index < groupedInsights.length - 1 && <View style={styles.categoryDivider} />}
                                    </View>
                                );
                            })}
                        </View>
                    ) : (
                        <View style={styles.emptyState}>
                            <Ionicons name="sad-outline" size={48} color={COLORS.borderLight} />
                            <Text style={styles.noData}>No products sold in this period.</Text>
                        </View>
                    )}
                </ScrollView>
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: SPACING.xl,
        paddingTop: SPACING.xl,
        paddingBottom: SPACING.sm,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.sm,
    },
    headerTitle: {
        fontSize: FONT_SIZE.xxl,
        fontWeight: FONT_WEIGHT.extrabold,
        color: COLORS.textPrimary,
    },
    headerSubtitle: {
        fontSize: FONT_SIZE.sm,
        color: COLORS.textTertiary,
        fontWeight: FONT_WEIGHT.medium,
    },
    filterContainer: {
        paddingHorizontal: SPACING.xl,
        paddingBottom: SPACING.sm,
    },
    timeframeTabs: {
        flexDirection: 'row',
        backgroundColor: COLORS.surface,
        borderRadius: BORDER_RADIUS.md,
        padding: 4,
        ...SHADOWS.sm,
    },
    timeframeTab: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: SPACING.md,
        borderRadius: BORDER_RADIUS.sm,
    },
    timeframeTabActive: {
        backgroundColor: COLORS.primarySoft,
    },
    timeframeTabText: {
        fontSize: FONT_SIZE.sm,
        fontWeight: FONT_WEIGHT.medium,
        color: COLORS.textTertiary,
    },
    timeframeTabTextActive: {
        color: COLORS.primary,
        fontWeight: FONT_WEIGHT.bold,
    },
    scrollContent: {
        padding: SPACING.xl,
        paddingBottom: SPACING.xxxxl,
    },
    card: {
        backgroundColor: COLORS.surface,
        borderRadius: BORDER_RADIUS.lg,
        padding: SPACING.xl,
        ...SHADOWS.sm,
    },
    categoryAccordionGroup: {
        marginBottom: 0,
    },
    categoryAccordionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: SPACING.md,
    },
    categoryAccordionHeaderLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.md,
    },
    categoryAccordionTitle: {
        fontSize: FONT_SIZE.body,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.textPrimary,
    },
    categoryAccordionBadge: {
        backgroundColor: COLORS.primarySoft,
        paddingHorizontal: SPACING.sm,
        paddingVertical: 2,
        borderRadius: BORDER_RADIUS.sm,
    },
    categoryAccordionBadgeText: {
        fontSize: FONT_SIZE.xs,
        fontWeight: FONT_WEIGHT.semibold,
        color: COLORS.primary,
    },
    categoryAccordionContent: {
        backgroundColor: COLORS.background,
        padding: SPACING.md,
        borderRadius: BORDER_RADIUS.md,
        marginTop: SPACING.xs,
        marginBottom: SPACING.sm,
    },
    categoryDivider: {
        height: 1,
        backgroundColor: COLORS.borderLight,
        marginVertical: 4,
    },
    tableHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingBottom: SPACING.sm,
        borderBottomWidth: 1.5,
        borderBottomColor: COLORS.borderLight,
        marginBottom: SPACING.xs,
    },
    tableHeaderCell: {
        fontSize: FONT_SIZE.xs,
        fontWeight: FONT_WEIGHT.semibold,
        color: COLORS.textTertiary,
        textTransform: 'uppercase',
    },
    tableRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: SPACING.sm,
    },
    tableCell: {
        fontSize: FONT_SIZE.sm,
        color: COLORS.textPrimary,
        fontWeight: FONT_WEIGHT.medium,
    },
    tableDivider: {
        height: 1,
        backgroundColor: COLORS.borderLight,
    },
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: SPACING.xxxxl,
        marginTop: SPACING.xxxl,
    },
    noData: {
        fontSize: FONT_SIZE.md,
        color: COLORS.textTertiary,
        marginTop: SPACING.md,
        textAlign: 'center',
    },
});
