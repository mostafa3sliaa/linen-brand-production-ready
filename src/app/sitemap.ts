import { MetadataRoute } from 'next';
import { getStoreConfig } from '@/lib/googleSheets';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrls: MetadataRoute.Sitemap = [
    {
      url: 'https://mitsh.vercel.app/ar',
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: 'https://mitsh.vercel.app/en',
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.8,
    },
  ];

  try {
    const config = await getStoreConfig();
    if (config?.products && Array.isArray(config.products)) {
      for (const product of config.products) {
        if (product?.id) {
          baseUrls.push({
            url: `https://mitsh.vercel.app/ar/p/${product.id}`,
            lastModified: new Date(),
            changeFrequency: 'daily',
            priority: 0.9,
          });
        }
      }
    }
  } catch (e) {
    console.error('Error building dynamic sitemap:', e);
  }

  return baseUrls;
}
