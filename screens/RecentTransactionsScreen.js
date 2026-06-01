import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZE, FONT_WEIGHT, BORDER_RADIUS, SHADOWS } from '../constants/theme';
import { getTransactions } from '../db/transactions';

export default function RecentTransactionsScreen() {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);

    const loadData = useCallback(async () => {
        try {
            const data = await getTransactions(50); // Get up to 50 for the dedicated screen
            setTransactions(data);
        } catch (err) {
            console.error('Load transactions error:', err);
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

    const renderTransaction = (item) => {
        const date = new Date(item.created_at);
        return (
            <View key={item.id} style={styles.txnCard}>
                <View style={styles.txnLeft}>
                    <Text style={styles.txnId}>#{item.id.substring(0, 8).toUpperCase()}</Text>
                    <Text style={styles.txnDate}>
                        {date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                        {' '}
                        {date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                </View>
                <View style={styles.txnRight}>
                    <Text style={styles.txnAmount}>₹{item.grand_total.toFixed(2)}</Text>
                    <View style={[styles.txnBadge, item.payment_method === 'UPI' ? styles.txnBadgeUpi : styles.txnBadgeCash]}>
                        <Text style={[styles.txnBadgeText, { color: item.payment_method === 'UPI' ? COLORS.upiGreen : COLORS.cashAmber }]}>
                            {item.payment_method}
                        </Text>
                    </View>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.header}>
                    <View style={styles.headerLeft}>
                        <Ionicons name="receipt-outline" size={24} color={COLORS.primary} />
                        <Text style={styles.headerTitle}>Recent Transactions</Text>
                    </View>
                    <Text style={styles.headerSubtitle}>Last 50 orders</Text>
                </View>

                {transactions.length > 0 ? (
                    <View style={styles.card}>
                        {transactions.map(renderTransaction)}
                    </View>
                ) : (
                    <View style={styles.emptyState}>
                        <Ionicons name="receipt-outline" size={48} color={COLORS.borderLight} />
                        <Text style={styles.noData}>No recent transactions found.</Text>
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
    txnCard: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: SPACING.md,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.borderLight,
    },
    txnLeft: {},
    txnId: {
        fontSize: FONT_SIZE.md,
        fontWeight: FONT_WEIGHT.semibold,
        color: COLORS.textPrimary,
    },
    txnDate: {
        fontSize: FONT_SIZE.xs,
        color: COLORS.textTertiary,
        marginTop: 2,
    },
    txnRight: {
        alignItems: 'flex-end',
    },
    txnAmount: {
        fontSize: FONT_SIZE.body,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.textPrimary,
    },
    txnBadge: {
        paddingHorizontal: SPACING.sm,
        paddingVertical: 2,
        borderRadius: BORDER_RADIUS.sm,
        marginTop: 4,
    },
    txnBadgeUpi: {
        backgroundColor: COLORS.upiBackground,
    },
    txnBadgeCash: {
        backgroundColor: COLORS.cashBackground,
    },
    txnBadgeText: {
        fontSize: FONT_SIZE.xs,
        fontWeight: FONT_WEIGHT.semibold,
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
