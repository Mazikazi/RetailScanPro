// Override log operations
import { getDatabase } from './database';

function generateId() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        const r = (Math.random() * 16) | 0;
        const v = c === 'x' ? r : (r & 0x3) | 0x8;
        return v.toString(16);
    });
}

export async function logOverride({ product_id, transaction_id, original_min_price, final_price, approved }) {
    const db = await getDatabase();
    const id = generateId();
    const now = new Date().toISOString();

    await db.runAsync(
        `INSERT INTO override_log (id, transaction_id, product_id, original_min_price, final_price, approved, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [id, transaction_id || null, product_id, original_min_price, final_price, approved ? 1 : 0, now]
    );

    return id;
}

export async function getOverrideLogs(limit = 50) {
    const db = await getDatabase();
    return await db.getAllAsync(
        `SELECT o.*, p.name as product_name
     FROM override_log o
     LEFT JOIN products p ON o.product_id = p.id
     ORDER BY o.created_at DESC LIMIT ?`,
        [limit]
    );
}
