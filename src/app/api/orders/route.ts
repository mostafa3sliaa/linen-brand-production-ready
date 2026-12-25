import { NextResponse } from 'next/server';
import { appendOrderToSheet, getOrdersFromSheet } from '@/lib/googleSheets';
import { sendTelegramNotification } from '@/lib/telegram';
import { sendWhatsAppNotification } from '@/lib/whatsapp';
import { saveToQueue } from '@/lib/queue';
import { orderSchema, normalizeEgyptianPhone } from '@/lib/validations';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// In-memory rate limiting (IP-based) with automatic cleanup to avoid memory leaks
const rateLimitMap = new Map<string, { count: number; timestamp: number }>();
const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS = 30;

function isRateLimited(ip: string): boolean {
  if (!ip || ip === 'unknown') return false;
  const now = Date.now();

  // Prune stale entries when map grows large
  if (rateLimitMap.size > 500) {
    for (const [key, val] of rateLimitMap.entries()) {
      if (now - val.timestamp > WINDOW_MS) {
        rateLimitMap.delete(key);
      }
    }
  }

  const record = rateLimitMap.get(ip);
  if (!record || now - record.timestamp > WINDOW_MS) {
    rateLimitMap.set(ip, { count: 1, timestamp: now });
    return false;
  }

  if (record.count >= MAX_REQUESTS) {
    return true;
  }

  record.count += 1;
  return false;
}

export function verifyErpAuth(req: Request) {
  const authHeader = req.headers.get('authorization') || req.headers.get('x-api-key');
  const erpKey = process.env.ERP_API_KEY;
  if (!erpKey) return true;
  return authHeader === erpKey || authHeader === `Bearer ${erpKey}`;
}

export async function POST(req: Request) {
  try {
    const rawForwarded = req.headers.get('x-forwarded-for') || '';
    const ip = rawForwarded.split(',')[0]?.trim() || 'unknown';
    if (isRateLimited(ip)) {
      return NextResponse.json(
        { error: "تم إرسال عدة طلبات في وقت قصير، يرجى الانتظار دقيقة والمحاولة مجدداً." },
        { status: 429 }
      );
    }

    const data = await req.json();

    // Clean and normalize incoming data before validation
    if (data.phone) {
      data.phone = normalizeEgyptianPhone(String(data.phone));
    }
    if (data.customerName) {
      data.customerName = String(data.customerName).trim();
    }
    if (data.address) {
      data.address = String(data.address).trim();
    }
    if (data.governorate) {
      data.governorate = String(data.governorate).trim();
    }
    if (Array.isArray(data.items)) {
      data.items = data.items.map((it: any) => ({
        productName: typeof it.productName === 'string' ? it.productName.trim() : (it.productName?.ar || it.productName?.en || 'منتج'),
        color: typeof it.color === 'string' ? it.color.trim() : (it.color?.ar || it.color?.en || 'افتراضي'),
        size: typeof it.size === 'string' ? it.size.trim() : 'Free Size',
        quantity: Number(it.quantity) || 1,
        price: Number(it.price) || 0,
      }));
    }

    // Server-Side Validation
    try {
      orderSchema.parse(data);
    } catch (err: any) {
      return NextResponse.json(
        { error: err.errors?.[0]?.message || "بيانات الطلب غير مكتملة، يرجى التأكد من ملء الحقول المطلوبة." },
        { status: 400 }
      );
    }

    const orderId = `ORD-${Date.now()}`;
    const now = new Date();
    const date = now.toLocaleDateString('en-GB', { timeZone: 'Africa/Cairo' });
    const time = now.toLocaleTimeString('en-GB', { timeZone: 'Africa/Cairo' });

    const itemsString = data.items
      .map((item: any) => {
        const pName = String(item.productName || 'منتج').replace('طقم كتان بريميوم', 'كتان');
        const pColor = item.color ? ` - لون ${item.color}` : '';
        const pSize = item.size ? ` - مقاس ${item.size}` : '';
        return `${pName}${pColor}${pSize} (الكمية: ${item.quantity || 1}, السعر: ${item.price} ج)`;
      })
      .join('\n');

    const productsTotal = data.items.reduce((sum: number, item: any) => sum + item.price * item.quantity, 0);
    const shippingFee =
      typeof data.shippingFee === 'number'
        ? data.shippingFee
        : typeof data.shipping === 'number'
          ? data.shipping
          : Number(data.shippingFee ?? data.shipping) || 50;
    const finalTotal = productsTotal + shippingFee;

    const rowData = [
      orderId,
      `${date} ${time}`,
      data.customerName,
      `'${data.phone}`,
      data.governorate,
      data.address,
      itemsString,
      productsTotal,
      shippingFee,
      finalTotal,
      data.notes || "",
      "New",
    ];

    const notificationPayload = { orderId, shippingFee, finalTotal, ...data };

    // Execute Sheets write, Telegram, WhatsApp, and optional Webhook IN PARALLEL for fastest possible checkout
    const tasks: Promise<any>[] = [
      appendOrderToSheet(rowData).then(async (sheetSuccess) => {
        if (!sheetSuccess) {
          await saveToQueue("google_sheets_append", rowData);
        }
        return sheetSuccess;
      }),
      sendTelegramNotification(notificationPayload).catch((e) => console.error("Telegram failed:", e)),
      sendWhatsAppNotification(notificationPayload).catch((e) => console.error("WhatsApp failed:", e)),
    ];

    if (process.env.WEBHOOK_URL) {
      tasks.push(
        fetch(process.env.WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(notificationPayload),
          signal: AbortSignal.timeout(4000),
        }).catch((e) => console.error("Webhook failed:", e))
      );
    }

    await Promise.allSettled(tasks);

    return NextResponse.json({ success: true, orderId }, { status: 201 });
  } catch (error) {
    console.error("Order API Error:", error);
    return NextResponse.json({ error: "حدث خطأ غير متوقع في الخادم، يرجى المحاولة مجدداً." }, { status: 500 });
  }
}

export async function GET(req: Request) {
  if (!verifyErpAuth(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const rows = await getOrdersFromSheet();
    if (!rows || rows.length === 0) {
      return NextResponse.json({ orders: [] });
    }

    const headers = rows[0];
    const orders = rows.slice(1).map((row: any) => {
      const order: Record<string, any> = {};
      headers.forEach((h: string, i: number) => {
        order[h] = row[i] || "";
      });
      return order;
    });

    return NextResponse.json({ orders });
  } catch (error) {
    console.error("Error fetching orders:", error);
    return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
  }
}
