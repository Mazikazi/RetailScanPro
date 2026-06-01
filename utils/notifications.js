// Expiry notification scheduling utilities
import * as Notifications from 'expo-notifications';
import { getExpiringProducts } from '../db/products';
import { getSettings } from '../db/settings';
import { Platform } from 'react-native';

// Configure notification behavior
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
    }),
});

/**
 * Request notification permissions
 * @returns {boolean} whether permission was granted
 */
export async function requestNotificationPermissions() {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
    }

    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('expiry-alerts', {
            name: 'Expiry Alerts',
            importance: Notifications.AndroidImportance.HIGH,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF6B6B',
        });
    }

    return finalStatus === 'granted';
}

/**
 * Schedule daily expiry notifications based on current inventory.
 * Cancels all existing scheduled notifications and reschedules fresh.
 */
export async function scheduleExpiryNotifications() {
    try {
        const hasPermission = await requestNotificationPermissions();
        if (!hasPermission) return;

        // Cancel all existing scheduled notifications
        await Notifications.cancelAllScheduledNotificationsAsync();

        const settings = await getSettings();
        const alertDays = settings?.expiry_alert_days || 30;
        const expiringProducts = await getExpiringProducts(alertDays);

        if (expiringProducts.length === 0) return;

        // Separate expired vs near-expiry
        const today = new Date().toISOString().split('T')[0];
        const expired = expiringProducts.filter(p => p.expiry_date <= today);
        const nearExpiry = expiringProducts.filter(p => p.expiry_date > today);

        // Build notification body
        let body = '';
        if (expired.length > 0) {
            const names = expired.slice(0, 3).map(p => p.name).join(', ');
            body += `⛔ ${expired.length} expired: ${names}`;
            if (expired.length > 3) body += ` +${expired.length - 3} more`;
        }
        if (nearExpiry.length > 0) {
            if (body) body += '\n';
            const names = nearExpiry.slice(0, 3).map(p => p.name).join(', ');
            body += `⚠️ ${nearExpiry.length} expiring soon: ${names}`;
            if (nearExpiry.length > 3) body += ` +${nearExpiry.length - 3} more`;
        }

        const title = `📦 ${expiringProducts.length} product${expiringProducts.length > 1 ? 's' : ''} need attention`;

        // Schedule a daily notification at 9 AM
        await Notifications.scheduleNotificationAsync({
            content: {
                title,
                body,
                sound: true,
                priority: Notifications.AndroidNotificationPriority.HIGH,
            },
            trigger: {
                type: Notifications.SchedulableTriggerInputTypes.DAILY,
                hour: 9,
                minute: 0,
                channelId: Platform.OS === 'android' ? 'expiry-alerts' : undefined,
            },
        });
    } catch (error) {
        console.error('Failed to schedule expiry notifications:', error);
    }
}

/**
 * Get expiry info for in-app alert display
 * @returns {{ expired: Array, nearExpiry: Array, alertDays: number }}
 */
export async function getExpiryAlertData() {
    try {
        const settings = await getSettings();
        const alertDays = settings?.expiry_alert_days || 30;
        const expiringProducts = await getExpiringProducts(alertDays);

        const today = new Date().toISOString().split('T')[0];
        const expired = expiringProducts.filter(p => p.expiry_date <= today);
        const nearExpiry = expiringProducts.filter(p => p.expiry_date > today);

        return { expired, nearExpiry, alertDays };
    } catch (error) {
        console.error('Failed to get expiry alert data:', error);
        return { expired: [], nearExpiry: [], alertDays: 30 };
    }
}
