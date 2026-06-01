// Receipt generation utilities — HTML template, PDF export, WhatsApp share
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

/**
 * Generate an HTML receipt
 */
export function generateReceiptHtml({ storeName, transaction, items, paymentMethod, upiRef }) {
  const date = new Date(transaction.created_at);
  const formattedDate = date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const formattedTime = date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const itemRows = items
    .map(
      (item) => `
      <tr>
        <td style="padding: 6px 0; border-bottom: 1px solid #eee;">${item.product_name}</td>
        <td style="padding: 6px 0; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
        <td style="padding: 6px 0; border-bottom: 1px solid #eee; text-align: right;">₹${item.unit_price.toFixed(2)}</td>
        <td style="padding: 6px 0; border-bottom: 1px solid #eee; text-align: right;">₹${item.line_total.toFixed(2)}</td>
      </tr>`
    )
    .join('');

  const discountRow =
    transaction.discount_total > 0
      ? `<tr>
          <td colspan="3" style="padding: 4px 0; text-align: right; color: #059669;">Discount:</td>
          <td style="padding: 4px 0; text-align: right; color: #059669;">-₹${transaction.discount_total.toFixed(2)}</td>
        </tr>`
      : '';

  const upiRefRow =
    upiRef
      ? `<p style="margin: 4px 0; font-size: 12px; color: #666;">UTR/Ref: ${upiRef}</p>`
      : '';

  return `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
      body {
        font-family: 'Helvetica Neue', Arial, sans-serif;
        max-width: 380px;
        margin: 0 auto;
        padding: 20px;
        color: #1a1a2e;
        background: #fff;
      }
      .header {
        text-align: center;
        border-bottom: 2px solid #6366F1;
        padding-bottom: 12px;
        margin-bottom: 16px;
      }
      .store-name {
        font-size: 22px;
        font-weight: 700;
        color: #4F46E5;
        margin: 0;
      }
      .receipt-meta {
        font-size: 12px;
        color: #666;
        margin-top: 4px;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        margin: 12px 0;
      }
      th {
        padding: 8px 0;
        border-bottom: 2px solid #4F46E5;
        font-size: 12px;
        text-transform: uppercase;
        color: #4F46E5;
        letter-spacing: 0.5px;
      }
      .totals {
        border-top: 2px solid #333;
        padding-top: 8px;
        margin-top: 8px;
      }
      .grand-total {
        font-size: 20px;
        font-weight: 700;
        color: #4F46E5;
      }
      .payment-badge {
        display: inline-block;
        padding: 4px 12px;
        border-radius: 12px;
        font-size: 12px;
        font-weight: 600;
        margin-top: 8px;
      }
      .payment-upi {
        background: #E0F2F1;
        color: #00897B;
      }
      .payment-cash {
        background: #FFF8E1;
        color: #FF8F00;
      }
      .footer {
        text-align: center;
        margin-top: 20px;
        padding-top: 12px;
        border-top: 1px dashed #ddd;
        font-size: 12px;
        color: #999;
      }
    </style>
  </head>
  <body>
    <div class="header">
      <p class="store-name">${storeName}</p>
      <p class="receipt-meta">${formattedDate} • ${formattedTime}</p>
      <p class="receipt-meta">Receipt #${transaction.receipt_number || transaction.id.substring(0, 8).toUpperCase()}</p>
    </div>

    <table>
      <thead>
        <tr>
          <th style="text-align: left;">Item</th>
          <th style="text-align: center;">Qty</th>
          <th style="text-align: right;">Price</th>
          <th style="text-align: right;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${itemRows}
      </tbody>
    </table>

    <div class="totals">
      <table>
        <tr>
          <td colspan="3" style="padding: 4px 0; text-align: right;">Subtotal:</td>
          <td style="padding: 4px 0; text-align: right;">₹${transaction.subtotal.toFixed(2)}</td>
        </tr>
        ${discountRow}
        <tr>
          <td colspan="3" style="padding: 8px 0; text-align: right;" class="grand-total">Total:</td>
          <td style="padding: 8px 0; text-align: right;" class="grand-total">₹${transaction.grand_total.toFixed(2)}</td>
        </tr>
      </table>
    </div>

    <div style="text-align: center; margin-top: 12px;">
      <span class="payment-badge ${paymentMethod === 'UPI' ? 'payment-upi' : 'payment-cash'}">
        Paid via ${paymentMethod}
      </span>
      ${upiRefRow}
    </div>

    <div class="footer">
      <p>Thank you for your purchase!</p>
      <p>Powered by RetailScan Pro</p>
    </div>
  </body>
  </html>`;
}

/**
 * Export receipt as PDF and optionally share
 */
export async function exportReceiptPdf(htmlContent) {
  try {
    const { uri } = await Print.printToFileAsync({
      html: htmlContent,
      width: 380,
    });
    return uri;
  } catch (error) {
    console.error('PDF export error:', error);
    throw error;
  }
}

/**
 * Share receipt (WhatsApp, etc.)
 */
export async function shareReceipt(fileUri) {
  try {
    const isAvailable = await Sharing.isAvailableAsync();
    if (isAvailable) {
      await Sharing.shareAsync(fileUri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Share Receipt',
        UTI: 'com.adobe.pdf',
      });
    } else {
      throw new Error('Sharing is not available on this device');
    }
  } catch (error) {
    console.error('Share error:', error);
    throw error;
  }
}
