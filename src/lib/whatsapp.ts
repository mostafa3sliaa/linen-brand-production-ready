export async function sendWhatsAppNotification(order: any) {
  const url = process.env.WHATSAPP_API_URL;
  const token = process.env.WHATSAPP_API_TOKEN;
  const to = process.env.WHATSAPP_TARGET_PHONE;

  if (!url || !token || !to) {
    return;
  }

  const itemsText = Array.isArray(order.items)
    ? order.items
        .map(
          (item: any) =>
            `- ${item.productName || 'منتج'} (${item.color || '-'} / ${item.size || '-'}) × ${item.quantity || 1} = ${(Number(item.price) || 0) * (Number(item.quantity) || 1)} ج`
        )
        .join('\n')
    : `- ${order.productName || 'منتج'} (${order.color || '-'} / ${order.size || '-'}) × ${order.quantity || 1}`;

  const message = `
*طلب جديد! 📦*
-------------------
*رقم الطلب:* ${order.orderId || '-'}
*الاسم:* ${order.customerName}
*الهاتف:* ${order.phone}
*المحافظة:* ${order.governorate || '-'}
*العنوان:* ${order.address}

*المنتجات:*
${itemsText}
*الشحن:* ${order.shippingFee ?? order.shipping ?? 50} ج
*الإجمالي:* ${order.finalTotal ?? '-'} ج
*ملاحظات:* ${order.notes || '-'}
`;

  try {
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token,
        to,
        body: message,
        priority: 1,
      }),
      signal: AbortSignal.timeout(5000),
    });
  } catch (error) {
    console.error("Error sending WhatsApp message:", error);
  }
}
