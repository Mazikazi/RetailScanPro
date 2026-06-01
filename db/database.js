// Database initialization and table creation
import * as SQLite from 'expo-sqlite';

let dbPromise = null;

export async function getDatabase() {
  if (dbPromise) return dbPromise;

  dbPromise = (async () => {
    try {
      const database = await SQLite.openDatabaseAsync('retailscan.db');
      await initializeTables(database);
      await runMigrations(database);
      return database;
    } catch (error) {
      dbPromise = null; // Reset promise so we can retry on next call
      throw error;
    }
  })();

  return dbPromise;
}

async function initializeTables(database) {
  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY DEFAULT 1,
      store_name TEXT NOT NULL,
      upi_id TEXT,
      manager_pin_hash TEXT,
      expiry_alert_days INTEGER DEFAULT 30,
      low_stock_alert_qty INTEGER DEFAULT 10,
      setup_completed INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS categories (
      name TEXT PRIMARY KEY,
      created_at DATETIME NOT NULL DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      barcode TEXT UNIQUE,
      custom_code TEXT UNIQUE,
      name TEXT NOT NULL,
      buying_price REAL DEFAULT 0 CHECK(buying_price >= 0),
      selling_price REAL DEFAULT 0,
      min_selling_price REAL DEFAULT 0,
      quantity INTEGER DEFAULT 0 CHECK(quantity >= 0),
      unit TEXT DEFAULT 'pcs',
      expiry_date TEXT,
      category TEXT DEFAULT 'Other',
      deleted_at DATETIME,
      created_at DATETIME NOT NULL DEFAULT (datetime('now','localtime')),
      updated_at DATETIME NOT NULL DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      receipt_number INTEGER,
      payment_method TEXT NOT NULL CHECK(payment_method IN ('CASH', 'UPI')),
      subtotal REAL DEFAULT 0 CHECK(subtotal >= 0),
      discount_total REAL DEFAULT 0 CHECK(discount_total >= 0),
      grand_total REAL DEFAULT 0 CHECK(grand_total >= 0),
      upi_ref TEXT,
      created_at DATETIME NOT NULL DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS transaction_items (
      id TEXT PRIMARY KEY,
      transaction_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      quantity INTEGER NOT NULL CHECK(quantity > 0),
      unit_price REAL NOT NULL,
      discount_amount REAL DEFAULT 0,
      final_price REAL NOT NULL,
      line_total REAL NOT NULL,
      FOREIGN KEY (transaction_id) REFERENCES transactions(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS override_log (
      id TEXT PRIMARY KEY,
      transaction_id TEXT,
      product_id TEXT,
      original_min_price REAL,
      final_price REAL,
      approved INTEGER DEFAULT 0 CHECK(approved IN (0, 1)),
      created_at DATETIME NOT NULL DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode);
    CREATE INDEX IF NOT EXISTS idx_products_custom_code ON products(custom_code);
    CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);
    CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(created_at);
    CREATE INDEX IF NOT EXISTS idx_transaction_items_txn ON transaction_items(transaction_id);
  `);
}

// Migrations for existing databases that were created before new columns were added
async function runMigrations(database) {
  // Check if expiry_date column exists on products
  const productCols = await database.getAllAsync("PRAGMA table_info(products)");
  const hasExpiryDate = productCols.some(col => col.name === 'expiry_date');
  if (!hasExpiryDate) {
    await database.execAsync('ALTER TABLE products ADD COLUMN expiry_date TEXT');
  }

  // Check if expiry_alert_days column exists on settings
  const settingsCols = await database.getAllAsync("PRAGMA table_info(settings)");
  const hasAlertDays = settingsCols.some(col => col.name === 'expiry_alert_days');
  if (!hasAlertDays) {
    await database.execAsync('ALTER TABLE settings ADD COLUMN expiry_alert_days INTEGER DEFAULT 30');
  }

  // Check if low_stock_alert_qty column exists on settings
  const settingsCols2 = await database.getAllAsync("PRAGMA table_info(settings)");
  const hasLowStock = settingsCols2.some(col => col.name === 'low_stock_alert_qty');
  if (!hasLowStock) {
    await database.execAsync('ALTER TABLE settings ADD COLUMN low_stock_alert_qty INTEGER DEFAULT 10');
  }

  // Check if receipt_number column exists on transactions
  const txnCols = await database.getAllAsync("PRAGMA table_info(transactions)");
  const hasReceiptNumber = txnCols.some(col => col.name === 'receipt_number');
  if (!hasReceiptNumber) {
    await database.execAsync('ALTER TABLE transactions ADD COLUMN receipt_number INTEGER');
    // Backfill existing transactions with sequential numbers
    await database.execAsync(`
      UPDATE transactions SET receipt_number = (
        SELECT COUNT(*) FROM transactions t2 WHERE t2.created_at <= transactions.created_at
      ) WHERE receipt_number IS NULL
    `);
  }

  // Check if deleted_at column exists on products
  const productCols2 = await database.getAllAsync("PRAGMA table_info(products)");
  const hasDeletedAt = productCols2.some(col => col.name === 'deleted_at');
  if (!hasDeletedAt) {
    await database.execAsync('ALTER TABLE products ADD COLUMN deleted_at DATETIME');
  }

  // Check if category column exists on products
  const productColsCat = await database.getAllAsync("PRAGMA table_info(products)");
  const hasCategory = productColsCat.some(col => col.name === 'category');
  if (!hasCategory) {
    await database.execAsync("ALTER TABLE products ADD COLUMN category TEXT DEFAULT 'Other'");
  }

  // Create categories table if missing (for legacy user upgrades)
  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS categories (
      name TEXT PRIMARY KEY,
      created_at DATETIME NOT NULL DEFAULT (datetime('now','localtime'))
    );
  `);

  // Rename 'Uncategorized' to 'Other' if it exists from previous version
  await database.execAsync(`
    UPDATE products SET category = 'Other' WHERE category = 'Uncategorized';
    UPDATE categories SET name = 'Other' WHERE name = 'Uncategorized';
  `);

  // Ensure 'Other' always exists
  await database.execAsync(`
    INSERT OR IGNORE INTO categories (name) VALUES ('Other');
  `);

  // Insert requested default categories
  const defaultCategories = [
    'Staple Foods',
    'Beverages',
    'Edible Oils & Ghee',
    'Personal Care Products',
    'Household Items',
    'Snacks and Namkeen'
  ];
  for (const cat of defaultCategories) {
    await database.execAsync(`INSERT OR IGNORE INTO categories (name) VALUES ('${cat}');`);
  }

  // Backfill existing unique categories from products into the new categories table
  await database.execAsync(`
    INSERT OR IGNORE INTO categories (name)
    SELECT DISTINCT category FROM products WHERE category IS NOT NULL;
  `);
}

export async function resetDatabase() {
  const database = await getDatabase();
  await database.execAsync(`
    DROP TABLE IF EXISTS transaction_items;
    DROP TABLE IF EXISTS transactions;
    DROP TABLE IF EXISTS override_log;
    DROP TABLE IF EXISTS products;
    DROP TABLE IF EXISTS settings;
    DROP TABLE IF EXISTS categories;
  `);
  await initializeTables(database);
}
