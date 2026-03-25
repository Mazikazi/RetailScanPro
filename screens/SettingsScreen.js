// Settings Screen — Store settings + Sales Analytics
import React, { useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZE, FONT_WEIGHT, BORDER_RADIUS, SHADOWS } from '../constants/theme';
import { getSettings, saveSettings } from '../db/settings';
import { getTransactions, getTodayRevenue, getOverallAnalytics, getDailyAnalytics, getMonthlyAnalytics } from '../db/transactions';
import { getProductCount } from '../db/products';

// ── Helpers ──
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

function formatDayLabel(dateStr) {
    // "2026-02-28" → "28 Feb"
    const d = new Date(dateStr + 'T00:00:00');
    return `${d.getDate()} ${MONTH_NAMES[d.getMonth()]}`;
}

export default function SettingsScreen() {
    // Store settings state
    const [storeName, setStoreName] = useState('');
    const [upiId, setUpiId] = useState('');
    const [expiryAlertDays, setExpiryAlertDays] = useState('30');
    const [newPin, setNewPin] = useState('');
    const [confirmPin, setConfirmPin] = useState('');
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);

    // Analytics state
    const [overall, setOverall] = useState(null);
    const [todayStats, setTodayStats] = useState({ revenue: 0, count: 0 });
    const [todayProfit, setTodayProfit] = useState(0);
    const [daily, setDaily] = useState([]);
    const [monthly, setMonthly] = useState([]);
    const [productCount, setProductCount] = useState(0);

    // Collapsible sections
    const [showDaily, setShowDaily] = useState(false);
    const [showMonthly, setShowMonthly] = useState(false);
    const [showTransactions, setShowTransactions] = useState(false);
    const [transactions, setTransactions] = useState([]);

    const loadData = useCallback(async () => {
        try {
            // Settings
            const settings = await getSettings();
            if (settings) {
                setStoreName(settings.store_name || '');
                setUpiId(settings.upi_id || '');
                setExpiryAlertDays(String(settings.expiry_alert_days || 30));
            }

            // Analytics
            const [overallData, todayData, dailyData, monthlyData, pCount, txns] = await Promise.all([
                getOverallAnalytics(),
                getTodayRevenue(),
                getDailyAnalytics(7),
                getMonthlyAnalytics(6),
                getProductCount(),
                getTransactions(20),
            ]);

            setOverall(overallData);
            setTodayStats(todayData);
            setDaily(dailyData);
            setMonthly(monthlyData);
            setProductCount(pCount);
            setTransactions(txns);

            // Today's profit from daily data
            const today = new Date().toISOString().split('T')[0];
            const todayRow = dailyData.find(d => d.day === today);
            setTodayProfit(todayRow ? todayRow.profit : 0);
        } catch (err) {
            console.error('Load settings/analytics error:', err);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [loadData])
    );

    const handleSave = async () => {
        if (!storeName.trim()) {
            Alert.alert('Required', 'Store name cannot be empty');
            return;
        }
        if (newPin && newPin.length !== 4) {
            Alert.alert('Invalid PIN', 'PIN must be exactly 4 digits');
            return;
        }
        if (newPin && newPin !== confirmPin) {
            Alert.alert('PIN Mismatch', 'PINs do not match');
            return;
        }

        setSaving(true);
        try {
            await saveSettings({
                store_name: storeName.trim(),
                upi_id: upiId.trim() || null,
                manager_pin: newPin || undefined,
                expiry_alert_days: parseInt(expiryAlertDays) || 30,
            });
            Alert.alert('Saved', 'Settings updated successfully');
            setEditing(false);
            setNewPin('');
            setConfirmPin('');
        } catch (err) {
            Alert.alert('Error', 'Failed to save settings');
        } finally {
            setSaving(false);
        }
    };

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

    // Max revenue for daily bar sizing
    const maxDailyRevenue = daily.length > 0 ? Math.max(...daily.map(d => d.revenue), 1) : 1;
    const maxMonthlyRevenue = monthly.length > 0 ? Math.max(...monthly.map(m => m.revenue), 1) : 1;

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>Settings</Text>
                </View>

                {/* ━━ OVERALL SALES HERO CARD ━━ */}
                {overall && (
                    <View style={styles.heroCard}>
                        <View style={styles.heroHeader}>
                            <Ionicons name="analytics-outline" size={22} color={COLORS.primaryLight} />
                            <Text style={styles.heroTitle}>Overall Sales</Text>
                        </View>

                        <View style={styles.heroRow}>
                            <View style={styles.heroMetric}>
                                <Text style={styles.heroValue}>₹{overall.totalRevenue.toFixed(0)}</Text>
                                <Text style={styles.heroLabel}>Revenue</Text>
                            </View>
                            <View style={styles.heroDivider} />
                            <View style={styles.heroMetric}>
                                <Text style={[styles.heroValue, { color: overall.totalProfit >= 0 ? COLORS.accent : COLORS.danger }]}>
                                    ₹{overall.totalProfit.toFixed(0)}
                                </Text>
                                <Text style={styles.heroLabel}>Profit</Text>
                            </View>
                        </View>

                        <View style={styles.heroSubRow}>
                            <View style={styles.heroChip}>
                                <Ionicons name="receipt-outline" size={14} color={COLORS.primaryLight} />
                                <Text style={styles.heroChipText}>{overall.totalOrders} Orders</Text>
                            </View>
                            <View style={styles.heroChip}>
                                <Ionicons name="pricetag-outline" size={14} color={COLORS.warningLight} />
                                <Text style={styles.heroChipText}>₹{overall.totalDiscount.toFixed(0)} Discounts</Text>
                            </View>
                            <View style={styles.heroChip}>
                                <Ionicons name="cube-outline" size={14} color={COLORS.accentLight} />
                                <Text style={styles.heroChipText}>{productCount} Products</Text>
                            </View>
                        </View>
                    </View>
                )}

                {/* ━━ TODAY'S SUMMARY ━━ */}
                <View style={styles.todayRow}>
                    <View style={styles.todayCard}>
                        <Ionicons name="cart-outline" size={20} color={COLORS.primary} />
                        <Text style={styles.todayValue}>{todayStats.count}</Text>
                        <Text style={styles.todayLabel}>Orders</Text>
                    </View>
                    <View style={styles.todayCard}>
                        <Ionicons name="cash-outline" size={20} color={COLORS.warning} />
                        <Text style={styles.todayValue}>₹{todayStats.revenue.toFixed(0)}</Text>
                        <Text style={styles.todayLabel}>Revenue</Text>
                    </View>
                    <View style={styles.todayCard}>
                        <Ionicons name="trending-up-outline" size={20} color={todayProfit >= 0 ? COLORS.accent : COLORS.danger} />
                        <Text style={[styles.todayValue, { color: todayProfit >= 0 ? COLORS.accent : COLORS.danger }]}>
                            ₹{todayProfit.toFixed(0)}
                        </Text>
                        <Text style={styles.todayLabel}>Profit</Text>
                    </View>
                </View>

                {/* ━━ DAILY ANALYTICS ━━ */}
                <View style={styles.sectionCard}>
                    <TouchableOpacity
                        style={styles.sectionHeader}
                        onPress={() => setShowDaily(!showDaily)}
                    >
                        <View style={styles.sectionHeaderLeft}>
                            <Ionicons name="calendar-outline" size={18} color={COLORS.primary} />
                            <Text style={styles.sectionTitle}>Daily Analytics</Text>
                            <Text style={styles.sectionSubtitle}>Last 7 days</Text>
                        </View>
                        <Ionicons
                            name={showDaily ? 'chevron-up' : 'chevron-down'}
                            size={20}
                            color={COLORS.textTertiary}
                        />
                    </TouchableOpacity>

                    {showDaily && (
                        daily.length > 0 ? (
                            <View style={styles.analyticsTable}>
                                {/* Table header */}
                                <View style={styles.tableHeaderRow}>
                                    <Text style={[styles.tableHeaderCell, { flex: 1.2 }]}>Date</Text>
                                    <Text style={[styles.tableHeaderCell, { flex: 1.5 }]}>Revenue</Text>
                                    <Text style={[styles.tableHeaderCell, { flex: 1.5 }]}>Profit</Text>
                                    <Text style={[styles.tableHeaderCell, { flex: 0.6, textAlign: 'center' }]}>Orders</Text>
                                </View>
                                {daily.map((row, i) => (
                                    <View key={row.day}>
                                        <View style={styles.tableRow}>
                                            <Text style={[styles.tableCell, { flex: 1.2 }]}>{formatDayLabel(row.day)}</Text>
                                            <View style={{ flex: 1.5 }}>
                                                <Text style={styles.tableCell}>{formatCurrency(row.revenue)}</Text>
                                                <View style={styles.miniBarBg}>
                                                    <View style={[styles.miniBar, { width: `${(row.revenue / maxDailyRevenue) * 100}%` }]} />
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
                                        {i < daily.length - 1 && <View style={styles.tableDivider} />}
                                    </View>
                                ))}
                            </View>
                        ) : (
                            <Text style={styles.noData}>No sales in the last 7 days</Text>
                        )
                    )}
                </View>

                {/* ━━ MONTHLY ANALYTICS ━━ */}
                <View style={styles.sectionCard}>
                    <TouchableOpacity
                        style={styles.sectionHeader}
                        onPress={() => setShowMonthly(!showMonthly)}
                    >
                        <View style={styles.sectionHeaderLeft}>
                            <Ionicons name="bar-chart-outline" size={18} color={COLORS.primary} />
                            <Text style={styles.sectionTitle}>Monthly Analytics</Text>
                            <Text style={styles.sectionSubtitle}>Last 6 months</Text>
                        </View>
                        <Ionicons
                            name={showMonthly ? 'chevron-up' : 'chevron-down'}
                            size={20}
                            color={COLORS.textTertiary}
                        />
                    </TouchableOpacity>

                    {showMonthly && (
                        monthly.length > 0 ? (
                            <View style={styles.analyticsTable}>
                                <View style={styles.tableHeaderRow}>
                                    <Text style={[styles.tableHeaderCell, { flex: 1.2 }]}>Month</Text>
                                    <Text style={[styles.tableHeaderCell, { flex: 1.5 }]}>Revenue</Text>
                                    <Text style={[styles.tableHeaderCell, { flex: 1.5 }]}>Profit</Text>
                                    <Text style={[styles.tableHeaderCell, { flex: 0.6, textAlign: 'center' }]}>Orders</Text>
                                </View>
                                {monthly.map((row, i) => (
                                    <View key={row.month}>
                                        <View style={styles.tableRow}>
                                            <Text style={[styles.tableCell, { flex: 1.2 }]}>{formatMonthLabel(row.month)}</Text>
                                            <View style={{ flex: 1.5 }}>
                                                <Text style={styles.tableCell}>{formatCurrency(row.revenue)}</Text>
                                                <View style={styles.miniBarBg}>
                                                    <View style={[styles.miniBar, styles.miniBarMonthly, { width: `${(row.revenue / maxMonthlyRevenue) * 100}%` }]} />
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
                            <Text style={styles.noData}>No sales in the last 6 months</Text>
                        )
                    )}
                </View>

                {/* ━━ STORE SETTINGS ━━ */}
                <View style={styles.sectionCard}>
                    <View style={styles.sectionHeader}>
                        <View style={styles.sectionHeaderLeft}>
                            <Ionicons name="storefront-outline" size={18} color={COLORS.primary} />
                            <Text style={styles.sectionTitle}>Store Information</Text>
                        </View>
                        {!editing && (
                            <TouchableOpacity onPress={() => setEditing(true)}>
                                <Ionicons name="create-outline" size={20} color={COLORS.primary} />
                            </TouchableOpacity>
                        )}
                    </View>

                    <View style={styles.fieldGroup}>
                        <Text style={styles.fieldLabel}>Store Name</Text>
                        {editing ? (
                            <TextInput
                                style={styles.fieldInput}
                                value={storeName}
                                onChangeText={setStoreName}
                                placeholder="Enter store name"
                                placeholderTextColor={COLORS.textTertiary}
                            />
                        ) : (
                            <Text style={styles.fieldValue}>{storeName || '—'}</Text>
                        )}
                    </View>

                    <View style={styles.fieldGroup}>
                        <Text style={styles.fieldLabel}>UPI ID</Text>
                        {editing ? (
                            <TextInput
                                style={styles.fieldInput}
                                value={upiId}
                                onChangeText={setUpiId}
                                placeholder="e.g., store@upi"
                                placeholderTextColor={COLORS.textTertiary}
                                autoCapitalize="none"
                            />
                        ) : (
                            <Text style={styles.fieldValue}>{upiId || 'Not set'}</Text>
                        )}
                    </View>

                    <View style={styles.fieldGroup}>
                        <Text style={styles.fieldLabel}>Expiry Alert (days before expiry)</Text>
                        {editing ? (
                            <TextInput
                                style={styles.fieldInput}
                                value={expiryAlertDays}
                                onChangeText={(v) => setExpiryAlertDays(v.replace(/[^0-9]/g, ''))}
                                placeholder="30"
                                placeholderTextColor={COLORS.textTertiary}
                                keyboardType="number-pad"
                                maxLength={3}
                            />
                        ) : (
                            <Text style={styles.fieldValue}>{expiryAlertDays} days</Text>
                        )}
                    </View>

                    {editing && (
                        <>
                            <View style={styles.fieldGroup}>
                                <Text style={styles.fieldLabel}>New Manager PIN (leave blank to keep current)</Text>
                                <TextInput
                                    style={styles.fieldInput}
                                    value={newPin}
                                    onChangeText={(v) => setNewPin(v.replace(/[^0-9]/g, '').slice(0, 4))}
                                    placeholder="4-digit PIN"
                                    placeholderTextColor={COLORS.textTertiary}
                                    keyboardType="number-pad"
                                    maxLength={4}
                                    secureTextEntry
                                />
                            </View>
                            {newPin.length > 0 && (
                                <View style={styles.fieldGroup}>
                                    <Text style={styles.fieldLabel}>Confirm PIN</Text>
                                    <TextInput
                                        style={styles.fieldInput}
                                        value={confirmPin}
                                        onChangeText={(v) => setConfirmPin(v.replace(/[^0-9]/g, '').slice(0, 4))}
                                        placeholder="Re-enter PIN"
                                        placeholderTextColor={COLORS.textTertiary}
                                        keyboardType="number-pad"
                                        maxLength={4}
                                        secureTextEntry
                                    />
                                </View>
                            )}

                            <View style={styles.editActions}>
                                <TouchableOpacity
                                    style={styles.cancelEditButton}
                                    onPress={() => {
                                        setEditing(false);
                                        setNewPin('');
                                        setConfirmPin('');
                                        loadData();
                                    }}
                                >
                                    <Text style={styles.cancelEditText}>Cancel</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.saveEditButton, saving && styles.disabledButton]}
                                    onPress={handleSave}
                                    disabled={saving}
                                >
                                    <Text style={styles.saveEditText}>{saving ? 'Saving...' : 'Save'}</Text>
                                </TouchableOpacity>
                            </View>
                        </>
                    )}
                </View>

                {/* ━━ RECENT TRANSACTIONS ━━ */}
                <View style={styles.sectionCard}>
                    <TouchableOpacity
                        style={styles.sectionHeader}
                        onPress={() => setShowTransactions(!showTransactions)}
                    >
                        <View style={styles.sectionHeaderLeft}>
                            <Ionicons name="receipt-outline" size={18} color={COLORS.primary} />
                            <Text style={styles.sectionTitle}>Recent Transactions</Text>
                        </View>
                        <Ionicons
                            name={showTransactions ? 'chevron-up' : 'chevron-down'}
                            size={20}
                            color={COLORS.textTertiary}
                        />
                    </TouchableOpacity>

                    {showTransactions && (
                        transactions.length > 0 ? (
                            transactions.map(renderTransaction)
                        ) : (
                            <Text style={styles.noData}>No transactions yet</Text>
                        )
                    )}
                </View>

                {/* App Info */}
                <View style={styles.appInfo}>
                    <Text style={styles.appName}>RetailScan Pro</Text>
                    <Text style={styles.appVersion}>Version 1.0 — MVP</Text>
                    <Text style={styles.appDesc}>Offline-First POS for Retail Stores</Text>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    scrollContent: {
        paddingBottom: SPACING.xxxxl,
    },
    header: {
        paddingHorizontal: SPACING.xl,
        paddingVertical: SPACING.lg,
    },
    headerTitle: {
        fontSize: FONT_SIZE.xxl,
        fontWeight: FONT_WEIGHT.extrabold,
        color: COLORS.textPrimary,
    },

    // ── Hero (Overall Sales) ──
    heroCard: {
        backgroundColor: COLORS.primary,
        borderRadius: BORDER_RADIUS.lg,
        marginHorizontal: SPACING.xl,
        marginBottom: SPACING.lg,
        padding: SPACING.xl,
        ...SHADOWS.lg,
    },
    heroHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.sm,
        marginBottom: SPACING.lg,
    },
    heroTitle: {
        fontSize: FONT_SIZE.md,
        fontWeight: FONT_WEIGHT.semibold,
        color: 'rgba(255,255,255,0.85)',
    },
    heroRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: SPACING.lg,
    },
    heroMetric: {
        flex: 1,
        alignItems: 'center',
    },
    heroDivider: {
        width: 1,
        height: 40,
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
    heroValue: {
        fontSize: FONT_SIZE.xxxl,
        fontWeight: FONT_WEIGHT.extrabold,
        color: COLORS.textOnPrimary,
    },
    heroLabel: {
        fontSize: FONT_SIZE.xs,
        color: 'rgba(255,255,255,0.65)',
        marginTop: 2,
        fontWeight: FONT_WEIGHT.medium,
    },
    heroSubRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: SPACING.md,
        flexWrap: 'wrap',
    },
    heroChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: 'rgba(255,255,255,0.12)',
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.xs,
        borderRadius: BORDER_RADIUS.full,
    },
    heroChipText: {
        fontSize: FONT_SIZE.xs,
        color: 'rgba(255,255,255,0.9)',
        fontWeight: FONT_WEIGHT.medium,
    },

    // ── Today's Summary ──
    todayRow: {
        flexDirection: 'row',
        paddingHorizontal: SPACING.xl,
        gap: SPACING.md,
        marginBottom: SPACING.lg,
    },
    todayCard: {
        flex: 1,
        backgroundColor: COLORS.surface,
        borderRadius: BORDER_RADIUS.md,
        padding: SPACING.lg,
        alignItems: 'center',
        ...SHADOWS.sm,
    },
    todayValue: {
        fontSize: FONT_SIZE.lg,
        fontWeight: FONT_WEIGHT.extrabold,
        color: COLORS.textPrimary,
        marginTop: SPACING.xs,
    },
    todayLabel: {
        fontSize: FONT_SIZE.xs,
        color: COLORS.textTertiary,
        marginTop: 2,
        textAlign: 'center',
        fontWeight: FONT_WEIGHT.medium,
    },

    // ── Section Cards ──
    sectionCard: {
        backgroundColor: COLORS.surface,
        borderRadius: BORDER_RADIUS.lg,
        marginHorizontal: SPACING.xl,
        marginBottom: SPACING.lg,
        padding: SPACING.xl,
        ...SHADOWS.sm,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: SPACING.lg,
    },
    sectionHeaderLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.sm,
    },
    sectionTitle: {
        fontSize: FONT_SIZE.lg,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.textPrimary,
    },
    sectionSubtitle: {
        fontSize: FONT_SIZE.xs,
        color: COLORS.textTertiary,
        fontWeight: FONT_WEIGHT.medium,
    },

    // ── Analytics Table ──
    analyticsTable: {
        marginTop: SPACING.xs,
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
    miniBarBg: {
        height: 4,
        borderRadius: 2,
        backgroundColor: COLORS.borderLight,
        marginTop: 4,
        marginRight: SPACING.md,
    },
    miniBar: {
        height: 4,
        borderRadius: 2,
        backgroundColor: COLORS.primary,
    },
    miniBarMonthly: {
        backgroundColor: COLORS.accent,
    },

    // ── Form fields ──
    fieldGroup: {
        marginBottom: SPACING.lg,
    },
    fieldLabel: {
        fontSize: FONT_SIZE.sm,
        fontWeight: FONT_WEIGHT.medium,
        color: COLORS.textSecondary,
        marginBottom: SPACING.xs,
    },
    fieldValue: {
        fontSize: FONT_SIZE.body,
        color: COLORS.textPrimary,
        fontWeight: FONT_WEIGHT.medium,
    },
    fieldInput: {
        borderWidth: 1.5,
        borderColor: COLORS.border,
        borderRadius: BORDER_RADIUS.md,
        padding: SPACING.md,
        fontSize: FONT_SIZE.body,
        color: COLORS.textPrimary,
        backgroundColor: COLORS.background,
    },
    editActions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: SPACING.md,
        marginTop: SPACING.md,
    },
    cancelEditButton: {
        paddingHorizontal: SPACING.xl,
        paddingVertical: SPACING.md,
    },
    cancelEditText: {
        color: COLORS.textSecondary,
        fontWeight: FONT_WEIGHT.medium,
        fontSize: FONT_SIZE.body,
    },
    saveEditButton: {
        backgroundColor: COLORS.primary,
        paddingHorizontal: SPACING.xxl,
        paddingVertical: SPACING.md,
        borderRadius: BORDER_RADIUS.md,
    },
    disabledButton: {
        opacity: 0.6,
    },
    saveEditText: {
        color: COLORS.textOnPrimary,
        fontWeight: FONT_WEIGHT.semibold,
        fontSize: FONT_SIZE.body,
    },

    // ── Transaction cards ──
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

    // ── Misc ──
    noData: {
        color: COLORS.textTertiary,
        fontSize: FONT_SIZE.md,
        textAlign: 'center',
        paddingVertical: SPACING.lg,
    },
    appInfo: {
        alignItems: 'center',
        paddingVertical: SPACING.xxl,
    },
    appName: {
        fontSize: FONT_SIZE.lg,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.primary,
    },
    appVersion: {
        fontSize: FONT_SIZE.sm,
        color: COLORS.textTertiary,
        marginTop: 4,
    },
    appDesc: {
        fontSize: FONT_SIZE.xs,
        color: COLORS.textTertiary,
        marginTop: 2,
    },
});
