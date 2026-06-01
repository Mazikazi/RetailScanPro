// Transactions CRUD operations
import { getDatabase } from './database';
import { decrementStock } from './products';

function generateId() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        const r = (Math.random() * 16) | 0;
        const v = c === 'x' ? r : (r & 0x3) | 0x8;
        return v.toString(16);
    });
}

export async function createTransaction(transaction, cartItems) {
    const db = await getDatabase();
    const txnId = generateId();
    const now = new Date().toISOString();

    // Use a transaction for atomicity
    let receiptNumber;
    await db.withTransactionAsync(async () => {
        // Get the next receipt number
        const maxResult = await db.getFirstAsync(
            'SELECT COALESCE(MAX(receipt_number), 0) as max_num FROM transactions'
        );
        receiptNumber = (maxResult?.max_num || 0) + 1;

        // 1. Insert transaction record
        await db.runAsync(
            `INSERT INTO transactions (id, receipt_number, payment_method, subtotal, discount_total, grand_total, upi_ref, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                txnId,
                receiptNumber,
                transaction.payment_method,
                transaction.subtotal,
                transaction.discount_total,
                transaction.grand_total,
                transaction.upi_ref || null,
                now,
            ]
        );

        // 2. Insert line items and decrement stock
        for (const item of cartItems) {
            const itemId = generateId();
            await db.runAsync(
                `INSERT INTO transaction_items (id, transaction_id, product_id, product_name, quantity, unit_price, discount_amount, final_price, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    itemId,
                    txnId,
                    item.product_id,
                    item.product_name,
                    item.quantity,
                    item.unit_price,
                    item.discount_amount || 0,
                    item.final_price,
                    item.line_total,
                ]
            );

            // 3. Decrement stock for each item
            await db.runAsync(
                'UPDATE products SET quantity = MAX(0, quantity - ?) WHERE id = ?',
                [item.quantity, item.product_id]
            );
        }
    });

    return { txnId, receiptNumber };
}

export async function getTransactions(limit = 50, offset = 0) {
    const db = await getDatabase();
    return await db.getAllAsync(
        'SELECT * FROM transactions ORDER BY created_at DESC LIMIT ? OFFSET ?',
        [limit, offset]
    );
}

export async function getTransactionById(id) {
    const db = await getDatabase();
    const txn = await db.getFirstAsync('SELECT * FROM transactions WHERE id = ?', [id]);
    if (!txn) return null;

    const items = await db.getAllAsync(
        'SELECT * FROM transaction_items WHERE transaction_id = ?',
        [id]
    );

    return { ...txn, items };
}

export async function getTransactionCount() {
    const db = await getDatabase();
    const result = await db.getFirstAsync('SELECT COUNT(*) as count FROM transactions');
    return result?.count || 0;
}

export async function getTodayRevenue() {
    const db = await getDatabase();
    const today = new Date().toISOString().split('T')[0];
    const result = await db.getFirstAsync(
        `SELECT COALESCE(SUM(grand_total), 0) as revenue, COUNT(*) as count
     FROM transactions WHERE date(created_at) = date(?)`,
        [today]
    );
    return result || { revenue: 0, count: 0 };
}

// ── Analytics queries ──

export async function getOverallAnalytics() {
    const db = await getDatabase();
    const result = await db.getFirstAsync(`
        SELECT
            COALESCE(SUM(t.grand_total), 0) as totalRevenue,
            COALESCE(SUM(t.discount_total), 0) as totalDiscount,
            COUNT(*) as totalOrders
        FROM transactions t
    `);

    // Calculate total cost by joining transaction_items with products
    const costResult = await db.getFirstAsync(`
        SELECT COALESCE(SUM(ti.quantity * COALESCE(p.buying_price, 0)), 0) as totalCost
        FROM transaction_items ti
        LEFT JOIN products p ON ti.product_id = p.id
    `);

    const totalRevenue = result?.totalRevenue || 0;
    const totalCost = costResult?.totalCost || 0;
    const totalProfit = totalRevenue - totalCost;

    return {
        totalRevenue,
        totalCost,
        totalProfit,
        totalOrders: result?.totalOrders || 0,
        totalDiscount: result?.totalDiscount || 0,
    };
}

export async function getDailyAnalytics(days = 7) {
    const db = await getDatabase();

    // Revenue & orders per day
    const rows = await db.getAllAsync(`
        SELECT
            date(t.created_at) as day,
            COALESCE(SUM(t.grand_total), 0) as revenue,
            COALESCE(SUM(t.discount_total), 0) as discount,
            COUNT(*) as orders
        FROM transactions t
        WHERE t.created_at >= datetime('now', '-' || ? || ' days', 'localtime')
        GROUP BY date(t.created_at)
        ORDER BY day DESC
    `, [days]);

    // Cost per day
    const costRows = await db.getAllAsync(`
        SELECT
            date(t.created_at) as day,
            COALESCE(SUM(ti.quantity * COALESCE(p.buying_price, 0)), 0) as cost
        FROM transaction_items ti
        JOIN transactions t ON ti.transaction_id = t.id
        LEFT JOIN products p ON ti.product_id = p.id
        WHERE t.created_at >= datetime('now', '-' || ? || ' days', 'localtime')
        GROUP BY date(t.created_at)
    `, [days]);

    const costMap = {};
    for (const row of costRows) {
        costMap[row.day] = row.cost;
    }

    return rows.map(row => ({
        day: row.day,
        revenue: row.revenue,
        cost: costMap[row.day] || 0,
        profit: row.revenue - (costMap[row.day] || 0),
        orders: row.orders,
    }));
}

export async function getMonthlyAnalytics(months = 6) {
    const db = await getDatabase();

    const rows = await db.getAllAsync(`
        SELECT
            strftime('%Y-%m', t.created_at) as month,
            COALESCE(SUM(t.grand_total), 0) as revenue,
            COALESCE(SUM(t.discount_total), 0) as discount,
            COUNT(*) as orders
        FROM transactions t
        WHERE t.created_at >= datetime('now', '-' || ? || ' months', 'localtime')
        GROUP BY strftime('%Y-%m', t.created_at)
        ORDER BY month DESC
    `, [months]);

    const costRows = await db.getAllAsync(`
        SELECT
            strftime('%Y-%m', t.created_at) as month,
            COALESCE(SUM(ti.quantity * COALESCE(p.buying_price, 0)), 0) as cost
        FROM transaction_items ti
        JOIN transactions t ON ti.transaction_id = t.id
        LEFT JOIN products p ON ti.product_id = p.id
        WHERE t.created_at >= datetime('now', '-' || ? || ' months', 'localtime')
        GROUP BY strftime('%Y-%m', t.created_at)
    `, [months]);

    const costMap = {};
    for (const row of costRows) {
        costMap[row.month] = row.cost;
    }

    return rows.map(row => ({
        month: row.month,
        revenue: row.revenue,
        cost: costMap[row.month] || 0,
        profit: row.revenue - (costMap[row.month] || 0),
        orders: row.orders,
    }));
}

export async function getProductSalesInsights(timeframe = 'week') {
    const db = await getDatabase();
    
    let days = 7;
    if (timeframe === 'day') days = 1;
    if (timeframe === 'month') days = 30;
    if (timeframe === '3months') days = 90;

    const rows = await db.getAllAsync(`
        SELECT 
            ti.product_id,
            ti.product_name,
            SUM(ti.quantity) as sold_qty,
            COALESCE(p.quantity, 0) as current_stock,
            COALESCE(p.category, 'Uncategorized') as category
        FROM transaction_items ti
        JOIN transactions t ON ti.transaction_id = t.id
        LEFT JOIN products p ON ti.product_id = p.id
        WHERE t.created_at >= datetime('now', '-' || ? || ' days', 'localtime')
        GROUP BY ti.product_id, ti.product_name, p.quantity, p.category
        ORDER BY sold_qty DESC
    `, [days]);
    
    return rows;
}

