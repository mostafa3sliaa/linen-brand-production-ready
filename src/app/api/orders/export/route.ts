import { NextResponse } from 'next/server';
import { getOrdersFromSheet } from '@/lib/googleSheets';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function formatEgyptianPhone(raw: any): string {
  const s = String(raw || '').trim().replace(/^'/, '');
  if (!s) return '';
  if (/^1[0125][0-9]{8}$/.test(s)) return `0${s}`;
  return s;
}

export async function GET(req: Request) {
  try {
    const rows = await getOrdersFromSheet(true);
    const headers = rows[0] || [
      "رقم الطلب", "التاريخ والوقت", "اسم العميل", "رقم الهاتف", "المحافظة",
      "العنوان التفصيلي", "المنتجات", "إجمالي المنتجات", "مصاريف الشحن",
      "الإجمالي الكلي", "ملاحظات", "الحالة"
    ];

    let orders = rows.slice(1).map((row: any) => {
      const order: Record<string, any> = {};
      headers.forEach((h: string, i: number) => {
        let val = row[i] || "";
        if (h === 'رقم الهاتف' || h.toLowerCase().includes('phone')) {
          val = formatEgyptianPhone(val);
        }
        order[h] = val;
      });
      return order;
    });

    const { searchParams } = new URL(req.url);
    const filterDate = searchParams.get('date');
    const filterStatus = searchParams.get('status');
    const filterProduct = searchParams.get('product');
    const search = (searchParams.get('search') || '').trim().toLowerCase();

    if (filterDate && filterDate !== 'All') {
      orders = orders.filter((o: any) => {
        const dateTime = String(o['التاريخ والوقت'] || '');
        return dateTime.startsWith(filterDate);
      });
    }

    if (filterStatus && filterStatus !== 'All') {
      orders = orders.filter((o: any) => String(o['الحالة'] || 'New') === filterStatus);
    }

    if (filterProduct && filterProduct !== 'All') {
      const target = filterProduct.toLowerCase();
      orders = orders.filter((o: any) => {
        const itemsText = String(o['المنتجات'] || '').toLowerCase();
        if (target.includes('كتان') && itemsText.includes('كتان')) return true;
        return itemsText.includes(target);
      });
    }

    if (search) {
      orders = orders.filter((o: any) => {
        const name = String(o['اسم العميل'] || '').toLowerCase();
        const phone = String(o['رقم الهاتف'] || '').toLowerCase();
        const gov = String(o['المحافظة'] || '').toLowerCase();
        const items = String(o['المنتجات'] || '').toLowerCase();
        return name.includes(search) || phone.includes(search) || gov.includes(search) || items.includes(search);
      });
    }

    // UTF-8 BOM for Arabic Excel compatibility
    const BOM = '\uFEFF';
    let csvContent = BOM + headers.join(',') + '\n';

    orders.forEach((order: any) => {
      const row = headers.map((header: string) => {
        let cell = String(order[header] || '');
        // Keep leading zero visible in Excel for phone numbers
        if ((header === 'رقم الهاتف' || header.toLowerCase().includes('phone')) && /^0\d{9,}$/.test(cell)) {
          return `="${cell}"`;
        }
        cell = cell.replace(/"/g, '""');
        if (cell.includes(',') || cell.includes('\n') || cell.includes('"')) {
          return `"${cell}"`;
        }
        return cell;
      });
      csvContent += row.join(',') + '\n';
    });

    const filenameParts = ['orders'];
    if (filterProduct && filterProduct !== 'All') filenameParts.push('filtered');
    if (filterDate && filterDate !== 'All') filenameParts.push(filterDate.replace(/\//g, '-'));
    const filename = `${filenameParts.join('_')}.csv`;

    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("Export Error:", error);
    return NextResponse.json({ error: "Failed to export orders" }, { status: 500 });
  }
}
