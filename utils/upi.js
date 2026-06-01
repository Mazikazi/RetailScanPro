// UPI deep-link utility
// QR rendering is now handled directly by react-native-qrcode-svg in the UI

/**
 * Build UPI deep-link string
 * @param {object} params
 * @param {string} params.upiId - UPI VPA (e.g., store@upi)
 * @param {string} params.storeName - Payee name
 * @param {number} params.amount - Amount in INR
 * @param {string} [params.transactionRef] - Transaction reference
 * @returns {string} UPI deep-link URL
 */
export function buildUpiDeepLink({ upiId, storeName, amount, transactionRef }) {
    const params = new URLSearchParams({
        pa: upiId,
        pn: storeName,
        am: amount.toFixed(2),
        cu: 'INR',
    });

    if (transactionRef) {
        params.append('tn', transactionRef);
    }

    return `upi://pay?${params.toString()}`;
}
