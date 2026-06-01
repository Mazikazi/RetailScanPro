// POS (Seller Mode) Screen — rapid scan checkout with cart, discounts, payment, receipt
import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Alert,
    Dimensions,
    Vibration,
    Modal,
    ScrollView,
    TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS, SPACING, FONT_SIZE, FONT_WEIGHT, BORDER_RADIUS, SHADOWS } from '../constants/theme';
import { Animated } from 'react-native';
import { getProductByBarcode, getAllProducts } from '../db/products';
import { getSettings, hasManagerPin } from '../db/settings';
import { createTransaction, getTransactionById, getTransactions } from '../db/transactions';
import { logOverride } from '../db/overrides';
import { calculateCartTotals } from '../utils/discount';
import BarcodeScanner from '../components/BarcodeScanner';
import CartItem from '../components/CartItem';
import DiscountModal from '../components/DiscountModal';
import PinOverrideModal from '../components/PinOverrideModal';
import PaymentSheet from '../components/PaymentSheet';
import ReceiptPreview from '../components/ReceiptPreview';
import EmptyState from '../components/EmptyState';

const CART_STORAGE_KEY = 'retailscan_cart';

export default function POSScreen() {
    const [cart, setCart] = useState([]);
    const [showScanner, setShowScanner] = useState(true);
    const [settings, setSettings] = useState(null);
    const [hasPinSet, setHasPinSet] = useState(false);

    // Modal states
    const [discountItem, setDiscountItem] = useState(null);
    const [showDiscountModal, setShowDiscountModal] = useState(false);
    const [showPinModal, setShowPinModal] = useState(false);
    const [overrideTarget, setOverrideTarget] = useState(null);
    const [showPayment, setShowPayment] = useState(false);
    const [completedTransaction, setCompletedTransaction] = useState(null);
    const [completedItems, setCompletedItems] = useState(null);
    const [showHistory, setShowHistory] = useState(false);
    const [salesHistory, setSalesHistory] = useState([]);
    const [viewingReceipt, setViewingReceipt] = useState(null);
    const scannerRef = useRef(null);
    const [scannerMode, setScannerMode] = useState('batch');
    const [tapReady, setTapReady] = useState(false);
    
    // Search Picker & Weight Tracking
    const [searchResults, setSearchResults] = useState([]);
    const [showSearchPicker, setShowSearchPicker] = useState(false);
    const [showWeightModal, setShowWeightModal] = useState(false);
    const [pendingWeight, setPendingWeight] = useState(null);
    const [weightQuery, setWeightQuery] = useState('');
    const [weightValue, setWeightValue] = useState('');
    const [liveWeightPreview, setLiveWeightPreview] = useState(null);

    // // Live preview for weight checkout
    // useEffect(() => {
    //     let active = true;
    //     if (!weightQuery.trim()) {
    //         setLiveWeightPreview(null);
    //         return;
    //     }
    //     const timer = setTimeout(async () => {
    //         try {
    //             let prod = await getProductByBarcode(weightQuery);
    //             if (!prod) {
    //                 const matches = await getAllProducts(weightQuery);
    //                 if (matches && matches.length > 0) {
    //                     prod = matches[0];
    //                 }
    //             }
    //             if (active) setLiveWeightPreview(prod);
    //         } catch (err) {}
    //     }, 200);
    //     return () => {
    //         active = false;
    //         clearTimeout(timer);
    //     };
    // }, [weightQuery]);

    const handleConfirmWeightProduct = async () => {
        if (!weightQuery.trim()) return;
        try {
            let prod = await getProductByBarcode(weightQuery);
            if (!prod) {
                const matches = await getAllProducts(weightQuery);
                if (matches && matches.length > 0) {
                    prod = matches[0];
                }
            }
            if (prod) {
                setLiveWeightPreview(prod);
            } else {
                setLiveWeightPreview(null);
                Alert.alert("Not Found", "No product matches this search.");
            }
        } catch (err) {}
    };

    const lastScannedRef = useRef('');
    const lastScanTimeRef = useRef(0);
    const scannerWasVisibleRef = useRef(true);

    // Load settings
    useFocusEffect(
        useCallback(() => {
            loadSettings();
            loadSavedCart();

            // Re-mount scanner when tab gains focus (forces camera reinitialization)
            if (scannerWasVisibleRef.current) {
                setShowScanner(false);
                const timer = setTimeout(() => setShowScanner(true), 100);
                return () => clearTimeout(timer);
            }

            return () => {
                // Remember scanner state when leaving tab
                scannerWasVisibleRef.current = showScanner;
            };
        }, [])
    );

    const loadSettings = async () => {
        try {
            const s = await getSettings();
            setSettings(s);
            const pinSet = await hasManagerPin();
            setHasPinSet(pinSet);
        } catch (err) {
            console.error('Load settings error:', err);
        }
    };

    // Cart persistence
    const loadSavedCart = async () => {
        try {
            const saved = await AsyncStorage.getItem(CART_STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    setCart(parsed);
                }
            }
        } catch (err) {
            console.error('Load cart error:', err);
        }
    };

    useEffect(() => {
        if (cart.length > 0) {
            AsyncStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
        } else {
            AsyncStorage.removeItem(CART_STORAGE_KEY);
        }
    }, [cart]);

    // Handle barcode or text scan
    const handleScan = async (query, explicitWeight = null) => {
        // Debounce: ignore same query within 1.5 seconds if auto-scanning
        const now = Date.now();
        if (query === lastScannedRef.current && now - lastScanTimeRef.current < 1500 && scannerMode !== 'manual' && scannerMode !== 'weight') {
            return;
        }
        lastScannedRef.current = query;
        lastScanTimeRef.current = now;

        try {
            // 1. Try exact barcode match (fastest)
            let product = await getProductByBarcode(query);
            
            // 2. If not found, try searching by name or code
            if (!product) {
                const results = await getAllProducts(query);
                if (results && results.length === 1) {
                    product = results[0]; // Exact single match
                } else if (results && results.length > 1) {
                    setPendingWeight(explicitWeight);
                    setSearchResults(results);
                    setShowSearchPicker(true);
                    return;
                }
            }

            if (!product) {
                Vibration.vibrate(200);
                Alert.alert(
                    'Not Found',
                    `No product matches "${query}". Add it in Inventory first.`,
                    [{ text: 'OK' }]
                );
                return;
            }

            processProductAdd(product, explicitWeight);
        } catch (err) {
            console.error('Scan lookup error:', err);
        }
    };

    const handleWeightScan = (query, weightValue) => {
        handleScan(query, weightValue);
    };

    const processProductAdd = (product, explicitWeight = null) => {
        const weightToUse = explicitWeight || pendingWeight || null;
        const qtyToAdd = weightToUse ? parseFloat(weightToUse) : 1;

        if (product.quantity > 0 && product.quantity < qtyToAdd && product.quantity !== -1) {
            Alert.alert('Low Stock Warning', `You requested ${qtyToAdd} but only ${product.quantity} is in stock, allowing anyway.`);
        }
        
        if (product.quantity <= 0) {
            Alert.alert('Out of Stock', `${product.name} is currently out of stock.`);
            return;
        }

        Vibration.vibrate(50);
        addToCart(product, qtyToAdd);
        setShowSearchPicker(false);
        setPendingWeight(null);
    };

    const addToCart = (product, qtyToAdd = 1) => {
        setCart((prev) => {
            const existingIndex = prev.findIndex((i) => i.product_id === product.id);
            if (existingIndex >= 0) {
                // Increment quantity
                const updated = [...prev];
                const item = { ...updated[existingIndex] };
                item.quantity += qtyToAdd;
                item.line_total = item.final_price * item.quantity;
                updated[existingIndex] = item;
                return updated;
            } else {
                // Add new item
                return [
                    ...prev,
                    {
                        product_id: product.id,
                        product_name: product.name,
                        unit_price: product.selling_price,
                        min_selling_price: product.min_selling_price,
                        final_price: product.selling_price,
                        discount_amount: 0,
                        quantity: qtyToAdd,
                        unit: product.unit || 'pcs',
                        line_total: product.selling_price * qtyToAdd,
                    },
                ];
            }
        });
    };

    const incrementItem = (productId) => {
        setCart((prev) =>
            prev.map((item) =>
                item.product_id === productId
                    ? { ...item, quantity: item.quantity + 1, line_total: item.final_price * (item.quantity + 1) }
                    : item
            )
        );
    };

    const decrementItem = (productId) => {
        setCart((prev) => {
            const item = prev.find((i) => i.product_id === productId);
            if (item && item.quantity <= 1) {
                return prev.filter((i) => i.product_id !== productId);
            }
            return prev.map((i) =>
                i.product_id === productId
                    ? { ...i, quantity: i.quantity - 1, line_total: i.final_price * (i.quantity - 1) }
                    : i
            );
        });
    };

    const removeItem = (productId) => {
        setCart((prev) => prev.filter((i) => i.product_id !== productId));
    };

    const editQuantity = (productId, newQuantity) => {
        if (newQuantity <= 0) return;
        setCart((prev) =>
            prev.map((i) =>
                i.product_id === productId
                    ? { ...i, quantity: newQuantity, line_total: parseFloat((i.final_price * newQuantity).toFixed(2)) }
                    : i
            )
        );
    };

    const applyItemDiscount = ({ product_id, discount_amount, final_price }) => {
        setCart((prev) =>
            prev.map((item) =>
                item.product_id === product_id
                    ? {
                        ...item,
                        discount_amount,
                        final_price,
                        line_total: final_price * item.quantity,
                    }
                    : item
            )
        );
    };

    const handleRequestOverride = (item) => {
        if (!hasPinSet) {
            Alert.alert('No PIN Set', 'Set a Manager PIN in Settings to enable overrides.');
            return;
        }
        setOverrideTarget(item);
        setShowPinModal(true);
    };

    const handlePinSuccess = async () => {
        if (overrideTarget) {
            // Log the override
            try {
                await logOverride({
                    product_id: overrideTarget.product_id,
                    original_min_price: overrideTarget.min_selling_price,
                    final_price: 0, // They can now set any discount
                    approved: true,
                });
            } catch (err) {
                console.error('Log override error:', err);
            }

            // Apply the discount bypassing floor
            setCart((prev) =>
                prev.map((item) =>
                    item.product_id === overrideTarget.product_id
                        ? { ...item, min_selling_price: 0 } // Remove floor temporarily
                        : item
                )
            );

            // Reopen discount modal for the item
            setTimeout(() => {
                const item = cart.find((i) => i.product_id === overrideTarget.product_id);
                if (item) {
                    setDiscountItem({ ...item, min_selling_price: 0 });
                    setShowDiscountModal(true);
                }
                setOverrideTarget(null);
            }, 300);
        }
    };

    const handleCheckout = () => {
        if (cart.length === 0) {
            Alert.alert('Empty Cart', 'Add products to cart before checkout');
            return;
        }
        setShowPayment(true);
    };

    const handlePaymentComplete = async ({ payment_method, upi_ref }) => {
        const totals = calculateCartTotals(cart);

        try {
            const { txnId } = await createTransaction(
                {
                    payment_method,
                    subtotal: totals.subtotal,
                    discount_total: totals.discountTotal,
                    grand_total: totals.grandTotal,
                    upi_ref,
                },
                cart
            );

            // Fetch the completed transaction for receipt
            const txn = await getTransactionById(txnId);
            setCompletedTransaction(txn);
            setCompletedItems(cart);
            setShowPayment(false);
            setCart([]);
            await AsyncStorage.removeItem(CART_STORAGE_KEY);
        } catch (error) {
            Alert.alert('Error', 'Failed to save transaction. Cart is preserved.');
            console.error('Transaction error:', error);
        }
    };

    const handleNewSale = () => {
        setCompletedTransaction(null);
        setCompletedItems(null);
        setShowScanner(true);
    };

    const clearCart = () => {
        Alert.alert('Clear Cart', 'Remove all items from cart?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Clear', style: 'destructive', onPress: () => setCart([]) },
        ]);
    };

    const openHistory = async () => {
        try {
            const txns = await getTransactions(100, 0);
            setSalesHistory(txns);
            setShowHistory(true);
        } catch (err) {
            console.error('Load history error:', err);
        }
    };

    const viewReceiptFromHistory = async (txn) => {
        try {
            const fullTxn = await getTransactionById(txn.id);
            setViewingReceipt(fullTxn);
            setViewingReceiptItems(fullTxn.items);
            setShowHistory(false);
        } catch (err) {
            console.error('View receipt error:', err);
        }
    };

    const totals = calculateCartTotals(cart);

    // Show receipt from history
    if (viewingReceipt) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <ReceiptPreview
                    storeName={settings?.store_name || 'Store'}
                    transaction={viewingReceipt}
                    items={viewingReceiptItems}
                    onNewSale={() => {
                        setViewingReceipt(null);
                        setViewingReceiptItems(null);
                    }}
                />
            </SafeAreaView>
        );
    }

    // Show receipt if transaction completed
    if (completedTransaction) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <ReceiptPreview
                    storeName={settings?.store_name || 'Store'}
                    transaction={completedTransaction}
                    items={completedItems}
                    onNewSale={handleNewSale}
                />
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Point of Sale</Text>
                <View style={styles.headerActions}>
                    <TouchableOpacity onPress={openHistory} style={styles.historyButton}>
                        <Ionicons name="receipt-outline" size={20} color={COLORS.primary} />
                    </TouchableOpacity>
                    {cart.length > 0 && (
                        <TouchableOpacity onPress={clearCart} style={styles.clearButton}>
                            <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
                        </TouchableOpacity>
                    )}
                    <TouchableOpacity
                        style={styles.scanToggle}
                        onPress={() => setShowScanner(!showScanner)}
                    >
                        <Ionicons
                            name={showScanner ? 'list' : 'scan'}
                            size={20}
                            color={COLORS.primary}
                        />
                    </TouchableOpacity>
                </View>
            </View>

            {/* Scanner Area */}
            {showScanner && (
                <View style={styles.scannerContainer}>
                    <BarcodeScanner
                        ref={scannerRef}
                        onScan={handleScan}
                        onOpenWeightModal={() => setShowWeightModal(true)}
                        continuous={true}
                        hideInternalTapButton={true}
                        onModeChange={setScannerMode}
                        onTapReadyChange={setTapReady}
                    />
                </View>
            )}

            {/* Cart */}
            <View style={[styles.cartContainer, !showScanner && { flex: 1 }]}>
                <View style={styles.cartHeader}>
                    <Text style={styles.cartTitle}>Cart ({cart.length})</Text>
                    {!showScanner && (
                        <TouchableOpacity onPress={() => setShowScanner(true)}>
                            <Ionicons name="scan" size={20} color={COLORS.primary} />
                        </TouchableOpacity>
                    )}
                </View>

                <FlatList
                    data={cart}
                    keyExtractor={(item) => item.product_id}
                    renderItem={({ item }) => (
                        <CartItem
                            item={item}
                            onIncrement={incrementItem}
                            onDecrement={decrementItem}
                            onRemove={removeItem}
                            onEditQuantity={editQuantity}
                            onDiscount={(i) => {
                                setDiscountItem(i);
                                setShowDiscountModal(true);
                            }}
                        />
                    )}
                    contentContainerStyle={styles.cartList}
                    ListEmptyComponent={
                        <EmptyState
                            icon="cart-outline"
                            title="Cart is empty"
                            subtitle="Scan items to start a sale"
                        />
                    }
                />

                {/* Totals & Checkout */}
                {cart.length > 0 && (
                    <View style={styles.checkoutBar}>
                        <View style={styles.totalsColumn}>
                            {totals.discountTotal > 0 && (
                                <Text style={styles.discountTotalText}>
                                    Discount: -₹{totals.discountTotal.toFixed(2)}
                                </Text>
                            )}
                            <Text style={styles.grandTotal}>₹{totals.grandTotal.toFixed(2)}</Text>
                        </View>
                        <TouchableOpacity style={styles.checkoutButton} onPress={handleCheckout}>
                            <Text style={styles.checkoutText}>Checkout</Text>
                            <Ionicons name="arrow-forward" size={20} color={COLORS.textOnPrimary} />
                        </TouchableOpacity>
                    </View>
                )}
            </View>

            {/* Discount Modal */}
            <DiscountModal
                visible={showDiscountModal}
                onClose={() => setShowDiscountModal(false)}
                item={discountItem}
                onApply={applyItemDiscount}
                onRequestOverride={handleRequestOverride}
            />

            {/* PIN Override Modal */}
            <PinOverrideModal
                visible={showPinModal}
                onClose={() => setShowPinModal(false)}
                onSuccess={handlePinSuccess}
            />

            {/* Payment Sheet */}
            <PaymentSheet
                visible={showPayment}
                onClose={() => setShowPayment(false)}
                grandTotal={totals.grandTotal}
                storeName={settings?.store_name || 'Store'}
                upiId={settings?.upi_id || ''}
                onPaymentComplete={handlePaymentComplete}
            />

            {/* Sales History Modal */}
            <Modal visible={showHistory} animationType="slide">
                <SafeAreaView style={styles.container} edges={['top']}>
                    <View style={styles.historyHeader}>
                        <TouchableOpacity onPress={() => setShowHistory(false)}>
                            <Ionicons name="close" size={24} color={COLORS.textSecondary} />
                        </TouchableOpacity>
                        <Text style={styles.historyTitle}>Sales History</Text>
                        <View style={{ width: 24 }} />
                    </View>
                    <ScrollView contentContainerStyle={styles.historyList}>
                        {salesHistory.length === 0 ? (
                            <View style={styles.emptyCart}>
                                <Ionicons name="receipt-outline" size={40} color={COLORS.textTertiary} />
                                <Text style={styles.emptyCartText}>No sales yet</Text>
                            </View>
                        ) : (
                            salesHistory.map((txn) => {
                                const date = new Date(txn.created_at);
                                const dateStr = date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
                                const timeStr = date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
                                return (
                                    <TouchableOpacity
                                        key={txn.id}
                                        style={styles.historyCard}
                                        onPress={() => viewReceiptFromHistory(txn)}
                                    >
                                        <View style={styles.historyCardLeft}>
                                            <Text style={styles.historyReceiptNum}>
                                                Receipt #{txn.receipt_number || '—'}
                                            </Text>
                                            <Text style={styles.historyDate}>{dateStr} • {timeStr}</Text>
                                        </View>
                                        <View style={styles.historyCardRight}>
                                            <Text style={styles.historyAmount}>₹{txn.grand_total.toFixed(2)}</Text>
                                            <View style={[
                                                styles.historyPaymentBadge,
                                                txn.payment_method === 'UPI' ? styles.upiBadgeSmall : styles.cashBadgeSmall
                                            ]}>
                                                <Text style={[
                                                    styles.historyPaymentText,
                                                    { color: txn.payment_method === 'UPI' ? COLORS.upiGreen : COLORS.cashAmber }
                                                ]}>{txn.payment_method}</Text>
                                            </View>
                                        </View>
                                        <Ionicons name="chevron-forward" size={18} color={COLORS.textTertiary} />
                                    </TouchableOpacity>
                                );
                            })
                        )}
                    </ScrollView>
                </SafeAreaView>
            </Modal>

            {/* Search Picker Modal */}
            <Modal visible={showSearchPicker} animationType="slide">
                <SafeAreaView style={styles.container} edges={['top']}>
                    <View style={styles.historyHeader}>
                        <TouchableOpacity onPress={() => setShowSearchPicker(false)}>
                            <Ionicons name="close" size={24} color={COLORS.textSecondary} />
                        </TouchableOpacity>
                        <Text style={styles.historyTitle}>Select Product</Text>
                        <View style={{ width: 24 }} />
                    </View>
                    <FlatList
                        data={searchResults}
                        keyExtractor={item => item.id}
                        contentContainerStyle={styles.historyList}
                        renderItem={({ item }) => (
                            <TouchableOpacity
                                style={styles.historyCard}
                                onPress={() => processProductAdd(item)}
                            >
                                <View style={styles.historyCardLeft}>
                                    <Text style={styles.historyReceiptNum} numberOfLines={1}>{item.name}</Text>
                                    <Text style={styles.historyDate}>{item.barcode || item.custom_code || 'No code'} • Stock: {item.quantity} {item.unit}</Text>
                                </View>
                                <View style={styles.historyCardRight}>
                                    <Text style={styles.historyAmount}>₹{item.selling_price.toFixed(2)}</Text>
                                </View>
                                <Ionicons name="add-circle" size={24} color={COLORS.primary} style={{ marginLeft: SPACING.md }} />
                            </TouchableOpacity>
                        )}
                        ItemSeparatorComponent={() => <View style={{ height: SPACING.xs }} />}
                    />
                </SafeAreaView>
            </Modal>

            {/* Weight Counter Modal */}
            <Modal visible={showWeightModal} animationType="slide">
                <SafeAreaView style={styles.container} edges={['top']}>
                    <View style={styles.historyHeader}>
                         <TouchableOpacity onPress={() => setShowWeightModal(false)}>
                              <Ionicons name="close" size={24} color={COLORS.textSecondary} />
                         </TouchableOpacity>
                         <Text style={styles.historyTitle}>Weight Counter</Text>
                         <View style={{ width: 24 }} />
                    </View>
                    <View style={styles.weightModalBody}>
                        <Ionicons name="scale-outline" size={64} color={COLORS.primary} style={{ marginBottom: SPACING.xl, alignSelf: 'center' }} />
                        
                        {/* <Text style={styles.weightLabel}>1. Search Product</Text> */}
                        <Text style={styles.weightLabel}>Search Product</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <TextInput
                                style={[styles.weightInput, { flex: 1, marginRight: SPACING.md }]}
                                value={weightQuery}
                                onChangeText={(text) => {
                                    setWeightQuery(text);
                                    if (liveWeightPreview) setLiveWeightPreview(null); // Reset confirmed on typing
                                }}
                                placeholder="Type product name or code..."
                                placeholderTextColor={COLORS.textTertiary}
                                autoFocus
                                onSubmitEditing={handleConfirmWeightProduct}
                            />
                            <TouchableOpacity 
                                style={{ 
                                    backgroundColor: COLORS.primary, 
                                    paddingHorizontal: SPACING.lg, 
                                    justifyContent: 'center', 
                                    alignItems: 'center',
                                    borderRadius: BORDER_RADIUS.md,
                                    height: 54, // roughly matching input height
                                    opacity: weightQuery.trim() ? 1 : 0.5
                                }}
                                onPress={handleConfirmWeightProduct}
                                disabled={!weightQuery.trim()}
                            >
                                <Ionicons name="search" size={24} color={COLORS.textOnPrimary} />
                            </TouchableOpacity>
                        </View>
                        
                        {/* {weightQuery.trim().length > 0 && ( */}
                        {liveWeightPreview && (
                            <Text style={{ 
                                color: COLORS.primary, 
                                fontSize: FONT_SIZE.md, 
                                marginTop: SPACING.sm, 
                                marginLeft: SPACING.xs,
                                fontWeight: 'bold'
                            }}>
                                Found: {liveWeightPreview.name} ({liveWeightPreview.unit || 'pcs'})
                            </Text>
                        )}

                        {/* <Text style={styles.weightLabel}>2. Enter Exact Weight</Text> */}
                        <Text style={[styles.weightLabel, { marginTop: SPACING.xl }]}>Enter Exact Weight</Text>
                        <TextInput
                            style={styles.weightInput}
                            value={weightValue}
                            onChangeText={setWeightValue}
                            placeholder="e.g. 1.250"
                            placeholderTextColor={COLORS.textTertiary}
                            keyboardType="numeric"
                            returnKeyType="done"
                            editable={!!liveWeightPreview}
                        />

                        <TouchableOpacity 
                            style={[
                                styles.checkoutButton, 
                                { marginTop: SPACING.xxl, justifyContent: 'center' },
                                (!liveWeightPreview || !weightValue.trim() || isNaN(parseFloat(weightValue))) && { opacity: 0.5 }
                            ]}
                            onPress={() => {
                                if(liveWeightPreview && parseFloat(weightValue) > 0) {
                                    // Use liveWeightPreview's actual code/name so it strictly adds what we confirmed!
                                    handleWeightScan(liveWeightPreview.barcode || liveWeightPreview.name, weightValue);
                                    setShowWeightModal(false);
                                    setWeightQuery('');
                                    setWeightValue('');
                                    setLiveWeightPreview(null);
                                }
                            }}
                            disabled={!liveWeightPreview || !weightValue.trim() || isNaN(parseFloat(weightValue))}
                        >
                            <Text style={styles.checkoutText}>Add to Cart</Text>
                        </TouchableOpacity>
                    </View>
                </SafeAreaView>
            </Modal>

            {/* Floating Tap Button for POS Screen */}
            {showScanner && scannerMode === 'tap' && (
                <View style={[styles.posFloatingTapContainer, { bottom: cart.length > 0 ? 100 : SPACING.xl }]} pointerEvents="box-none">
                    <TouchableOpacity
                        style={[
                            styles.posCaptureButton,
                            tapReady && styles.posCaptureButtonActive,
                        ]}
                        onPress={() => scannerRef.current?.triggerTap()}
                        activeOpacity={0.7}
                    >
                        <View style={[
                            styles.posCaptureButtonInner,
                            tapReady && styles.posCaptureButtonInnerActive,
                        ]}>
                            <Ionicons
                                name={tapReady ? 'radio-button-on' : 'scan-outline'}
                                size={32}
                                color={tapReady ? COLORS.danger : COLORS.textOnPrimary}
                            />
                        </View>
                    </TouchableOpacity>
                </View>
            )}
        </SafeAreaView>
    );
}

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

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
        paddingVertical: SPACING.md,
    },
    headerTitle: {
        fontSize: FONT_SIZE.xxl,
        fontWeight: FONT_WEIGHT.extrabold,
        color: COLORS.textPrimary,
    },
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.md,
    },
    clearButton: {
        padding: SPACING.sm,
    },
    scanToggle: {
        padding: SPACING.sm,
        backgroundColor: COLORS.primarySoft,
        borderRadius: BORDER_RADIUS.full,
    },
    historyButton: {
        padding: SPACING.sm,
    },
    scannerContainer: {
        height: SCREEN_HEIGHT * 0.28,
        borderRadius: BORDER_RADIUS.lg,
        overflow: 'hidden',
        marginHorizontal: SPACING.xl,
        ...SHADOWS.md,
    },
    cartContainer: {
        flex: 1,
        marginTop: SPACING.md,
    },
    cartHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: SPACING.xl,
        paddingVertical: SPACING.sm,
    },
    cartTitle: {
        fontSize: FONT_SIZE.lg,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.textPrimary,
    },
    cartList: {
        paddingHorizontal: SPACING.xl,
        paddingBottom: SPACING.xl,
    },
    emptyCart: {
        alignItems: 'center',
        paddingVertical: SPACING.xxxl,
    },
    emptyCartText: {
        color: COLORS.textTertiary,
        fontSize: FONT_SIZE.md,
        marginTop: SPACING.sm,
    },
    checkoutBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: SPACING.xl,
        paddingVertical: SPACING.lg,
        backgroundColor: COLORS.surface,
        borderTopWidth: 1,
        borderTopColor: COLORS.borderLight,
        ...SHADOWS.md,
    },
    totalsColumn: {
        flex: 1,
    },
    discountTotalText: {
        fontSize: FONT_SIZE.sm,
        color: COLORS.accent,
        fontWeight: FONT_WEIGHT.medium,
    },
    grandTotal: {
        fontSize: FONT_SIZE.xxl,
        fontWeight: FONT_WEIGHT.extrabold,
        color: COLORS.textPrimary,
    },
    checkoutButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.primary,
        paddingHorizontal: SPACING.xxl,
        paddingVertical: SPACING.md,
        borderRadius: BORDER_RADIUS.full,
        gap: SPACING.sm,
        ...SHADOWS.md,
    },
    checkoutText: {
        color: COLORS.textOnPrimary,
        fontSize: FONT_SIZE.lg,
        fontWeight: FONT_WEIGHT.bold,
    },
    // History modal styles
    historyHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: SPACING.xl,
        paddingVertical: SPACING.lg,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.borderLight,
        backgroundColor: COLORS.surface,
    },
    historyTitle: {
        fontSize: FONT_SIZE.xl,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.textPrimary,
    },
    historyList: {
        padding: SPACING.xl,
        paddingBottom: SPACING.xxxxl,
    },
    historyCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.surface,
        borderRadius: BORDER_RADIUS.md,
        padding: SPACING.lg,
        marginBottom: SPACING.sm,
        ...SHADOWS.sm,
    },
    historyCardLeft: {
        flex: 1,
    },
    historyReceiptNum: {
        fontSize: FONT_SIZE.body,
        fontWeight: FONT_WEIGHT.semibold,
        color: COLORS.textPrimary,
    },
    historyDate: {
        fontSize: FONT_SIZE.xs,
        color: COLORS.textTertiary,
        marginTop: 2,
    },
    historyCardRight: {
        alignItems: 'flex-end',
        marginRight: SPACING.sm,
    },
    historyAmount: {
        fontSize: FONT_SIZE.body,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.primary,
    },
    historyPaymentBadge: {
        paddingHorizontal: SPACING.sm,
        paddingVertical: 2,
        borderRadius: BORDER_RADIUS.sm,
        marginTop: 4,
    },
    upiBadgeSmall: {
        backgroundColor: COLORS.upiBackground,
    },
    cashBadgeSmall: {
        backgroundColor: COLORS.cashBackground,
    },
    historyPaymentText: {
        fontSize: FONT_SIZE.xs,
        fontWeight: FONT_WEIGHT.semibold,
    },
    posFloatingTapContainer: {
        position: 'absolute',
        left: 0,
        right: 0,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 50,
    },
    posCaptureButton: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: COLORS.primary,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 4,
        borderColor: COLORS.primaryLight,
        ...SHADOWS.lg,
    },
    posCaptureButtonActive: {
        borderColor: COLORS.danger,
        backgroundColor: COLORS.surface,
    },
    posCaptureButtonInner: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    posCaptureButtonInnerActive: {
        backgroundColor: 'rgba(255,80,80,0.1)',
    },
    weightModalBody: {
        padding: SPACING.xl,
        flex: 1,
    },
    weightLabel: {
        fontSize: FONT_SIZE.md,
        fontWeight: FONT_WEIGHT.semibold,
        color: COLORS.textSecondary,
        marginBottom: SPACING.sm,
        marginTop: SPACING.md,
    },
    weightInput: {
        borderWidth: 1.5,
        borderColor: COLORS.border,
        borderRadius: BORDER_RADIUS.md,
        padding: SPACING.lg,
        fontSize: FONT_SIZE.lg,
        color: COLORS.textPrimary,
        backgroundColor: COLORS.surface,
    },
});
