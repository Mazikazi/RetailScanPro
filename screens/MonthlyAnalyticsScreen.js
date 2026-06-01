import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZE, FONT_WEIGHT, BORDER_RADIUS, SHADOWS } from '../constants/theme';
import { getMonthlyAnalytics } from '../db/transactions';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatCurrency(val) {
    if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
    if (val >= 1000) return `₹${(val / 1000).toFixed(1)}K`;
    return `₹${val.toFixed(0)}`;
}

function formatMonthLabel(ym) {
    // "2026-02" → "Feb 2026"
    const [y, m] = ym.split('-');
    return `${MONTH_NAMES[parseInt(m, 10) - 1]} ${y}`;
}

export default function MonthlyAnalyticsScreen() {
    const [monthly, setMonthly] = useState([]);
    const [loading, setLoading] = useState(true);

    const loadData = useCallback(async () => {
        try {
            const data = await getMonthlyAnalytics(12); // Extended to 12 months for dedicated screen
            setMonthly(data);
        } catch (err) {
            console.error('Load monthly analytics error:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [loadData])
    );

    if (loading) {
        return (
            <SafeAreaView style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
            </SafeAreaView>
        );
    }

    const maxMonthlyRevenue = monthly.length > 0 ? Math.max(...monthly.map(m => m.revenue), 1) : 1;

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.header}>
                    <View style={styles.headerLeft}>
                        <Ionicons name="bar-chart-outline" size={24} color={COLORS.primary} />
                        <Text style={styles.headerTitle}>Monthly Analytics</Text>
                    </View>
                    <Text style={styles.headerSubtitle}>Last 12 Months</Text>
                </View>

                {monthly.length > 0 ? (
                    <View style={styles.card}>
                        <View style={styles.tableHeaderRow}>
                            <Text style={[styles.tableHeaderCell, { flex: 1.2 }]}>Month</Text>
                            <Text style={[styles.tableHeaderCell, { flex: 1.5 }]}>Revenue</Text>
                            <Text style={[styles.tableHeaderCell, { flex: 1.5 }]}>Profit</Text>
                            <Text style={[styles.tableHeaderCell, { flex: 0.6, textAlign: 'center' }]}>Orders</Text>
                        </View>
                        {monthly.map((row, i) => (
                            <View key={row.month}>
                                <View style={styles.tableRow}>
                                    <Text style={[styles.tableCell, { flex: 1.2, fontWeight: FONT_WEIGHT.semibold }]}>{formatMonthLabel(row.month)}</Text>
                                    <View style={{ flex: 1.5 }}>
                                        <Text style={styles.tableCell}>{formatCurrency(row.revenue)}</Text>
                                        <View style={styles.miniBarBg}>
                                            <View style={[styles.miniBar, { width: `${(row.revenue / maxMonthlyRevenue) * 100}%` }]} />
                                        </View>
                                    </View>
                                    <Text style={[styles.tableCell, {
                                        flex: 1.5,
                                        color: row.profit >= 0 ? COLORS.accent : COLORS.danger,
                                        fontWeight: FONT_WEIGHT.semibold,
                                    }]}>
                                        {row.profit >= 0 ? '+' : ''}{formatCurrency(row.profit)}
                                    </Text>
                                    <Text style={[styles.tableCell, { flex: 0.6, textAlign: 'center' }]}>{row.orders}</Text>
                                </View>
                                {i < monthly.length - 1 && <View style={styles.tableDivider} />}
                            </View>
                        ))}
                    </View>
                ) : (
                    <View style={styles.emptyState}>
                        <Ionicons name="sad-outline" size={48} color={COLORS.borderLight} />
                        <Text style={styles.noData}>No sales in the last 12 months.</Text>
                    </View>
                )}
            </ScrollView>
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
        backgroundColor: COLORS.background,
    },
    scrollContent: {
        padding: SPACING.xl,
        paddingBottom: SPACING.xxxxl,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: SPACING.lg,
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
    card: {
        backgroundColor: COLORS.surface,
        borderRadius: BORDER_RADIUS.lg,
        padding: SPACING.xl,
        ...SHADOWS.sm,
    },
    tableHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingBottom: SPACING.md,
        borderBottomWidth: 1.5,
        borderBottomColor: COLORS.borderLight,
        marginBottom: SPACING.sm,
    },
    tableHeaderCell: {
        fontSize: FONT_SIZE.xs,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.textTertiary,
        textTransform: 'uppercase',
    },
    tableRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: SPACING.md,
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
    miniBarBg: {
        height: 4,
        borderRadius: 2,
        backgroundColor: COLORS.borderLight,
        marginTop: 6,
        marginRight: SPACING.md,
    },
    miniBar: {
        height: 4,
        borderRadius: 2,
        backgroundColor: COLORS.accent, // Uses accent color for Monthly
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
