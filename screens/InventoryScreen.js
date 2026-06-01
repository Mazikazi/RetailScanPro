// Inventory Screen — Product list, scan, create, edit
import React, { useState, useCallback, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TextInput,
    TouchableOpacity,
    Modal,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZE, FONT_WEIGHT, BORDER_RADIUS, SHADOWS } from '../constants/theme';
import { getAllProducts, createProduct, updateProduct, addStock, getProductByBarcode, deleteProduct } from '../db/products';
import { getAllCategories } from '../db/categories';
import { getSettings } from '../db/settings';
import { scheduleExpiryNotifications, getExpiryAlertData } from '../utils/notifications';
import BarcodeScanner from '../components/BarcodeScanner';
import EmptyState from '../components/EmptyState';
import FadeInView from '../components/FadeInView';

export default function InventoryScreen({ route, navigation }) {
    const categoryParam = route?.params?.category || 'All Categories';
    const [products, setProducts] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [refreshing, setRefreshing] = useState(false);
    const [showScanner, setShowScanner] = useState(false);
    const [showProductForm, setShowProductForm] = useState(false);
    const [showAddStock, setShowAddStock] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [stockQty, setStockQty] = useState('');
    const [stockExpiryDate, setStockExpiryDate] = useState('');
    const [scannedBarcode, setScannedBarcode] = useState('');
    const [sortByExpiry, setSortByExpiry] = useState(false);
    const [filterLowStock, setFilterLowStock] = useState(false);
    const [expiryAlertDays, setExpiryAlertDays] = useState(30);
    const [lowStockAlertQty, setLowStockAlertQty] = useState(10);
    const alertShownRef = useRef(false);
    const [showRestockScanner, setShowRestockScanner] = useState(false);
    const [availableCategories, setAvailableCategories] = useState([]);

    // // Open add modal if requested from Categories Screen
    // React.useEffect(() => {
    //     if (route?.params?.openAddModal) {
    //         setShowProductForm(true);
    //         navigation.setParams({ openAddModal: false });
    //     }
    // }, [route?.params?.openAddModal]);

    // Open scanner if requested from Categories Screen
    React.useEffect(() => {
        if (route?.params?.openScanner) {
            setShowScanner(true);
            navigation.setParams({ openScanner: false });
        }
    }, [route?.params?.openScanner]);

    // Open restock scanner if requested from Categories Screen
    React.useEffect(() => {
        if (route?.params?.openRestock) {
            setShowRestockScanner(true);
            navigation.setParams({ openRestock: false });
        }
    }, [route?.params?.openRestock]);

    // Handle initial search from Categories Screen
    React.useEffect(() => {
        if (route?.params?.initialSearch !== undefined) {
            setSearchQuery(route.params.initialSearch);
            navigation.setParams({ initialSearch: undefined });
        }
    }, [route?.params?.initialSearch]);

    // Product form state
    const [formData, setFormData] = useState({
        name: '',
        barcode: '',
        custom_code: '',
        buying_price: '',
        selling_price: '',
        min_selling_price: '',
        quantity: '',
        unit: 'pcs',
        expiry_date: '',
        category: '',
    });

    const loadProducts = useCallback(async () => {
        try {
            const catFilter = (categoryParam === 'All Categories' || categoryParam === 'All Products') ? '' : categoryParam;
            const data = await getAllProducts(searchQuery, sortByExpiry, filterLowStock, catFilter);
            setProducts(data);
            
            const cats = await getAllCategories();
            setAvailableCategories(cats.filter(c => c.name !== 'Other'));
        } catch (error) {
            console.error('Load products error:', error);
        }
    }, [searchQuery, sortByExpiry, filterLowStock, categoryParam]);

    // Load settings for expiry alert threshold
    const loadSettings = useCallback(async () => {
        try {
            const settings = await getSettings();
            if (settings) {
                setExpiryAlertDays(settings.expiry_alert_days || 30);
                setLowStockAlertQty(settings.low_stock_alert_qty ?? 10);
            }
        } catch (e) {
            // ignore
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadProducts();
            loadSettings();

            // Schedule notifications and show in-app alert (once per session)
            scheduleExpiryNotifications();
            if (!alertShownRef.current) {
                alertShownRef.current = true;
                setTimeout(async () => {
                    try {
                        const { expired, nearExpiry } = await getExpiryAlertData();
                        if (expired.length > 0 || nearExpiry.length > 0) {
                            const parts = [];
                            if (expired.length > 0) {
                                const names = expired.slice(0, 5).map(p => `  • ${p.name}`).join('\n');
                                parts.push(`⛔ EXPIRED (${expired.length}):\n${names}`);
                            }
                            if (nearExpiry.length > 0) {
                                const names = nearExpiry.slice(0, 5).map(p => `  • ${p.name} (${p.expiry_date})`).join('\n');
                                parts.push(`⚠️ EXPIRING SOON (${nearExpiry.length}):\n${names}`);
                            }
                            Alert.alert('Expiry Alert', parts.join('\n\n'));
                        }
                    } catch (e) {
                        // ignore
                    }
                }, 500);
            }
        }, [loadProducts, loadSettings])
    );

    const handleRefresh = async () => {
        setRefreshing(true);
        await loadProducts();
        setRefreshing(false);
    };

    const resetForm = () => {
        setFormData({
            name: '', barcode: '', custom_code: '',
            buying_price: '', selling_price: '', min_selling_price: '',
            quantity: '', unit: 'pcs', expiry_date: '', category: '',
        });
        setEditingProduct(null);
        setScannedBarcode('');
    };

    const handleScanResult = async (barcode) => {
        setShowScanner(false);
        const existing = await getProductByBarcode(barcode);
        if (existing) {
            setSelectedProduct(existing);
            setEditingProduct(existing);
            setFormData({
                name: existing.name,
                barcode: existing.barcode || '',
                custom_code: existing.custom_code || '',
                buying_price: String(existing.buying_price),
                selling_price: String(existing.selling_price),
                min_selling_price: String(existing.min_selling_price),
                quantity: String(existing.quantity),
                unit: existing.unit || 'pcs',
                expiry_date: existing.expiry_date || '',
                category: existing.category || '',
            });
            setShowProductForm(true);
        } else {
            setScannedBarcode(barcode);
            resetForm();
            setFormData(prev => ({ ...prev, barcode }));
            setShowProductForm(true);
        }
    };

    const handleRestockScan = async (barcode) => {
        setShowRestockScanner(false);
        try {
            const product = await getProductByBarcode(barcode);
            if (!product) {
                Alert.alert(
                    'Product Not Found',
                    `No product found for "${barcode}".\nAdd it first via the scan button below.`,
                    [{ text: 'OK' }]
                );
                return;
            }
            setSelectedProduct(product);
            setStockQty('');
            setStockExpiryDate('');
            setShowAddStock(true);
        } catch (err) {
            Alert.alert('Error', 'Could not look up product. Please try again.');
        }
    };

    const validateForm = () => {
        if (!formData.name.trim()) {
            Alert.alert('Required', 'Product name is required');
            return false;
        }
        const bp = parseFloat(formData.buying_price) || 0;
        const sp = parseFloat(formData.selling_price) || 0;
        const msp = parseFloat(formData.min_selling_price) || 0;

        if (msp < bp) {
            Alert.alert('Invalid Price', 'Minimum selling price must be ≥ buying price');
            return false;
        }
        if (sp < msp) {
            Alert.alert('Invalid Price', 'Selling price must be ≥ minimum selling price');
            return false;
        }
        return true;
    };

    const handleSaveProduct = async () => {
        if (!validateForm()) return;

        try {
            if (editingProduct) {
                await updateProduct(editingProduct.id, formData);
                Alert.alert('Updated', 'Product updated successfully');
            } else {
                await createProduct(formData);
                Alert.alert('Created', 'Product added successfully');
                // Navigate back to categories screen as requested for new products
                navigation.navigate('InventoryCategories');
            }
            setShowProductForm(false);
            resetForm();
            loadProducts();
        } catch (error) {
            Alert.alert('Error', 'Failed to save product. Check for duplicate barcode/code.');
            console.error('Save product error:', error);
        }
    };

    const handleAddStock = async () => {
        const qty = parseInt(stockQty);
        if (!qty || qty <= 0) {
            Alert.alert('Invalid', 'Please enter a valid quantity');
            return;
        }
        try {
            // Pass expiry date only if product had an expiry date set and user entered a new one
            const newExpiry = selectedProduct.expiry_date && stockExpiryDate ? stockExpiryDate : null;
            await addStock(selectedProduct.id, qty, newExpiry);
            Alert.alert('Stock Added', `Added ${qty} ${selectedProduct.unit} to ${selectedProduct.name}`);
            setShowAddStock(false);
            setStockQty('');
            setStockExpiryDate('');
            loadProducts();
        } catch (error) {
            Alert.alert('Error', 'Failed to add stock');
        }
    };

    const handleDeleteProduct = (product) => {
        Alert.alert(
            'Delete Product',
            `Are you sure you want to delete "${product.name}"?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deleteProduct(product.id);
                            loadProducts();
                        } catch (error) {
                            Alert.alert('Error', 'Failed to delete product');
                        }
                    },
                },
            ]
        );
    };

    // Helper: get expiry status for a product
    const getExpiryStatus = (expiryDate) => {
        if (!expiryDate) return null;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const expDate = new Date(expiryDate + 'T00:00:00');
        const diffMs = expDate - today;
        const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

        if (diffDays <= 0) return 'expired';
        if (diffDays <= expiryAlertDays) return 'danger';
        if (diffDays <= expiryAlertDays * 2) return 'warning';
        return 'ok';
    };

    // Helper: format date for display (YYYY-MM-DD → DD/MM/YYYY)
    const formatDateDisplay = (dateStr) => {
        if (!dateStr) return '';
        const parts = dateStr.split('-');
        if (parts.length !== 3) return dateStr;
        return `${parts[2]}/${parts[1]}/${parts[0]}`;
    };

    const renderProduct = ({ item }) => {
        const expiryStatus = getExpiryStatus(item.expiry_date);
        return (
            <TouchableOpacity
                style={[
                    styles.productCard,
                    expiryStatus === 'expired' && styles.productCardExpired,
                    expiryStatus === 'danger' && styles.productCardDanger,
                    expiryStatus === 'warning' && styles.productCardWarning,
                ]}
                onPress={() => {
                    setEditingProduct(item);
                    setSelectedProduct(item);
                    setFormData({
                        name: item.name,
                        barcode: item.barcode || '',
                        custom_code: item.custom_code || '',
                        buying_price: String(item.buying_price),
                        selling_price: String(item.selling_price),
                        min_selling_price: String(item.min_selling_price),
                        quantity: String(item.quantity),
                        unit: item.unit || 'pcs',
                        expiry_date: item.expiry_date || '',
                        category: item.category || '',
                    });
                    setShowProductForm(true);
                }}
                onLongPress={() => handleDeleteProduct(item)}
            >
                <View style={styles.productCardLeft}>
                    <Text style={styles.productName} numberOfLines={1}>{item.name}</Text>
                    <Text style={styles.productBarcode}>
                        {item.barcode || item.custom_code || 'No code'}
                    </Text>
                </View>
                <View style={styles.productCardRight}>
                    <Text style={styles.productPrice}>₹{item.selling_price.toFixed(2)}</Text>
                    <View style={[styles.stockBadge,
                    item.quantity <= 0 && styles.stockBadgeOut,
                    item.quantity > 0 && item.quantity <= lowStockAlertQty && styles.stockBadgeLow,
                    ]}>
                        <Text style={[styles.stockText,
                        item.quantity <= 0 && styles.stockTextOut,
                        item.quantity > 0 && item.quantity <= lowStockAlertQty && styles.stockTextLow,
                        ]}>
                            {item.quantity} {item.unit}
                        </Text>
                    </View>
                    {expiryStatus && (
                        <View style={[
                            styles.expiryBadge,
                            expiryStatus === 'expired' && styles.expiryBadgeExpired,
                            expiryStatus === 'danger' && styles.expiryBadgeDanger,
                            expiryStatus === 'warning' && styles.expiryBadgeWarning,
                        ]}>
                            <Text style={[
                                styles.expiryBadgeText,
                                expiryStatus === 'expired' && styles.expiryTextExpired,
                                expiryStatus === 'danger' && styles.expiryTextDanger,
                                expiryStatus === 'warning' && styles.expiryTextWarning,
                            ]}>
                                {expiryStatus === 'expired' ? 'EXPIRED' : `Exp: ${formatDateDisplay(item.expiry_date)}`}
                            </Text>
                        </View>
                    )}
                </View>
                <TouchableOpacity
                    style={styles.addStockButton}
                    onPress={() => {
                        setSelectedProduct(item);
                        setShowAddStock(true);
                    }}
                >
                    <Ionicons name="add-circle" size={42} color={COLORS.accent} />
                </TouchableOpacity>
            </TouchableOpacity>
        );
    };

    if (showScanner || showRestockScanner) {
        return (
            <BarcodeScanner
                onScan={showRestockScanner ? handleRestockScan : handleScanResult}
                onClose={() => {
                    setShowScanner(false);
                    setShowRestockScanner(false);
                }}
                continuous={false}
            />
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <View style={{ flex: 1 }}>
                    <Text style={styles.headerTitle} numberOfLines={1}>{categoryParam}</Text>
                </View>
                <View style={styles.headerRight}>
                    <TouchableOpacity
                        style={styles.restockScanBtn}
                        onPress={() => setShowRestockScanner(true)}
                        activeOpacity={0.75}
                    >
                        <Ionicons name="scan-outline" size={16} color={COLORS.accent} />
                        <Text style={styles.restockScanBtnText}>Restock</Text>
                    </TouchableOpacity>
                    <Text style={styles.productCount}>{products.length} products</Text>
                </View>
            </View>

            {/* Search and Filters */}
            <View style={styles.searchSection}>
                <View style={styles.searchWrapper}>
                    <Ionicons name="search" size={20} color={COLORS.textTertiary} />
                    <TextInput
                        style={styles.searchInput}
                        value={searchQuery}
                        onChangeText={(text) => {
                            setSearchQuery(text);
                        }}
                        placeholder="Search products..."
                        placeholderTextColor={COLORS.textTertiary}
                        onSubmitEditing={loadProducts}
                    />
                    {searchQuery ? (
                        <TouchableOpacity onPress={() => { setSearchQuery(''); }}>
                            <Ionicons name="close-circle" size={20} color={COLORS.textTertiary} />
                        </TouchableOpacity>
                    ) : null}
                </View>

                <View style={styles.filterRow}>
                    <TouchableOpacity
                        style={[
                            styles.filterChip,
                            styles.filterChipExpiry,
                            sortByExpiry && styles.filterChipExpiryActive
                        ]}
                        onPress={() => {
                            if (!sortByExpiry) {
                                // Enabling Near Expiry -> disable Low Stock
                                setFilterLowStock(false);
                            }
                            setSortByExpiry(!sortByExpiry);
                        }}
                        activeOpacity={0.7}
                    >
                        <Ionicons
                            name="time-outline"
                            size={18}
                            color={sortByExpiry ? COLORS.textOnPrimary : COLORS.warningDark}
                        />
                        <Text style={[
                            styles.filterChipText,
                            sortByExpiry ? styles.filterChipTextActive : styles.filterChipTextExpiry
                        ]}>
                            Near Expiry
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[
                            styles.filterChip,
                            styles.filterChipLowStock,
                            filterLowStock && styles.filterChipLowStockActive
                        ]}
                        onPress={() => {
                            if (!filterLowStock) {
                                // Enabling Low Stock -> disable Near Expiry
                                setSortByExpiry(false);
                            }
                            setFilterLowStock(!filterLowStock);
                        }}
                        activeOpacity={0.7}
                    >
                        <Ionicons
                            name="alert-circle-outline"
                            size={18}
                            color={filterLowStock ? COLORS.textOnPrimary : COLORS.danger}
                        />
                        <Text style={[
                            styles.filterChipText,
                            filterLowStock ? styles.filterChipTextActive : styles.filterChipTextLowStock
                        ]}>
                            Low Stock
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* Product List */}
            <FlatList
                data={products}
                keyExtractor={(item) => item.id}
                renderItem={renderProduct}
                contentContainerStyle={styles.listContent}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[COLORS.primary]} />
                }
                ListEmptyComponent={
                    <EmptyState
                        icon="cube-outline"
                        title="No Products Yet"
                        subtitle="Tap the scan button to add your first product"
                        actionLabel="Scan Product"
                        onAction={() => setShowScanner(true)}
                    />
                }
            />

            {/* <TouchableOpacity
                style={styles.fab}
                onPress={() => setShowScanner(true)}
            >
                <Ionicons name="scan" size={24} color={COLORS.textOnPrimary} />
            </TouchableOpacity> */}

            {/* <View style={{ position: 'absolute', bottom: SPACING.xl, right: SPACING.lg, alignItems: 'center' }}>
                <TouchableOpacity
                    style={[styles.fab, { position: 'relative', bottom: 0, right: 0, marginBottom: SPACING.md, backgroundColor: COLORS.accent, width: 48, height: 48, borderRadius: 24, justifyContent: 'center' }]}
                    onPress={() => setShowScanner(true)}
                >
                    <Ionicons name="scan" size={24} color={COLORS.textOnPrimary} />
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.fab, { position: 'relative', bottom: 0, right: 0 }]}
                    onPress={() => {
                        resetForm();
                        setShowProductForm(true);
                    }}
                >
                    <Ionicons name="add" size={32} color={COLORS.textOnPrimary} />
                </TouchableOpacity>
            </View> */}

            {/* Reverted to Scan Only FAB per user request */}
            <TouchableOpacity
                style={styles.fab}
                onPress={() => setShowScanner(true)}
            >
                <Ionicons name="scan" size={24} color={COLORS.textOnPrimary} />
            </TouchableOpacity>

            {/* Product Form Modal */}
            <Modal visible={showProductForm} animationType="slide">
                <SafeAreaView style={styles.modalContainer} edges={['top']}>
                    <KeyboardAvoidingView
                        style={{ flex: 1 }}
                        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    >
                        <View style={styles.modalHeader}>
                            <TouchableOpacity onPress={() => { setShowProductForm(false); resetForm(); }}>
                                <Ionicons name="close" size={24} color={COLORS.textSecondary} />
                            </TouchableOpacity>
                            <Text style={styles.modalTitle}>
                                {editingProduct ? 'Edit Product' : 'New Product'}
                            </Text>
                            <TouchableOpacity onPress={handleSaveProduct}>
                                <Text style={styles.saveText}>Save</Text>
                            </TouchableOpacity>
                        </View>

                        <ScrollView contentContainerStyle={styles.formContent} keyboardShouldPersistTaps="handled">
                            <FormInput label="Barcode" value={formData.barcode} onChangeText={(v) => setFormData({ ...formData, barcode: v })} placeholder="Scanned or manual barcode" />
                            <FormInput label="Product Name *" value={formData.name} onChangeText={(v) => setFormData({ ...formData, name: v })} placeholder="Enter product name" />
                            <FormInput label="Custom Code" value={formData.custom_code} onChangeText={(v) => setFormData({ ...formData, custom_code: v })} placeholder="Custom product code" />

                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>Category</Text>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.unitChipsContainer}>
                                    <TouchableOpacity
                                        style={[
                                            styles.unitChip,
                                            formData.category === 'Other' && styles.unitChipSelected,
                                            { marginBottom: SPACING.xs }
                                        ]}
                                        onPress={() => setFormData({ ...formData, category: 'Other' })}
                                    >
                                        <Text style={[
                                            styles.unitChipText,
                                            formData.category === 'Other' && styles.unitChipTextSelected,
                                        ]}>Other</Text>
                                    </TouchableOpacity>
                                    {availableCategories.map((cat) => (
                                        <TouchableOpacity
                                            key={cat.name}
                                            style={[
                                                styles.unitChip,
                                                formData.category === cat.name && styles.unitChipSelected,
                                                { marginBottom: SPACING.xs }
                                            ]}
                                            onPress={() => setFormData({ ...formData, category: cat.name })}
                                        >
                                            <Text style={[
                                                styles.unitChipText,
                                                formData.category === cat.name && styles.unitChipTextSelected,
                                            ]}>{cat.name}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>
                                <TextInput
                                    style={[styles.formInput, { marginTop: SPACING.xs }]}
                                    value={formData.category}
                                    onChangeText={(v) => setFormData({ ...formData, category: v })}
                                    placeholder="Or type custom category..."
                                    placeholderTextColor={COLORS.textTertiary}
                                />
                            </View>

                            <View style={styles.formRow}>
                                <View style={{ flex: 1 }}>
                                    <FormInput label="Buying Price (₹)" value={formData.buying_price} onChangeText={(v) => setFormData({ ...formData, buying_price: v })} placeholder="0" keyboardType="decimal-pad" />
                                </View>
                                <View style={{ width: SPACING.md }} />
                                <View style={{ flex: 1 }}>
                                    <FormInput label="Selling Price (₹)" value={formData.selling_price} onChangeText={(v) => setFormData({ ...formData, selling_price: v })} placeholder="0" keyboardType="decimal-pad" />
                                </View>
                            </View>

                            <View style={styles.formRow}>
                                <View style={{ flex: 1 }}>
                                    <FormInput label="Min Selling Price (₹)" value={formData.min_selling_price} onChangeText={(v) => setFormData({ ...formData, min_selling_price: v })} placeholder="0" keyboardType="decimal-pad" />
                                </View>
                                <View style={{ width: SPACING.md }} />
                                <View style={{ flex: 1 }}>
                                    <FormInput label="Initial Quantity" value={formData.quantity} onChangeText={(v) => setFormData({ ...formData, quantity: v })} placeholder="0" keyboardType="number-pad" />
                                </View>
                            </View>

                            <View style={styles.formRow}>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.formLabel}>Unit</Text>
                                    <View style={styles.unitChipsContainer}>
                                        {['pcs', 'kg', 'gm', 'ltr', 'ml', 'box', 'pack', 'doz'].map((unit) => (
                                            <TouchableOpacity
                                                key={unit}
                                                style={[
                                                    styles.unitChip,
                                                    formData.unit === unit && styles.unitChipSelected,
                                                ]}
                                                onPress={() => setFormData({ ...formData, unit })}
                                            >
                                                <Text style={[
                                                    styles.unitChipText,
                                                    formData.unit === unit && styles.unitChipTextSelected,
                                                ]}>{unit}</Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </View>
                                <View style={{ width: SPACING.md }} />
                                <View style={{ flex: 1 }}>
                                    <FormInput
                                        label="Expiry Date (DD/MM/YYYY)"
                                        value={formData.expiry_date ? formatDateDisplay(formData.expiry_date) : ''}
                                        onChangeText={(v) => {
                                            // Auto-format: strip non-digits, insert slashes
                                            const digits = v.replace(/[^0-9]/g, '');
                                            let formatted = digits;
                                            if (digits.length > 2) formatted = digits.slice(0, 2) + '/' + digits.slice(2);
                                            if (digits.length > 4) formatted = digits.slice(0, 2) + '/' + digits.slice(2, 4) + '/' + digits.slice(4, 8);

                                            // Convert DD/MM/YYYY to YYYY-MM-DD for storage
                                            if (digits.length === 8) {
                                                const dd = digits.slice(0, 2);
                                                const mm = digits.slice(2, 4);
                                                const yyyy = digits.slice(4, 8);
                                                const d = parseInt(dd), m = parseInt(mm), y = parseInt(yyyy);
                                                if (d >= 1 && d <= 31 && m >= 1 && m <= 12 && y >= 2020) {
                                                    setFormData({ ...formData, expiry_date: `${yyyy}-${mm}-${dd}` });
                                                    return;
                                                }
                                            }
                                            // Store raw if incomplete/invalid
                                            if (digits.length < 8) {
                                                setFormData({ ...formData, expiry_date: formatted });
                                            }
                                        }}
                                        placeholder="DD/MM/YYYY"
                                        keyboardType="number-pad"
                                    />
                                </View>
                            </View>

                            {editingProduct && (
                                <TouchableOpacity
                                    style={styles.deleteButton}
                                    onPress={() => {
                                        setShowProductForm(false);
                                        handleDeleteProduct(editingProduct);
                                    }}
                                >
                                    <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
                                    <Text style={styles.deleteText}>Delete Product</Text>
                                </TouchableOpacity>
                            )}
                        </ScrollView>
                    </KeyboardAvoidingView>
                </SafeAreaView>
            </Modal>

            {/* Add Stock Modal */}
            <Modal visible={showAddStock} transparent animationType="slide">
                <View style={styles.stockOverlay}>
                    <View style={styles.stockContent}>
                        <Text style={styles.stockTitle}>Add Stock</Text>
                        {selectedProduct && (
                            <Text style={styles.stockProductName}>{selectedProduct.name}</Text>
                        )}
                        <Text style={styles.currentStock}>
                            Current: {selectedProduct?.quantity || 0} {selectedProduct?.unit || 'pcs'}
                        </Text>
                        <TextInput
                            style={styles.stockInput}
                            value={stockQty}
                            onChangeText={setStockQty}
                            placeholder="Quantity to add"
                            placeholderTextColor={COLORS.textTertiary}
                            keyboardType="number-pad"
                            autoFocus
                        />
                        {/* Show expiry date input only if product has an expiry date */}
                        {selectedProduct?.expiry_date && (
                            <View style={styles.stockExpiryContainer}>
                                <Text style={styles.stockExpiryLabel}>New Expiry Date (DD/MM/YYYY)</Text>
                                <Text style={styles.stockExpiryHint}>
                                    Current: {formatDateDisplay(selectedProduct.expiry_date)}
                                </Text>
                                <TextInput
                                    style={styles.stockExpiryInput}
                                    value={stockExpiryDate ? formatDateDisplay(stockExpiryDate) : ''}
                                    onChangeText={(v) => {
                                        // Auto-format: strip non-digits, insert slashes
                                        const digits = v.replace(/[^0-9]/g, '');
                                        let formatted = digits;
                                        if (digits.length > 2) formatted = digits.slice(0, 2) + '/' + digits.slice(2);
                                        if (digits.length > 4) formatted = digits.slice(0, 2) + '/' + digits.slice(2, 4) + '/' + digits.slice(4, 8);

                                        // Convert DD/MM/YYYY to YYYY-MM-DD for storage
                                        if (digits.length === 8) {
                                            const dd = digits.slice(0, 2);
                                            const mm = digits.slice(2, 4);
                                            const yyyy = digits.slice(4, 8);
                                            const d = parseInt(dd), m = parseInt(mm), y = parseInt(yyyy);
                                            if (d >= 1 && d <= 31 && m >= 1 && m <= 12 && y >= 2020) {
                                                setStockExpiryDate(`${yyyy}-${mm}-${dd}`);
                                                return;
                                            }
                                        }
                                        // Store raw if incomplete/invalid
                                        if (digits.length < 8) {
                                            setStockExpiryDate(formatted);
                                        }
                                    }}
                                    placeholder="Leave empty to keep current"
                                    placeholderTextColor={COLORS.textTertiary}
                                    keyboardType="number-pad"
                                />
                            </View>
                        )}
                        <View style={styles.stockActions}>
                            <TouchableOpacity
                                style={styles.stockCancelButton}
                                onPress={() => { setShowAddStock(false); setStockQty(''); setStockExpiryDate(''); }}
                            >
                                <Text style={styles.stockCancelText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.stockSaveButton} onPress={handleAddStock}>
                                <Text style={styles.stockSaveText}>Add Stock</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

// Reusable form input component
function FormInput({ label, value, onChangeText, placeholder, keyboardType = 'default' }) {
    return (
        <View style={styles.formGroup}>
            <Text style={styles.formLabel}>{label}</Text>
            <TextInput
                style={styles.formInput}
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder}
                placeholderTextColor={COLORS.textTertiary}
                keyboardType={keyboardType}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: SPACING.xl,
        paddingVertical: SPACING.lg,
    },
    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.md,
    },
    restockScanBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.xs,
        backgroundColor: COLORS.accentSoft,
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.xs + 2,
        borderRadius: BORDER_RADIUS.full,
        borderWidth: 1,
        borderColor: COLORS.accent,
    },
    restockScanBtnText: {
        fontSize: FONT_SIZE.xs,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.accentDark,
    },
    headerTitle: {
        fontSize: FONT_SIZE.xxl,
        fontWeight: FONT_WEIGHT.extrabold,
        color: COLORS.textPrimary,
    },
    productCount: {
        fontSize: FONT_SIZE.md,
        color: COLORS.textTertiary,
        fontWeight: FONT_WEIGHT.medium,
    },
    searchSection: {
        paddingHorizontal: SPACING.xl,
        paddingBottom: SPACING.md,
    },
    searchWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.surface,
        borderRadius: BORDER_RADIUS.full,
        paddingHorizontal: SPACING.lg,
        paddingVertical: SPACING.sm,
        ...SHADOWS.sm,
    },
    searchInput: {
        flex: 1,
        marginLeft: SPACING.sm,
        fontSize: FONT_SIZE.body,
        color: COLORS.textPrimary,
        paddingVertical: SPACING.sm,
    },
    categoryTabsContainer: {
        paddingVertical: SPACING.sm,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
        backgroundColor: COLORS.surface,
    },
    categoryTabsContent: {
        paddingHorizontal: SPACING.xl,
        gap: SPACING.sm,
    },
    categoryTabChip: {
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.xs + 2,
        borderRadius: BORDER_RADIUS.full,
        backgroundColor: COLORS.background,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    categoryTabChipActive: {
        backgroundColor: COLORS.primary,
        borderColor: COLORS.primary,
    },
    categoryTabText: {
        fontSize: FONT_SIZE.sm,
        fontWeight: FONT_WEIGHT.medium,
        color: COLORS.textSecondary,
    },
    categoryTabTextActive: {
        color: COLORS.textOnPrimary,
        fontWeight: FONT_WEIGHT.bold,
    },
    filterRow: {
        flexDirection: 'row',
        gap: SPACING.sm,
        marginTop: SPACING.md,
    },
    filterChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.xs,
        paddingHorizontal: SPACING.lg,
        paddingVertical: SPACING.sm,
        borderRadius: BORDER_RADIUS.full,
        borderWidth: 2,
        ...SHADOWS.sm,
    },
    // Near Expiry filter - Amber/Warning theme
    filterChipExpiry: {
        borderColor: COLORS.warning,
        backgroundColor: COLORS.warningSoft,
    },
    filterChipExpiryActive: {
        backgroundColor: COLORS.warning,
        borderColor: COLORS.warningDark,
    },
    // Low Stock filter - Red/Danger theme
    filterChipLowStock: {
        borderColor: COLORS.dangerLight,
        backgroundColor: COLORS.dangerSoft,
    },
    filterChipLowStockActive: {
        backgroundColor: COLORS.danger,
        borderColor: COLORS.dangerDark,
    },
    filterChipText: {
        fontSize: FONT_SIZE.sm,
        fontWeight: FONT_WEIGHT.semibold,
    },
    filterChipTextActive: {
        color: COLORS.textOnPrimary,
    },
    filterChipTextExpiry: {
        color: COLORS.warningDark,
    },
    filterChipTextLowStock: {
        color: COLORS.danger,
    },
    listContent: {
        paddingHorizontal: SPACING.xl,
        paddingBottom: 100,
    },
    productCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.surface,
        borderRadius: BORDER_RADIUS.lg,
        padding: SPACING.lg,
        marginBottom: SPACING.sm,
        overflow: 'hidden',
        ...SHADOWS.sm,
    },
    productCardExpired: {
        backgroundColor: COLORS.dangerSoft,
        borderLeftWidth: 4,
        borderLeftColor: COLORS.danger,
    },
    productCardDanger: {
        backgroundColor: COLORS.dangerSoft,
        borderLeftWidth: 4,
        borderLeftColor: COLORS.dangerLight,
    },
    productCardWarning: {
        backgroundColor: COLORS.warningSoft,
        borderLeftWidth: 4,
        borderLeftColor: COLORS.warning,
    },
    productCardLeft: {
        flex: 1,
    },
    productName: {
        fontSize: FONT_SIZE.body,
        fontWeight: FONT_WEIGHT.semibold,
        color: COLORS.textPrimary,
    },
    productBarcode: {
        fontSize: FONT_SIZE.xs,
        color: COLORS.textTertiary,
        marginTop: 2,
    },
    productCardRight: {
        alignItems: 'flex-end',
        marginRight: SPACING.md,
    },
    productPrice: {
        fontSize: FONT_SIZE.body,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.primary,
    },
    stockBadge: {
        backgroundColor: COLORS.accentSoft,
        paddingHorizontal: SPACING.sm,
        paddingVertical: 2,
        borderRadius: BORDER_RADIUS.sm,
        marginTop: 4,
    },
    stockBadgeLow: {
        backgroundColor: COLORS.warningSoft,
    },
    stockBadgeOut: {
        backgroundColor: COLORS.dangerSoft,
    },
    stockText: {
        fontSize: FONT_SIZE.xs,
        fontWeight: FONT_WEIGHT.semibold,
        color: COLORS.accent,
    },
    stockTextLow: {
        color: COLORS.warningDark,
    },
    stockTextOut: {
        color: COLORS.danger,
    },
    addStockButton: {
        padding: SPACING.sm,
    },
    expiryBadge: {
        paddingHorizontal: SPACING.sm,
        paddingVertical: 2,
        borderRadius: BORDER_RADIUS.sm,
        marginTop: 4,
    },
    expiryBadgeExpired: {
        backgroundColor: COLORS.dangerSoft,
    },
    expiryBadgeDanger: {
        backgroundColor: COLORS.dangerSoft,
    },
    expiryBadgeWarning: {
        backgroundColor: COLORS.warningSoft,
    },
    expiryBadgeText: {
        fontSize: FONT_SIZE.xs,
        fontWeight: FONT_WEIGHT.semibold,
    },
    expiryTextExpired: {
        color: COLORS.danger,
    },
    expiryTextDanger: {
        color: COLORS.danger,
    },
    expiryTextWarning: {
        color: COLORS.warningDark,
    },
    fab: {
        position: 'absolute',
        bottom: SPACING.xxl,
        right: SPACING.xl,
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: COLORS.primary,
        justifyContent: 'center',
        alignItems: 'center',
        ...SHADOWS.lg,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: SPACING.xxxxl * 2,
    },
    emptyTitle: {
        fontSize: FONT_SIZE.xl,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.textSecondary,
        marginTop: SPACING.lg,
    },
    emptyText: {
        fontSize: FONT_SIZE.md,
        color: COLORS.textTertiary,
        textAlign: 'center',
        marginTop: SPACING.sm,
        paddingHorizontal: SPACING.xxxl,
    },
    // Modal styles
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
        fontSize: FONT_SIZE.xl,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.textPrimary,
    },
    saveText: {
        fontSize: FONT_SIZE.body,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.primary,
    },
    formContent: {
        padding: SPACING.xl,
        paddingBottom: SPACING.xxxxl,
    },
    formGroup: {
        marginBottom: SPACING.lg,
    },
    formLabel: {
        fontSize: FONT_SIZE.sm,
        fontWeight: FONT_WEIGHT.semibold,
        color: COLORS.textPrimary,
        marginBottom: SPACING.xs,
    },
    formInput: {
        borderWidth: 1.5,
        borderColor: COLORS.border,
        borderRadius: BORDER_RADIUS.md,
        padding: SPACING.md,
        fontSize: FONT_SIZE.body,
        color: COLORS.textPrimary,
        backgroundColor: COLORS.surface,
    },
    formRow: {
        flexDirection: 'row',
    },
    unitChipsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: SPACING.xs,
    },
    unitChip: {
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.sm,
        borderRadius: BORDER_RADIUS.full,
        borderWidth: 1.5,
        borderColor: COLORS.border,
        backgroundColor: COLORS.surface,
    },
    unitChipSelected: {
        backgroundColor: COLORS.primary,
        borderColor: COLORS.primary,
    },
    unitChipText: {
        fontSize: FONT_SIZE.sm,
        fontWeight: FONT_WEIGHT.medium,
        color: COLORS.textSecondary,
    },
    unitChipTextSelected: {
        color: COLORS.textOnPrimary,
        fontWeight: FONT_WEIGHT.semibold,
    },
    deleteButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: SPACING.sm,
        marginTop: SPACING.xxl,
        paddingVertical: SPACING.lg,
        borderWidth: 1.5,
        borderColor: COLORS.danger,
        borderRadius: BORDER_RADIUS.md,
    },
    deleteText: {
        color: COLORS.danger,
        fontWeight: FONT_WEIGHT.semibold,
        fontSize: FONT_SIZE.body,
    },
    // Stock modal
    stockOverlay: {
        flex: 1,
        backgroundColor: COLORS.overlay,
        justifyContent: 'center',
        alignItems: 'center',
    },
    stockContent: {
        backgroundColor: COLORS.surface,
        borderRadius: BORDER_RADIUS.xl,
        padding: SPACING.xxl,
        width: '85%',
        ...SHADOWS.lg,
    },
    stockTitle: {
        fontSize: FONT_SIZE.xl,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.textPrimary,
        marginBottom: SPACING.sm,
    },
    stockProductName: {
        fontSize: FONT_SIZE.body,
        color: COLORS.textSecondary,
    },
    currentStock: {
        fontSize: FONT_SIZE.md,
        color: COLORS.textTertiary,
        marginBottom: SPACING.lg,
    },
    stockInput: {
        borderWidth: 1.5,
        borderColor: COLORS.border,
        borderRadius: BORDER_RADIUS.md,
        padding: SPACING.lg,
        fontSize: FONT_SIZE.xl,
        color: COLORS.textPrimary,
        backgroundColor: COLORS.background,
        textAlign: 'center',
        fontWeight: FONT_WEIGHT.bold,
    },
    stockActions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: SPACING.md,
        marginTop: SPACING.xl,
    },
    stockCancelButton: {
        paddingHorizontal: SPACING.xl,
        paddingVertical: SPACING.md,
    },
    stockCancelText: {
        color: COLORS.textSecondary,
        fontWeight: FONT_WEIGHT.medium,
        fontSize: FONT_SIZE.body,
    },
    stockSaveButton: {
        backgroundColor: COLORS.accent,
        paddingHorizontal: SPACING.xxl,
        paddingVertical: SPACING.md,
        borderRadius: BORDER_RADIUS.md,
    },
    stockSaveText: {
        color: COLORS.textOnPrimary,
        fontWeight: FONT_WEIGHT.semibold,
        fontSize: FONT_SIZE.body,
    },
    stockExpiryContainer: {
        marginTop: SPACING.lg,
    },
    stockExpiryLabel: {
        fontSize: FONT_SIZE.sm,
        fontWeight: FONT_WEIGHT.semibold,
        color: COLORS.textPrimary,
        marginBottom: SPACING.xs,
    },
    stockExpiryHint: {
        fontSize: FONT_SIZE.xs,
        color: COLORS.textTertiary,
        marginBottom: SPACING.sm,
    },
    stockExpiryInput: {
        borderWidth: 1.5,
        borderColor: COLORS.border,
        borderRadius: BORDER_RADIUS.md,
        padding: SPACING.md,
        fontSize: FONT_SIZE.body,
        color: COLORS.textPrimary,
        backgroundColor: COLORS.background,
        textAlign: 'center',
    },
});
