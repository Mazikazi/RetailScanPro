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
    Modal,
    FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZE, FONT_WEIGHT, BORDER_RADIUS, SHADOWS } from '../constants/theme';
import { getSettings, saveSettings } from '../db/settings';
import { getOverallAnalytics } from '../db/transactions';
import { getProductCount } from '../db/products';
import { getAllCategories, deleteCategory } from '../db/categories';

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
    const navigation = useNavigation();

    // Store settings state
    const [storeName, setStoreName] = useState('');
    const [upiId, setUpiId] = useState('');
    const [expiryAlertDays, setExpiryAlertDays] = useState('30');
    const [lowStockAlertQty, setLowStockAlertQty] = useState('10');
    const [newPin, setNewPin] = useState('');
    const [confirmPin, setConfirmPin] = useState('');
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);

    // Analytics state (Hero only)
    const [overall, setOverall] = useState(null);
    const [productCount, setProductCount] = useState(0);

    // Category Management
    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [categoriesList, setCategoriesList] = useState([]);

    const loadData = useCallback(async () => {
        try {
            // Settings
            const settings = await getSettings();
            if (settings) {
                setStoreName(settings.store_name || '');
                setUpiId(settings.upi_id || '');
                setExpiryAlertDays(String(settings.expiry_alert_days || 30));
                setLowStockAlertQty(String(settings.low_stock_alert_qty ?? 10));
            }

            // Analytics (Hero only)
            const [overallData, pCount] = await Promise.all([
                getOverallAnalytics(),
                getProductCount(),
            ]);

            setOverall(overallData);
            setProductCount(pCount);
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
                low_stock_alert_qty: parseInt(lowStockAlertQty) ?? 10,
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

    const loadCategoriesModal = async () => {
        try {
            const cats = await getAllCategories();
            setCategoriesList(cats);
            setShowCategoryModal(true);
        } catch (err) {
            Alert.alert('Error', 'Failed to load categories');
        }
    };

    const handleDeleteCategory = (catName) => {
        Alert.alert(
            'Delete Category',
            `Are you sure you want to delete "${catName}"?\nAll products in this category will be marked as 'Other'.`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deleteCategory(catName);
                            const updated = await getAllCategories();
                            setCategoriesList(updated);
                        } catch (err) {
                            Alert.alert('Error', 'Failed to delete category');
                        }
                    }
                }
            ]
        );
    };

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

                {/* ━━ NAVIGATION CARDS ━━ */}
                <Text style={styles.sectionHeaderTitle}>Analytics & Reports</Text>
                <View style={styles.navGrid}>
                    <TouchableOpacity style={styles.navCard} onPress={() => navigation.navigate('DailyAnalytics')}>
                        <View style={styles.navCardIcon}>
                            <Ionicons name="calendar-outline" size={24} color={COLORS.primary} />
                        </View>
                        <View style={styles.navCardText}>
                            <Text style={styles.navCardTitle}>Daily Analytics</Text>
                            <Text style={styles.navCardSub}>Sales by day</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={COLORS.textTertiary} />
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.navCard} onPress={() => navigation.navigate('MonthlyAnalytics')}>
                        <View style={styles.navCardIcon}>
                            <Ionicons name="bar-chart-outline" size={24} color={COLORS.accent} />
                        </View>
                        <View style={styles.navCardText}>
                            <Text style={styles.navCardTitle}>Monthly Analytics</Text>
                            <Text style={styles.navCardSub}>Long-term trends</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={COLORS.textTertiary} />
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.navCard} onPress={() => navigation.navigate('ProductInsights')}>
                        <View style={styles.navCardIcon}>
                            <Ionicons name="trending-up-outline" size={24} color={COLORS.warning} />
                        </View>
                        <View style={styles.navCardText}>
                            <Text style={styles.navCardTitle}>Product Insights</Text>
                            <Text style={styles.navCardSub}>Velocity & restock</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={COLORS.textTertiary} />
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.navCard} onPress={() => navigation.navigate('RecentTransactions')}>
                        <View style={styles.navCardIcon}>
                            <Ionicons name="receipt-outline" size={24} color={COLORS.textSecondary} />
                        </View>
                        <View style={styles.navCardText}>
                            <Text style={styles.navCardTitle}>Recent Transactions</Text>
                            <Text style={styles.navCardSub}>Receipt history</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={COLORS.textTertiary} />
                    </TouchableOpacity>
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

                    <View style={styles.fieldGroup}>
                        <Text style={styles.fieldLabel}>Low Stock Alert (quantity threshold)</Text>
                        {editing ? (
                            <TextInput
                                style={styles.fieldInput}
                                value={lowStockAlertQty}
                                onChangeText={(v) => setLowStockAlertQty(v.replace(/[^0-9]/g, ''))}
                                placeholder="10"
                                placeholderTextColor={COLORS.textTertiary}
                                keyboardType="number-pad"
                                maxLength={4}
                            />
                        ) : (
                            <Text style={styles.fieldValue}>{lowStockAlertQty} units</Text>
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

                {/* ━━ CATEGORY MANAGEMENT ━━ */}
                <View style={styles.sectionCard}>
                    <View style={styles.sectionHeader}>
                        <View style={styles.sectionHeaderLeft}>
                            <Ionicons name="pricetags-outline" size={18} color={COLORS.primary} />
                            <Text style={styles.sectionTitle}>Inventory Settings</Text>
                        </View>
                    </View>
                    <TouchableOpacity style={styles.rowAction} onPress={loadCategoriesModal}>
                        <View style={styles.rowActionLeft}>
                            <Ionicons name="folder-open-outline" size={20} color={COLORS.textSecondary} />
                            <Text style={styles.rowActionText}>Manage Product Categories</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={COLORS.textTertiary} />
                    </TouchableOpacity>
                </View>

                {/* App Info */}
                <View style={styles.appInfo}>
                    <Text style={styles.appName}>RetailScan Pro</Text>
                    <Text style={styles.appVersion}>Version 1.0 — MVP</Text>
                    <Text style={styles.appDesc}>Offline-First POS for Retail Stores</Text>
                </View>
            </ScrollView>

            {/* Category Management Modal */}
            <Modal visible={showCategoryModal} animationType="slide">
                <SafeAreaView style={styles.modalContainer} edges={['top']}>
                    <View style={styles.modalHeader}>
                        <TouchableOpacity onPress={() => setShowCategoryModal(false)}>
                            <Ionicons name="close" size={24} color={COLORS.textSecondary} />
                        </TouchableOpacity>
                        <Text style={styles.modalTitle}>Manage Categories</Text>
                        <View style={{ width: 24 }} />
                    </View>
                    
                    <FlatList
                        data={categoriesList}
                        keyExtractor={item => item.name}
                        contentContainerStyle={styles.listContent}
                        renderItem={({ item }) => (
                            <View style={styles.categoryRow}>
                                <View style={styles.categoryRowLeft}>
                                    <Ionicons name="pricetag-outline" size={20} color={COLORS.primary} />
                                    <View>
                                        <Text style={styles.categoryNameText}>{item.name}</Text>
                                        <Text style={styles.categoryCountText}>{item.productCount} items</Text>
                                    </View>
                                </View>
                                {item.name !== 'Other' && (
                                    <TouchableOpacity 
                                        style={styles.deleteCircle}
                                        onPress={() => handleDeleteCategory(item.name)}
                                    >
                                        <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
                                    </TouchableOpacity>
                                )}
                            </View>
                        )}
                        ListEmptyComponent={<Text style={styles.noData}>No custom categories found.</Text>}
                    />
                </SafeAreaView>
            </Modal>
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

    sectionHeaderTitle: {
        fontSize: FONT_SIZE.lg,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.textPrimary,
        marginHorizontal: SPACING.xl,
        marginTop: SPACING.lg,
        marginBottom: SPACING.md,
    },
    navGrid: {
        paddingHorizontal: SPACING.xl,
        gap: SPACING.md,
        marginBottom: SPACING.xl,
    },
    navCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.surface,
        borderRadius: BORDER_RADIUS.md,
        padding: SPACING.lg,
        ...SHADOWS.sm,
    },
    navCardIcon: {
        width: 48,
        height: 48,
        borderRadius: BORDER_RADIUS.md,
        backgroundColor: COLORS.background,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: SPACING.md,
    },
    navCardText: {
        flex: 1,
    },
    navCardTitle: {
        fontSize: FONT_SIZE.md,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.textPrimary,
        marginBottom: 2,
    },
    navCardSub: {
        fontSize: FONT_SIZE.xs,
        color: COLORS.textTertiary,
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
    rowAction: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: SPACING.md,
        borderTopWidth: 1,
        borderTopColor: COLORS.borderLight,
    },
    rowActionLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.sm,
    },
    rowActionText: {
        fontSize: FONT_SIZE.body,
        fontWeight: FONT_WEIGHT.medium,
        color: COLORS.textPrimary,
    },
    modalContainer: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: SPACING.xl,
        paddingVertical: SPACING.lg,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.borderLight,
        backgroundColor: COLORS.surface,
    },
    modalTitle: {
        fontSize: FONT_SIZE.lg,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.textPrimary,
    },
    listContent: {
        padding: SPACING.xl,
    },
    categoryRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: COLORS.surface,
        padding: SPACING.lg,
        borderRadius: BORDER_RADIUS.md,
        marginBottom: SPACING.md,
        ...SHADOWS.sm,
    },
    categoryRowLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.md,
    },
    categoryNameText: {
        fontSize: FONT_SIZE.body,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.textPrimary,
        marginBottom: 2,
    },
    categoryCountText: {
        fontSize: FONT_SIZE.xs,
        color: COLORS.textSecondary,
    },
    deleteCircle: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: COLORS.dangerLight,
        justifyContent: 'center',
        alignItems: 'center',
    },
});
