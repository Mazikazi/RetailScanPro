// Settings table operations + Manager PIN verification
import { getDatabase } from './database';
import * as Crypto from 'expo-crypto';

export async function getSettings() {
    const db = await getDatabase();
    return await db.getFirstAsync('SELECT * FROM settings WHERE id = 1');
}

export async function isSetupComplete() {
    const db = await getDatabase();
    const result = await db.getFirstAsync('SELECT setup_completed FROM settings WHERE id = 1');
    return result?.setup_completed === 1;
}

export async function saveSettings({ store_name, upi_id, manager_pin, expiry_alert_days, low_stock_alert_qty }) {
    const db = await getDatabase();
    let pinHash = null;

    if (manager_pin && manager_pin.length === 4) {
        pinHash = await Crypto.digestStringAsync(
            Crypto.CryptoDigestAlgorithm.SHA256,
            manager_pin
        );
    }

    const existing = await db.getFirstAsync('SELECT id FROM settings WHERE id = 1');
    const alertDays = parseInt(expiry_alert_days) || 30;
    const lowStockQty = parseInt(low_stock_alert_qty) ?? 10;

    if (existing) {
        if (manager_pin && manager_pin.length === 4) {
            await db.runAsync(
                'UPDATE settings SET store_name = ?, upi_id = ?, manager_pin_hash = ?, expiry_alert_days = ?, low_stock_alert_qty = ?, setup_completed = 1 WHERE id = 1',
                [store_name, upi_id || null, pinHash, alertDays, lowStockQty]
            );
        } else if (manager_pin === '') {
            await db.runAsync(
                'UPDATE settings SET store_name = ?, upi_id = ?, manager_pin_hash = NULL, expiry_alert_days = ?, low_stock_alert_qty = ?, setup_completed = 1 WHERE id = 1',
                [store_name, upi_id || null, alertDays, lowStockQty]
            );
        } else {
            await db.runAsync(
                'UPDATE settings SET store_name = ?, upi_id = ?, expiry_alert_days = ?, low_stock_alert_qty = ?, setup_completed = 1 WHERE id = 1',
                [store_name, upi_id || null, alertDays, lowStockQty]
            );
        }
    } else {
        await db.runAsync(
            'INSERT INTO settings (id, store_name, upi_id, manager_pin_hash, expiry_alert_days, low_stock_alert_qty, setup_completed) VALUES (1, ?, ?, ?, ?, ?, 1)',
            [store_name, upi_id || null, pinHash, alertDays, lowStockQty]
        );
    }
}

export async function verifyManagerPin(pin) {
    const db = await getDatabase();
    const settings = await db.getFirstAsync('SELECT manager_pin_hash FROM settings WHERE id = 1');

    if (!settings?.manager_pin_hash) {
        return { valid: false, noPinSet: true };
    }

    const inputHash = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        pin
    );

    return { valid: inputHash === settings.manager_pin_hash, noPinSet: false };
}

export async function hasManagerPin() {
    const db = await getDatabase();
    const settings = await db.getFirstAsync('SELECT manager_pin_hash FROM settings WHERE id = 1');
    return !!settings?.manager_pin_hash;
}
