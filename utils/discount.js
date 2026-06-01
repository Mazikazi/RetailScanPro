// Discount engine — floor enforcement, auto-capping, override support

/**
 * Apply a discount to a selling price with floor enforcement
 * @param {number} sellingPrice - Original selling price
 * @param {'percentage'|'flat'} discountType - Type of discount
 * @param {number} discountValue - Discount amount (percentage 0-100 or flat amount)
 * @param {number} minSellingPrice - Floor price (minimum allowed)
 * @returns {{ finalPrice, discountAmount, wasAutoCapped, maxAllowedDiscount, maxAllowedPercentage }}
 */
export function applyDiscount(sellingPrice, discountType, discountValue, minSellingPrice) {
    let discountAmount = 0;

    if (discountType === 'percentage') {
        discountAmount = (sellingPrice * discountValue) / 100;
    } else {
        discountAmount = discountValue;
    }

    // Ensure discount doesn't go negative
    discountAmount = Math.max(0, discountAmount);

    let finalPrice = sellingPrice - discountAmount;
    let wasAutoCapped = false;
    let maxAllowedDiscount = sellingPrice - minSellingPrice;
    let maxAllowedPercentage = ((maxAllowedDiscount / sellingPrice) * 100);

    // Enforce discount floor
    if (finalPrice < minSellingPrice) {
        finalPrice = minSellingPrice;
        discountAmount = sellingPrice - minSellingPrice;
        wasAutoCapped = true;
    }

    return {
        finalPrice: Math.round(finalPrice * 100) / 100,
        discountAmount: Math.round(discountAmount * 100) / 100,
        wasAutoCapped,
        maxAllowedDiscount: Math.round(maxAllowedDiscount * 100) / 100,
        maxAllowedPercentage: Math.round(maxAllowedPercentage * 100) / 100,
    };
}

/**
 * Calculate totals for the entire cart
 * @param {Array} cartItems - Array of cart items
 * @returns {{ subtotal, discountTotal, grandTotal }}
 */
export function calculateCartTotals(cartItems) {
    let subtotal = 0;
    let discountTotal = 0;

    for (const item of cartItems) {
        subtotal += item.unit_price * item.quantity;
        discountTotal += (item.discount_amount || 0) * item.quantity;
    }

    const grandTotal = subtotal - discountTotal;

    return {
        subtotal: Math.round(subtotal * 100) / 100,
        discountTotal: Math.round(discountTotal * 100) / 100,
        grandTotal: Math.round(Math.max(0, grandTotal) * 100) / 100,
    };
}
