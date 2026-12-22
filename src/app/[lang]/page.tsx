import Navbar from '@/components/Navbar/Navbar';
import StorefrontHome from '@/components/Storefront/StorefrontHome';
import { getStoreConfig } from '@/lib/googleSheets';
import productsData from '@/data/products.json';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function Home({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  let products = productsData.products;
  try {
    const config = await getStoreConfig();
    if (config?.products && config.products.length > 0) {
      products = config.products;
    }
  } catch (e) {
    console.error("Error loading products on homepage:", e);
  }

  return (
    <>
      <Navbar lang={lang} dict={{}} />
      <main>
        <StorefrontHome products={products} lang={lang} />
      </main>
    </>
  );
}
