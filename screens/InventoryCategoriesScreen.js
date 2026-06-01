import React, { useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    FlatList,
    ActivityIndicator,
    TextInput
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZE, FONT_WEIGHT, BORDER_RADIUS, SHADOWS } from '../constants/theme';
import { getAllCategories } from '../db/categories';

export default function InventoryCategoriesScreen() {
    const navigation = useNavigation();
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    const loadData = useCallback(async () => {
        setLoading(true);
        try {
            const data = await getAllCategories();
            
            const standardCats = data.filter(c => c.name !== 'Other');
            const otherCat = data.find(c => c.name === 'Other') || { name: 'Other', productCount: 0 };
            const totalItems = data.reduce((sum, item) => sum + item.productCount, 0);

            const finalList = [
                { name: 'All Products', productCount: totalItems },
                ...standardCats,
                otherCat
            ];
            
            setCategories(finalList);
        } catch (err) {
            console.error('Failed to load categories', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [loadData])
    );

    const renderCard = ({ item }) => (
        <TouchableOpacity
            style={styles.card}
            onPress={() => navigation.navigate('InventoryList', { category: item.name })}
            activeOpacity={0.7}
        >
            <View style={styles.iconContainer}>
                <Ionicons 
                    name={
                        item.name === 'All Products' ? 'layers-outline' :
                        item.name === 'Other' ? 'folder-open-outline' : 
                        'pricetags-outline'
                    } 
                    size={28} 
                    color={COLORS.primary} 
                />
            </View>
            <Text style={styles.cardTitle} numberOfLines={2}>{item.name}</Text>
            <Text style={styles.cardCount}>{item.productCount} {item.productCount === 1 ? 'item' : 'items'}</Text>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <View>
                    <Text style={styles.headerTitle}>Categories</Text>
                    <Text style={styles.headerSub}>Select a category to view products</Text>
                </View>
                <TouchableOpacity
                    style={styles.restockScanBtn}
                    onPress={() => navigation.navigate('InventoryList', { category: 'All Categories', openRestock: true })}
                    activeOpacity={0.75}
                >
                    <Ionicons name="scan-outline" size={16} color={COLORS.accent} />
                    <Text style={styles.restockScanBtnText}>Restock</Text>
                </TouchableOpacity>
            </View>

            {/* Search */}
            <View style={styles.searchSection}>
                <View style={styles.searchWrapper}>
                    <Ionicons name="search" size={20} color={COLORS.textTertiary} />
                    <TextInput
                        style={styles.searchInput}
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        placeholder="Search all products..."
                        placeholderTextColor={COLORS.textTertiary}
                        onSubmitEditing={() => {
                            if (searchQuery.trim()) {
                                navigation.navigate('InventoryList', { category: 'All Categories', initialSearch: searchQuery });
                                setSearchQuery('');
                            }
                        }}
                    />
                </View>
            </View>

            {loading ? (
                <View style={styles.centerBox}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                </View>
            ) : categories.length === 0 ? (
                <View style={styles.centerBox}>
                    <Text style={styles.emptyText}>No categories found.</Text>
                </View>
            ) : (
                <FlatList
                    data={categories}
                    keyExtractor={(item) => item.name}
                    renderItem={renderCard}
                    numColumns={2}
                    contentContainerStyle={styles.gridParams}
                    columnWrapperStyle={styles.rowParams}
                    showsVerticalScrollIndicator={false}
                />
            )}

            {/* Floating Add Product Button */}
            {/* <TouchableOpacity 
                style={styles.fab} 
                onPress={() => navigation.navigate('InventoryList', { category: 'All Categories', openAddModal: true })}
            >
                <Ionicons name="add" size={30} color="#fff" />
            </TouchableOpacity> */}

            {/* Floating Scan Button */}
            <TouchableOpacity 
                style={styles.fab} 
                onPress={() => navigation.navigate('InventoryList', { category: 'All Categories', openScanner: true })}
            >
                <Ionicons name="scan" size={24} color="#fff" />
            </TouchableOpacity>
        </SafeAreaView>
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
        paddingTop: SPACING.xl,
        paddingBottom: SPACING.md,
    },
    headerTitle: {
        fontSize: FONT_SIZE.xxl,
        fontWeight: FONT_WEIGHT.extrabold,
        color: COLORS.textPrimary,
    },
    headerSub: {
        fontSize: FONT_SIZE.sm,
        color: COLORS.textSecondary,
        marginTop: 2,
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
    searchSection: {
        paddingHorizontal: SPACING.xl,
        marginBottom: SPACING.sm,
    },
    searchWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.surface,
        borderRadius: BORDER_RADIUS.md,
        paddingHorizontal: SPACING.md,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    searchInput: {
        flex: 1,
        paddingVertical: SPACING.md,
        marginLeft: SPACING.sm,
        fontSize: FONT_SIZE.body,
        color: COLORS.textPrimary,
    },
    centerBox: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyText: {
        color: COLORS.textTertiary,
        fontSize: FONT_SIZE.md,
    },
    gridParams: {
        padding: SPACING.lg,
        paddingBottom: 100, // accommodate FAB
    },
    rowParams: {
        justifyContent: 'space-between',
        marginBottom: SPACING.md,
    },
    card: {
        backgroundColor: COLORS.surface,
        width: '48%',
        borderRadius: BORDER_RADIUS.lg,
        padding: SPACING.lg,
        alignItems: 'center',
        ...SHADOWS.md,
    },
    iconContainer: {
        width: 56,
        height: 56,
        borderRadius: BORDER_RADIUS.full,
        backgroundColor: COLORS.background,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: SPACING.md,
    },
    cardTitle: {
        fontSize: FONT_SIZE.md,
        fontWeight: FONT_WEIGHT.bold,
        color: COLORS.textPrimary,
        textAlign: 'center',
        marginBottom: 4,
    },
    cardCount: {
        fontSize: FONT_SIZE.xs,
        color: COLORS.textSecondary,
    },
    fab: {
        position: 'absolute',
        bottom: SPACING.xl,
        right: SPACING.xl,
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: COLORS.primary,
        justifyContent: 'center',
        alignItems: 'center',
        ...SHADOWS.lg,
        elevation: 5,
    },
});
