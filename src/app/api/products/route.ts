import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getStoreConfig, saveStoreConfig } from '@/lib/googleSheets';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const config = await getStoreConfig();
    return NextResponse.json({ products: config.products });
  } catch (error) {
    console.error("Error fetching products:", error);
    return NextResponse.json({ products: [] });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { product } = body;

    if (!product || !product.id || !product.name) {
      return NextResponse.json({ error: "Missing required product fields" }, { status: 400 });
    }

    // Bypass cache before mutating so concurrent admin saves never overwrite each other
    const config = await getStoreConfig({ bypassCache: true });
    const existingProducts = config.products || [];

    const existingIndex = existingProducts.findIndex((p: any) => p.id === product.id);
    const updatedProducts = [...existingProducts];

    if (existingIndex >= 0) {
      updatedProducts[existingIndex] = { ...updatedProducts[existingIndex], ...product };
    } else {
      updatedProducts.push(product);
    }

    const success = await saveStoreConfig({ products: updatedProducts });
    if (!success) {
      return NextResponse.json({ error: "تعذر الحفظ في قاعدة البيانات، يرجى المحاولة مرة أخرى" }, { status: 500 });
    }

    revalidatePath('/', 'layout');
    return NextResponse.json({ success: true, products: updatedProducts });
  } catch (error) {
    console.error("Error saving product:", error);
    return NextResponse.json({ error: "Failed to save product" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: "Product id is required" }, { status: 400 });
    }

    const config = await getStoreConfig({ bypassCache: true });
    const existingProducts = config.products || [];

    if (existingProducts.length <= 1) {
      return NextResponse.json({ error: "لا يمكن حذف آخر منتج في المتجر" }, { status: 400 });
    }

    const updatedProducts = existingProducts.filter((p: any) => p.id !== id);
    const success = await saveStoreConfig({ products: updatedProducts });
    if (!success) {
      return NextResponse.json({ error: "تعذر الحفظ في قاعدة البيانات" }, { status: 500 });
    }

    revalidatePath('/', 'layout');
    return NextResponse.json({ success: true, products: updatedProducts });
  } catch (error) {
    console.error("Error deleting product:", error);
    return NextResponse.json({ error: "Failed to delete product" }, { status: 500 });
  }
}
