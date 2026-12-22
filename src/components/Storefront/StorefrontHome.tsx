"use client";
import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import styles from './StorefrontHome.module.css';

type Product = {
  id: string;
  name: { ar: string; en: string };
  price: number;
  shipping?: number;
  images?: string[];
  colors?: Array<{
    id: string;
    label?: { ar?: string; en?: string };
    hex?: string;
    images?: string[];
    femaleImages?: string[];
  }>;
  sizes?: string[];
  features?: { ar?: string[]; en?: string[] };
};

function getProductImages(product: Product): string[] {
  const imgs: string[] = [];
  const pushUnique = (url?: string) => {
    if (url && typeof url === 'string' && !imgs.includes(url)) {
      imgs.push(url);
    }
  };

  if (Array.isArray(product.colors)) {
    for (const c of product.colors) {
      if (Array.isArray(c.images)) {
        c.images.forEach(pushUnique);
      }
    }
    for (const c of product.colors) {
      if (Array.isArray(c.femaleImages)) {
        c.femaleImages.forEach(pushUnique);
      }
    }
  }

  if (Array.isArray(product.images)) {
    product.images.forEach(pushUnique);
  }

  if (imgs.length === 0) {
    imgs.push('/images/black-suit.jpg');
  }
  return imgs;
}

function StoreProductCard({
  product,
  lang,
  isAr,
  cardIndex,
}: {
  product: Product;
  lang: string;
  isAr: boolean;
  cardIndex: number;
}) {
  const images = useMemo(() => getProductImages(product), [product]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Slow, calm automatic slideshow; pauses immediately while user hovers or holds touch
  useEffect(() => {
    if (images.length <= 1 || isPaused) return;

    const intervalMs = 3500 + (cardIndex % 3) * 450;
    const timer = setInterval(() => {
      setCurrentIdx((prev) => (prev + 1) % images.length);
    }, intervalMs);

    return () => clearInterval(timer);
  }, [images.length, isPaused, cardIndex]);

  const title = isAr
    ? product.name?.ar || product.name?.en || 'منتج'
    : product.name?.en || product.name?.ar || 'Product';

  const productHref = `/${lang}/p/${product.id}`;

  return (
    <article
      className={styles.card}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setIsPaused(false)}
      onPointerDown={() => setIsPaused(true)}
      onPointerUp={() => setIsPaused(false)}
      onPointerCancel={() => setIsPaused(false)}
    >
      <Link href={productHref} className={styles.imageLink} aria-label={title}>
        <div className={styles.imageBox}>
          {images.map((src, idx) => (
            <img
              key={`${product.id}-img-${idx}`}
              src={src}
              alt={`${title} - ${idx + 1}`}
              loading={cardIndex < 3 && idx === 0 ? 'eager' : 'lazy'}
              className={`${styles.slideImage} ${idx === currentIdx ? styles.slideImageActive : ''}`}
            />
          ))}

          {images.length > 1 && (
            <div className={styles.slideCounter} aria-hidden="true">
              {currentIdx + 1} / {images.length}
            </div>
          )}

          {images.length > 1 && isPaused && (
            <div className={styles.pausedBadge} aria-hidden="true">
              ⏸
            </div>
          )}
        </div>
      </Link>

      {/* Slide Dots for manual preview */}
      {images.length > 1 && (
        <div className={styles.dotsBar}>
          {images.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setCurrentIdx(idx);
              }}
              className={`${styles.dot} ${idx === currentIdx ? styles.dotActive : ''}`}
              aria-label={isAr ? `صورة ${idx + 1}` : `Photo ${idx + 1}`}
            />
          ))}
        </div>
      )}

      <Link href={productHref} className={styles.cardBody}>
        <h2 className={styles.cardTitle}>{title}</h2>

        <div className={styles.priceRow}>
          <span className={styles.price}>
            {product.price} <small>{isAr ? 'جنيه' : 'EGP'}</small>
          </span>

          {product.colors && product.colors.length > 0 && (
            <div className={styles.swatches} title={isAr ? 'الألوان المتوفرة' : 'Available Colors'}>
              {product.colors.slice(0, 6).map((c, idx) => (
                <span
                  key={c.id || idx}
                  className={styles.swatch}
                  style={{ backgroundColor: c.hex || '#111' }}
                  title={isAr ? c.label?.ar : c.label?.en}
                />
              ))}
              {product.colors.length > 6 && (
                <span className={styles.moreColors}>+{product.colors.length - 6}</span>
              )}
            </div>
          )}
        </div>

        <div className={styles.ctaRow}>
          <span className={styles.ctaBtn}>
            {isAr ? 'عرض التفاصيل والطلب' : 'View & Order'}
            <span className={styles.ctaArrow}>{isAr ? '←' : '→'}</span>
          </span>
        </div>
      </Link>
    </article>
  );
}

export default function StorefrontHome({
  products,
  lang,
}: {
  products: Product[];
  lang: string;
}) {
  const isAr = lang === 'ar';
  const [searchTerm, setSearchTerm] = useState('');

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => {
      const ar = (p.name?.ar || '').toLowerCase();
      const en = (p.name?.en || '').toLowerCase();
      return ar.includes(q) || en.includes(q);
    });
  }, [products, searchTerm]);

  return (
    <div className={styles.page} dir={isAr ? 'rtl' : 'ltr'}>
      {/* Clean Luxury Header Banner */}
      <section className={styles.heroBanner}>
        <div className={styles.heroInner}>
          <span className={styles.heroEyebrow}>
            {isAr ? 'متجر ميتش الرسمي' : 'MITSH OFFICIAL STORE'}
          </span>
          <h1 className={styles.heroTitle}>
            {isAr ? 'تشكيلة منتجات MITSH' : 'MITSH Collection'}
          </h1>
          <p className={styles.heroSubtitle}>
            {isAr
              ? 'اختر الموديل الذي يناسبك واضغط عليه لمشاهدة الصور والمقاسات وإتمام الطلب بسهولة'
              : 'Explore our curated collection — tap any product to view details and order'}
          </p>

          {products.length > 4 && (
            <div className={styles.searchWrap}>
              <input
                type="search"
                className={styles.searchInput}
                placeholder={isAr ? 'ابحث عن منتج...' : 'Search products...'}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          )}
        </div>
      </section>

      {/* Products Grid */}
      <section className={styles.catalogSection}>
        <div className={styles.catalogHeader}>
          <span className={styles.productCount}>
            {isAr
              ? `عدد المنتجات المتوفرة: ${filteredProducts.length}`
              : `${filteredProducts.length} Products Available`}
          </span>
          <span className={styles.slideshowHint}>
            {isAr
              ? '✨ قف بالماوس أو المس الصورة لتثبيتها'
              : '✨ Hover or hold to pause slideshow'}
          </span>
        </div>

        {filteredProducts.length === 0 ? (
          <div className={styles.emptyState}>
            {isAr ? 'لا توجد منتجات مطابقة للبحث حالياً.' : 'No matching products found.'}
          </div>
        ) : (
          <div className={styles.grid}>
            {filteredProducts.map((product, idx) => (
              <StoreProductCard
                key={product.id || idx}
                product={product}
                lang={lang}
                isAr={isAr}
                cardIndex={idx}
              />
            ))}
          </div>
        )}
      </section>

      {/* Simple Trust Strip */}
      <section className={styles.trustBar}>
        <div className={styles.trustGrid}>
          <div className={styles.trustItem}>
            <span className={styles.trustIcon}>🚚</span>
            <div>
              <strong>{isAr ? 'شحن لجميع المحافظات' : 'Nationwide Delivery'}</strong>
              <p>{isAr ? 'توصيل سريع وآمن لباب البيت' : 'Fast delivery to your doorstep'}</p>
            </div>
          </div>
          <div className={styles.trustItem}>
            <span className={styles.trustIcon}>💵</span>
            <div>
              <strong>{isAr ? 'الدفع عند الاستلام' : 'Cash on Delivery'}</strong>
              <p>{isAr ? 'عاين طلبك وادفع عند الاستلام' : 'Inspect and pay upon delivery'}</p>
            </div>
          </div>
          <div className={styles.trustItem}>
            <span className={styles.trustIcon}>✨</span>
            <div>
              <strong>{isAr ? 'خامات فاخرة ومختارة' : 'Premium Quality'}</strong>
              <p>{isAr ? 'اهتمام كامل بالتفاصيل والتقفيل' : 'Crafted with attention to detail'}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
