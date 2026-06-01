// RetailScan Pro — Main App Entry
// Navigation setup with setup flow guard
import React, { useState, useEffect, useCallback } from 'react';
import { View, ActivityIndicator, StyleSheet, StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { getDatabase } from './db/database';
import { isSetupComplete } from './db/settings';
import { COLORS, FONT_SIZE, FONT_WEIGHT, SHADOWS } from './constants/theme';

import SetupScreen from './screens/SetupScreen';
import InventoryCategoriesScreen from './screens/InventoryCategoriesScreen';
import InventoryScreen from './screens/InventoryScreen';
import POSScreen from './screens/POSScreen';
import SettingsScreen from './screens/SettingsScreen';
import DailyAnalyticsScreen from './screens/DailyAnalyticsScreen';
import MonthlyAnalyticsScreen from './screens/MonthlyAnalyticsScreen';
import ProductInsightsScreen from './screens/ProductInsightsScreen';
import RecentTransactionsScreen from './screens/RecentTransactionsScreen';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

const Tab = createBottomTabNavigator();
const SettingsStack = createNativeStackNavigator();
const InventoryStack = createNativeStackNavigator();

function InventoryStackScreen() {
  return (
    <InventoryStack.Navigator screenOptions={{ 
        headerStyle: { backgroundColor: COLORS.background },
        headerTintColor: COLORS.textPrimary,
        headerTitleStyle: { fontWeight: FONT_WEIGHT.bold },
        headerShadowVisible: false,
        headerBackTitleVisible: false,
        contentStyle: { backgroundColor: COLORS.background }
    }}>
      <InventoryStack.Screen name="InventoryCategories" component={InventoryCategoriesScreen} options={{ headerShown: false }} />
      <InventoryStack.Screen name="InventoryList" component={InventoryScreen} options={{ headerShown: false }} />
    </InventoryStack.Navigator>
  );
}

function SettingsStackScreen() {
  return (
    <SettingsStack.Navigator screenOptions={{ 
        headerStyle: { backgroundColor: COLORS.background },
        headerTintColor: COLORS.textPrimary,
        headerTitleStyle: { fontWeight: FONT_WEIGHT.bold },
        headerShadowVisible: false,
        headerBackTitleVisible: false,
        contentStyle: { backgroundColor: COLORS.background }
    }}>
      <SettingsStack.Screen name="SettingsMain" component={SettingsScreen} options={{ headerShown: false }} />
      <SettingsStack.Screen name="DailyAnalytics" component={DailyAnalyticsScreen} options={{ title: 'Daily Analytics' }} />
      <SettingsStack.Screen name="MonthlyAnalytics" component={MonthlyAnalyticsScreen} options={{ title: 'Monthly Analytics' }} />
      <SettingsStack.Screen name="ProductInsights" component={ProductInsightsScreen} options={{ title: 'Product Insights' }} />
      <SettingsStack.Screen name="RecentTransactions" component={RecentTransactionsScreen} options={{ title: 'Recent Transactions' }} />
    </SettingsStack.Navigator>
  );
}

function MainNavigator() {
  const insets = useSafeAreaInsets();
  
  return (
    <NavigationContainer>
      <Tab.Navigator
        initialRouteName="POS"
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarIcon: ({ focused, color, size }) => {
            let iconName;
            if (route.name === 'Inventory') {
              iconName = focused ? 'cube' : 'cube-outline';
            } else if (route.name === 'POS') {
              iconName = focused ? 'scan-circle' : 'scan-circle-outline';
            } else if (route.name === 'Settings') {
              iconName = focused ? 'settings' : 'settings-outline';
            }
            return <Ionicons name={iconName} size={size} color={color} />;
          },
          tabBarActiveTintColor: COLORS.primary,
          tabBarInactiveTintColor: COLORS.textTertiary,
          tabBarStyle: [
            styles.tabBar, 
            { 
              height: 60 + insets.bottom, 
              paddingBottom: 8 + insets.bottom 
            }
          ],
          tabBarLabelStyle: styles.tabBarLabel,
        })}
      >
        <Tab.Screen
          name="Inventory"
          component={InventoryStackScreen}
          options={{ tabBarLabel: 'Inventory' }}
        />
        <Tab.Screen
          name="POS"
          component={POSScreen}
          options={{ tabBarLabel: 'Sell' }}
        />
        <Tab.Screen
          name="Settings"
          component={SettingsStackScreen}
          options={{ tabBarLabel: 'Settings' }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  const [loading, setLoading] = useState(true);
  const [setupDone, setSetupDone] = useState(false);

  const checkSetup = useCallback(async () => {
    try {
      // Initialize database on app start
      await getDatabase();
      const done = await isSetupComplete();
      setSetupDone(done);
    } catch (error) {
      console.error('App init error:', error);
      // If DB init fails, show setup
      setSetupDone(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSetup();
  }, [checkSetup]);

  const handleSetupComplete = () => {
    setSetupDone(true);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <Ionicons name="storefront" size={48} color={COLORS.primary} />
        <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 16 }} />
      </View>
    );
  }

  if (!setupDone) {
    return (
      <SafeAreaProvider>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <SetupScreen onSetupComplete={handleSetupComplete} />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
      <MainNavigator />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  tabBar: {
    paddingTop: 4,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    ...SHADOWS.md,
  },
  tabBarLabel: {
    fontSize: FONT_SIZE.xs,
    fontWeight: FONT_WEIGHT.semibold,
  },
});
