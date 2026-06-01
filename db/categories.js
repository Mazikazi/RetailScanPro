// Categories table CRUD operations
import { getDatabase } from './database';

export async function getAllCategories() {
    const db = await getDatabase();
    
    // Get all categories, and LEFT JOIN with products to get the count of ACTIVE products
    return await db.getAllAsync(`
        SELECT 
            c.name,
            COUNT(p.id) as productCount
        FROM categories c
        LEFT JOIN products p ON p.category = c.name AND p.deleted_at IS NULL
        GROUP BY c.name
        ORDER BY c.name ASC
    `);
}

export async function addCategory(name) {
    if (!name || !name.trim()) return null;
    const db = await getDatabase();
    const cleanName = name.trim();
    const now = new Date().toISOString();

    try {
        await db.runAsync(
            `INSERT OR IGNORE INTO categories (name, created_at) VALUES (?, ?)`,
            [cleanName, now]
        );
        return cleanName;
    } catch (err) {
        console.error('Error adding category:', err);
        return null;
    }
}

export async function deleteCategory(name) {
    if (name === 'Other') return; // Protect default category
    
    const db = await getDatabase();
    const now = new Date().toISOString();

    // 1. Reassign all products in this category to 'Other'
    await db.runAsync(
        `UPDATE products SET category = 'Other', updated_at = ? WHERE category = ?`,
        [now, name]
    );

    // 2. Delete the category itself
    await db.runAsync(
        `DELETE FROM categories WHERE name = ?`,
        [name]
    );
}
