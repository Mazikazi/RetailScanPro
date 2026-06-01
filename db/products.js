// Products table CRUD operations
import { getDatabase } from './database';

// Generate a simple UUID v4
function generateId() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        const r = (Math.random() * 16) | 0;
        const v = c === 'x' ? r : (r & 0x3) | 0x8;
        return v.toString(16);
    });
}

export async function getAllProducts(searchQuery = '', sortByExpiry = false, filterLowStock = false, categoryFilter = '') {
    const db = await getDatabase();

    let orderClause;
    if (sortByExpiry) {
        // Products with expiry_date come first (sorted soonest first), then products without expiry
        orderClause = `ORDER BY
            CASE WHEN expiry_date IS NOT NULL THEN 0 ELSE 1 END ASC,
            expiry_date ASC,
            name ASC`;
    } else if (filterLowStock) {
        // Sort by quantity ascending (lowest stock first) when low stock filter is active
        orderClause = 'ORDER BY quantity ASC, name ASC';
    } else {
        orderClause = 'ORDER BY name ASC';
    }

    let whereClause = 'WHERE deleted_at IS NULL';
    const params = [];

    // Note: filterLowStock now shows ALL products sorted by quantity ascending
    // No WHERE clause filtering - just sorting

    if (searchQuery.trim()) {
        const query = `%${searchQuery.trim()}%`;
        whereClause += ' AND (name LIKE ? OR barcode LIKE ? OR custom_code LIKE ?)';
        params.push(query, query, query);
    }

    if (categoryFilter.trim()) {
        whereClause += ' AND category = ?';
        params.push(categoryFilter.trim());
    }

    return await db.getAllAsync(
        `SELECT * FROM products ${whereClause} ${orderClause}`,
        params
    );
}

export async function getProductByBarcode(barcode) {
    const db = await getDatabase();
    return await db.getFirstAsync(
        'SELECT * FROM products WHERE barcode = ? OR custom_code = ?',
        [barcode, barcode]
    );
}

export async function getProductById(id) {
    const db = await getDatabase();
    return await db.getFirstAsync('SELECT * FROM products WHERE id = ?', [id]);
}

export async function createProduct(product) {
    const db = await getDatabase();
    const id = generateId();
    const now = new Date().toISOString();
    const safeCategory = product.category ? product.category.trim() : 'Other';

    // Auto-save category
    if (safeCategory) {
        await db.runAsync(`INSERT OR IGNORE INTO categories (name, created_at) VALUES (?, ?)`, [safeCategory, now]);
    }

    await db.runAsync(
        `INSERT INTO products (id, barcode, custom_code, name, buying_price, selling_price, min_selling_price, quantity, unit, expiry_date, category, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            id,
            product.barcode || null,
            product.custom_code || null,
            product.name,
            parseFloat(product.buying_price) || 0,
            parseFloat(product.selling_price) || 0,
            parseFloat(product.min_selling_price) || 0,
            parseInt(product.quantity) || 0,
            product.unit || 'pcs',
            product.expiry_date || null,
            safeCategory,
            now,
            now,
        ]
    );

    return { id, ...product };
}

export async function updateProduct(id, updates) {
    const db = await getDatabase();
    const now = new Date().toISOString();

    const fields = [];
    const values = [];

    const allowedFields = [
        'name', 'barcode', 'custom_code', 'buying_price',
        'selling_price', 'min_selling_price', 'quantity', 'unit', 'expiry_date', 'category'
    ];

    for (const field of allowedFields) {
        if (updates[field] !== undefined) {
            fields.push(`${field} = ?`);
            if (['buying_price', 'selling_price', 'min_selling_price'].includes(field)) {
                values.push(parseFloat(updates[field]) || 0);
            } else if (field === 'quantity') {
                values.push(parseInt(updates[field]) || 0);
            } else if (field === 'expiry_date') {
                values.push(updates[field] || null);
            } else {
                values.push(updates[field] || null);
            }
        }
    }

    fields.push('updated_at = ?');
    values.push(now);
    values.push(id);

    // Auto-save category if it was updated
    if (updates.category) {
        const safeCat = updates.category.trim() || 'Other';
        await db.runAsync(`INSERT OR IGNORE INTO categories (name, created_at) VALUES (?, ?)`, [safeCat, now]);
    }

    await db.runAsync(
        `UPDATE products SET ${fields.join(', ')} WHERE id = ?`,
        values
    );
}

export async function addStock(id, quantityToAdd, newExpiryDate = null) {
    const db = await getDatabase();
    const now = new Date().toISOString();
    if (newExpiryDate) {
        await db.runAsync(
            'UPDATE products SET quantity = quantity + ?, expiry_date = ?, updated_at = ? WHERE id = ?',
            [parseInt(quantityToAdd), newExpiryDate, now, id]
        );
    } else {
        await db.runAsync(
            'UPDATE products SET quantity = quantity + ?, updated_at = ? WHERE id = ?',
            [parseInt(quantityToAdd), now, id]
        );
    }
}

export async function decrementStock(id, quantityToRemove) {
    const db = await getDatabase();
    const now = new Date().toISOString();
    await db.runAsync(
        'UPDATE products SET quantity = MAX(0, quantity - ?), updated_at = ? WHERE id = ?',
        [parseInt(quantityToRemove), now, id]
    );
}

export async function deleteProduct(id) {
    const db = await getDatabase();
    const now = new Date().toISOString();
    await db.runAsync('UPDATE products SET deleted_at = ? WHERE id = ?', [now, id]);
}

export async function getProductCount() {
    const db = await getDatabase();
    const result = await db.getFirstAsync('SELECT COUNT(*) as count FROM products');
    return result?.count || 0;
}

/**
 * Get products expiring within the given number of days
 * @param {number} alertDays - number of days threshold
 * @returns {Promise<Array>} products sorted by soonest expiry
 */
export async function getExpiringProducts(alertDays = 30) {
    const db = await getDatabase();
    // expiry_date is stored as YYYY-MM-DD string, which can be compared lexicographically
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + alertDays);
    const futureDateStr = futureDate.toISOString().split('T')[0];

    return await db.getAllAsync(
        `SELECT * FROM products
         WHERE expiry_date IS NOT NULL
           AND expiry_date <= ?
         ORDER BY expiry_date ASC`,
        [futureDateStr]
    );
}
