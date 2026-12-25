"use client";
import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import ImageGallery from './ImageGallery';
import SizeGuideModal from './SizeGuideModal';
import MiniCartDrawer from './MiniCartDrawer';
import StickyBottomCart from './StickyBottomCart';
import styles from './ProductLanding.module.css';

import { normalizeEgyptianPhone } from '@/lib/validations';

// Import JSON data
import productsData from '@/data/products.json';

function getSafeText(val: any, isAr: boolean, fallback = ''): string {
  if (!val) return fallback;
  if (typeof val === 'string') return val;
  if (typeof val === 'object') {
    return (isAr ? (val.ar || val.en) : (val.en || val.ar)) || fallback;
  }
  return String(val);
}

declare global {
  interface Window {
    fbq?: any;
    ttq?: any;
  }
}

type CartItem = {
  id: string;
  productName?: string;
  colorId: string;
  colorLabel: string;
  colorImage: string;
  size: string;
  quantity: number;
  price: number;
  gender?: string;
};

export default function ProductLanding({ lang, initialProduct }: { lang: string; initialProduct?: any }) {
  const isAr = lang === 'ar';
  const PRODUCT = initialProduct || productsData.products[0];
  const productShipping = typeof PRODUCT?.shipping === 'number' ? PRODUCT.shipping : (Number(PRODUCT?.shipping) || 50);
  const defaultColor = PRODUCT?.colors?.[0] || { id: 'default', label: { ar: 'افتراضي', en: 'Default' }, hex: '#000', images: ['/images/black-suit.jpg'] };
  const hasSizes = Array.isArray(PRODUCT?.sizes) && PRODUCT.sizes.length > 0;
  const defaultSize = hasSizes ? PRODUCT.sizes[0] : '';

  const [activeColor, setActiveColor] = useState(defaultColor);
  const [colorTrigger, setColorTrigger] = useState(0);
  const [activeSize, setActiveSize] = useState(defaultSize);

  // Pixel Event: ViewContent whenever a product page loads or changes
  useEffect(() => {
    if (!PRODUCT?.id || typeof window === 'undefined') return;
    const prodId = String(PRODUCT.id);
    const prodName = getSafeText(PRODUCT?.name, isAr, 'Product');
    const prodPrice = Number(PRODUCT?.price) || 0;

    if (window.fbq) {
      window.fbq('track', 'ViewContent', {
        content_ids: [prodId],
        content_type: 'product',
        content_name: prodName,
        value: prodPrice,
        currency: 'EGP',
      });
    }
    if (window.ttq) {
      window.ttq.track('ViewContent', {
        contents: [
          {
            content_id: prodId,
            content_type: 'product',
            content_name: prodName,
            price: prodPrice,
          },
        ],
        value: prodPrice,
        currency: 'EGP',
      });
    }
  }, [PRODUCT?.id, PRODUCT?.price, PRODUCT?.name, isAr]);
  
  // Modals / Drawers state
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  // Cart State
  const [cart, setCart] = useState<CartItem[]>([]);

  // Form State
  const [formData, setFormData] = useState({ name: '', phone: '', governorate: '', address: '', notes: '' });
  const [reviewMode, setReviewMode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [redirectSeconds, setRedirectSeconds] = useState(4);

  // Load data from localStorage on mount
  useEffect(() => {
    const savedCart = localStorage.getItem('linen_brand_cart');
    const savedInfo = localStorage.getItem('linen_brand_user_info');
    
    setTimeout(() => {
      if (savedCart) {
        try { setCart(JSON.parse(savedCart)); } catch (e) {}
      }
      if (savedInfo) {
        try { setFormData(JSON.parse(savedInfo)); } catch (e) {}
      }
    }, 0);
  }, []);

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('linen_brand_cart', JSON.stringify(cart));
  }, [cart]);

  // Save user info to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('linen_brand_user_info', JSON.stringify(formData));
  }, [formData]);

  // Handle success popup countdown and mandatory auto-redirect to main storefront
  useEffect(() => {
    if (!submitted) return;
    if (redirectSeconds <= 0) {
      window.location.assign(`/${lang}`);
      return;
    }
    const timer = setTimeout(() => {
      setRedirectSeconds((prev) => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [submitted, redirectSeconds, lang]);

  const checkoutRef = useRef<HTMLDivElement>(null);

  const addToCart = (color = activeColor, size = activeSize) => {
    if (!color || (hasSizes && !size)) return;
    const normalizedSize = hasSizes ? size : '';
    const itemKey = `${PRODUCT.id || 'p'}-${color.id}-${normalizedSize || 'nosize'}-${gender}`;
    const existingItem = cart.find(item => item.id === itemKey);
    
    if (existingItem) {
      updateQuantity(existingItem.id, 1);
    } else {
      const itemImage = gender === 'women' && color.femaleImages ? color.femaleImages[0] : (color.images?.[0] || '/images/black-suit.jpg');
      const itemProductName = getSafeText(PRODUCT?.name, isAr, 'منتج');
      const itemColorLabel = getSafeText(color?.label, isAr, 'افتراضي');
      const newItem = {
        id: itemKey,
        productName: itemProductName,
        colorId: color.id,
        colorLabel: itemColorLabel,
        size: normalizedSize,
        price: Number(PRODUCT?.price) || 0,
        quantity: 1,
        colorImage: itemImage,
        gender: gender
      };
      setCart([...cart, newItem]);
    }

    setIsCartOpen(true);

    // Pixel Event: AddToCart
    if (typeof window !== 'undefined') {
      const prodId = String(PRODUCT?.id || 'product');
      const prodName = getSafeText(PRODUCT?.name, isAr, 'Product');
      const prodPrice = Number(PRODUCT?.price) || 0;

      if (window.fbq) {
        window.fbq('track', 'AddToCart', {
          content_ids: [prodId],
          content_type: 'product',
          content_name: prodName,
          value: prodPrice,
          currency: 'EGP',
        });
      }
      if (window.ttq) {
        window.ttq.track('AddToCart', {
          contents: [
            {
              content_id: prodId,
              content_type: 'product',
              content_name: prodName,
              quantity: 1,
              price: prodPrice,
            },
          ],
          value: prodPrice,
          currency: 'EGP',
        });
      }
    }
    
    // Auto-scroll back up slightly for mobile if they clicked from sticky
    setTimeout(() => {
      checkoutRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 300);
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart(cart.map(item => {
      if (item.id === id) {
        return { ...item, quantity: Math.max(1, item.quantity + delta) };
      }
      return item;
    }));
  };

  const removeItem = (id: string) => {
    const nextCart = cart.filter(item => item.id !== id);
    setCart(nextCart);
    if (nextCart.length === 0) {
      setReviewMode(false);
    }
  };

  const addQuickColorInReview = (color: any) => {
    if (!color) return;
    const normalizedSize = hasSizes ? activeSize : '';
    const itemKey = `${PRODUCT.id || 'p'}-${color.id}-${normalizedSize || 'nosize'}-${gender}`;
    const existingItem = cart.find(item => item.id === itemKey);
    if (existingItem) {
      updateQuantity(existingItem.id, 1);
      return;
    }
    const itemImage =
      gender === 'women' && color.femaleImages
        ? color.femaleImages[0]
        : (color.images?.[0] || PRODUCT?.images?.[0] || '/images/black-suit.jpg');
    const newItem: CartItem = {
      id: itemKey,
      productName: getSafeText(PRODUCT?.name, isAr, 'منتج'),
      colorId: color.id,
      colorLabel: getSafeText(color?.label, isAr, 'افتراضي'),
      size: normalizedSize,
      price: Number(PRODUCT?.price) || 0,
      quantity: 1,
      colorImage: itemImage,
      gender,
    };
    setCart([...cart, newItem]);
  };

  const handleCheckoutClick = () => {
    setIsCartOpen(false);
    setTimeout(() => {
      checkoutRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 300);

    if (typeof window !== 'undefined') {
      const prodId = String(PRODUCT?.id || 'product');
      const prodName = getSafeText(PRODUCT?.name, isAr, 'Product');
      const totalQty = cart.reduce((sum, item) => sum + item.quantity, 0) || 1;

      if (window.fbq) {
        window.fbq('track', 'InitiateCheckout', {
          content_ids: [prodId],
          content_type: 'product',
          content_name: prodName,
          num_items: totalQty,
          value: cartTotal,
          currency: 'EGP',
        });
      }
      if (window.ttq) {
        window.ttq.track('InitiateCheckout', {
          contents: cart.map(item => ({
            content_id: prodId,
            content_type: 'product',
            content_name: item.productName || prodName,
            quantity: Number(item.quantity) || 1,
            price: Number(item.price) || Number(PRODUCT?.price) || 0,
          })),
          value: cartTotal,
          currency: 'EGP',
        });
      }
    }
  };

  const handleOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    const cleanPhone = normalizeEgyptianPhone(formData.phone);
    if (!cleanPhone || cleanPhone.length < 10) {
      alert(isAr ? 'يرجى إدخال رقم موبايل صحيح (مثال: 01012345678)' : 'Please enter a valid Egyptian mobile number');
      return;
    }
    if (formData.name.trim().length < 2) {
      alert(isAr ? 'يرجى إدخال الاسم بالكامل' : 'Please enter your full name');
      return;
    }
    if (formData.address.trim().length < 3) {
      alert(isAr ? 'يرجى إدخال العنوان بالتفصيل' : 'Please enter your detailed address');
      return;
    }
    setReviewMode(true); // Open the review popup instead of submitting immediately
  };

  const submitFinalOrder = async () => {
    setIsSubmitting(true);
    try {
      const cleanPhone = normalizeEgyptianPhone(formData.phone);
      const payload = {
        customerName: formData.name.trim(),
        phone: cleanPhone || formData.phone.trim(),
        governorate: formData.governorate.trim(),
        address: formData.address.trim(),
        notes: formData.notes?.trim() || '',
        shippingFee: productShipping,
        shipping: productShipping,
        items: cart.map(item => ({
          productName: item.productName || getSafeText(PRODUCT?.name, isAr, 'منتج'),
          color: item.colorLabel || 'افتراضي',
          size: item.size || '',
          quantity: Number(item.quantity) || 1,
          price: Number(item.price) || Number(PRODUCT?.price) || 0
        }))
      };

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setReviewMode(false);
        setRedirectSeconds(4);
        setSubmitted(true);
        
        // Pixel Event: Purchase / CompletePayment
        if (typeof window !== 'undefined') {
          const prodId = String(PRODUCT?.id || 'product');
          const prodName = getSafeText(PRODUCT?.name, isAr, 'Product');
          const totalQty = cart.reduce((sum, item) => sum + item.quantity, 0) || 1;

          if (window.fbq) {
            window.fbq('track', 'Purchase', {
              content_ids: [prodId],
              content_type: 'product',
              content_name: prodName,
              num_items: totalQty,
              value: cartTotal,
              currency: 'EGP',
            });
          }
          if (window.ttq) {
            if (cleanPhone && typeof window.ttq.identify === 'function') {
              const e164 = cleanPhone.startsWith('0') ? `+2${cleanPhone}` : `+${cleanPhone}`;
              window.ttq.identify({ phone_number: e164 });
            }
            window.ttq.track('CompletePayment', {
              contents: cart.map(item => ({
                content_id: prodId,
                content_type: 'product',
                content_name: item.productName || prodName,
                quantity: Number(item.quantity) || 1,
                price: Number(item.price) || Number(PRODUCT?.price) || 0,
              })),
              value: cartTotal,
              currency: 'EGP',
            });
          }
        }
        
        setCart([]); // Empty the cart
        setFormData({ name: '', phone: '', governorate: '', address: '', notes: '' });
      } else {
        const errorData = await res.json().catch(() => ({}));
        alert(errorData.error || (isAr ? 'حدث خطأ أثناء إرسال الطلب، يرجى مراجعة البيانات والمحاولة مرة أخرى.' : 'Error submitting order, please try again.'));
      }
    } catch (err) {
      console.error("Order submit exception:", err);
      alert(isAr ? 'حدث خطأ في الاتصال، يرجى المحاولة مرة أخرى.' : 'Network error occurred, please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const [gender, setGender] = useState<'men'|'women'>('men');

  const cartItemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const cartTotal = cartSubtotal > 0 ? cartSubtotal + productShipping : 0;

  return (
    <div className={styles.container}>
      <div className={styles.backBar}>
        <Link href={`/${lang}`} className={styles.backToStoreBtn}>
          <span className={styles.backArrow}>{isAr ? '→' : '←'}</span>
          <span>{isAr ? 'العودة لكل المنتجات' : 'Back to All Products'}</span>
        </Link>
      </div>

      <div className={styles.grid}>
        
        <div className={styles.gallerySection}>
          <ImageGallery 
            colors={PRODUCT.colors} 
            productImages={PRODUCT.images}
            activeColorId={activeColor.id}
            colorTrigger={colorTrigger}
            onColorChange={setActiveColor}
            isAr={isAr}
            gender={gender}
          />
        </div>

        {/* Right Column: Product Details (First Screen) */}
        <div className={styles.productDetails}>
          <h1 className={styles.title}>{isAr ? PRODUCT.name.ar : PRODUCT.name.en}</h1>
          
          {PRODUCT?.colors?.some((c: any) => Array.isArray(c.femaleImages) && c.femaleImages.length > 0) && (
            <div className={styles.genderToggleContainer}>
              <button 
                className={`${styles.genderBtn} ${gender === 'men' ? styles.genderBtnActiveMen : ''}`}
                onClick={() => setGender('men')}
              >
                {isAr ? 'رجالي' : "Men's"}
              </button>
              <button 
                className={`${styles.genderBtn} ${gender === 'women' ? styles.genderBtnActiveWomen : ''}`}
                onClick={() => setGender('women')}
              >
                {isAr ? 'حريمي' : "Women's"}
              </button>
            </div>
          )}

          <div className={styles.priceCard}>
            <div className={styles.priceMain}>
              <span className={styles.priceAmount}>{PRODUCT.price}</span>
              <span className={styles.priceCurrency}>{isAr ? 'جنيه' : 'EGP'}</span>
            </div>
            <div className={styles.priceBadges}>
              <span className={styles.codBadge}>
                {isAr ? '✓ الدفع عند الاستلام' : '✓ Cash on Delivery'}
              </span>
              <span className={styles.shippingPill}>
                {isAr ? `الشحن ${productShipping} ج.م` : `Shipping ${productShipping} EGP`}
              </span>
            </div>
          </div>
          
          {PRODUCT?.videoUrl && (
            <div style={{ margin: '10px 0 16px' }}>
              <a
                href={PRODUCT.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: 'linear-gradient(135deg, #111, #333)',
                  color: '#fff',
                  padding: '8px 16px',
                  borderRadius: '20px',
                  fontSize: '13px',
                  fontWeight: 700,
                  textDecoration: 'none',
                  border: '1px solid #444',
                  boxShadow: '0 4px 10px rgba(0,0,0,0.1)'
                }}
              >
                <span>▶️</span> {isAr ? 'مشاهدة فيديو للمنتج' : 'Watch Product Video'}
              </a>
            </div>
          )}

          {/* Bullet points under price */}
          {Array.isArray(isAr ? PRODUCT?.features?.ar : PRODUCT?.features?.en) &&
            (isAr ? PRODUCT?.features?.ar : PRODUCT?.features?.en).length > 0 && (
              <ul className={styles.featuresList}>
                {(isAr ? PRODUCT?.features?.ar : PRODUCT?.features?.en)?.map((feature: any, idx: number) => (
                  <li key={idx}>
                    <span className={styles.featureCheck} aria-hidden="true">✓</span>
                    <span className={styles.featureText}>{feature}</span>
                  </li>
                ))}
              </ul>
            )}
          
          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>
              {isAr ? 'اللون' : 'Color'}: <span className={styles.selectedValuePill}>{isAr ? activeColor.label.ar : activeColor.label.en}</span>
            </h3>
            <div className={styles.colorOptions}>
              {PRODUCT?.colors?.map((color: any) => (
                <button
                  key={color.id}
                  onClick={() => {
                    setActiveColor(color);
                    setColorTrigger((n) => n + 1);
                  }}
                  className={`${styles.colorBtn} ${activeColor.id === color.id ? styles.activeColor : ''}`}
                  style={{ backgroundColor: color.id === 'black' ? '#000' : color.id === 'white' ? '#fff' : color.hex || '#d2b48c' }}
                  aria-label={isAr ? color.label.ar : color.label.en}
                />
              ))}
            </div>
          </div>

          {hasSizes && (
          <div className={styles.section}>
            <div className={styles.sizeHeader}>
              <h3 className={styles.sectionTitle}>{isAr ? 'المقاس' : 'Size'}: <span>{activeSize}</span></h3>
              {PRODUCT?.sizeChart && PRODUCT?.hasSizeChart !== false && (
                <button className={styles.sizeGuideBtn} onClick={() => setIsSizeGuideOpen(true)}>
                  📏 {isAr ? 'جدول المقاسات' : 'Size Chart'}
                </button>
              )}
            </div>
            <div className={styles.sizeOptions}>
              {PRODUCT?.sizes?.map((size: any) => (
                <button
                  key={size}
                  onClick={() => setActiveSize(size)}
                  className={`${styles.sizeBtn} ${activeSize === size ? styles.activeSize : ''}`}
                >
                  {size}
                </button>
              ))}
            </div>

            {/* Dynamic Size Info */}
            {PRODUCT?.hasSizeChart !== false && PRODUCT?.sizeChart?.[activeSize] && (
              <div className={styles.dynamicSizeInfo}>
                {String(PRODUCT.sizeChart[activeSize]?.weight || '').trim() !== '' && (
                  <div className={styles.sizeInfoWeight}>
                    <span>{isAr ? 'الوزن المناسب:' : 'Ideal Weight:'}</span>
                    <strong>{PRODUCT.sizeChart[activeSize].weight}</strong>
                  </div>
                )}
                <div className={styles.sizeMeasurements}>
                  {String(PRODUCT.sizeChart[activeSize]?.shirtWidth || '').trim() !== '' && (
                    <span>{isAr ? 'العرض' : 'Width'}: {PRODUCT.sizeChart[activeSize].shirtWidth} {isAr ? 'سم' : 'cm'}</span>
                  )}
                  {String(PRODUCT.sizeChart[activeSize]?.shirtLength || '').trim() !== '' && (
                    <span>{isAr ? 'الطول' : 'Length'}: {PRODUCT.sizeChart[activeSize].shirtLength} {isAr ? 'سم' : 'cm'}</span>
                  )}
                  {String(PRODUCT.sizeChart[activeSize]?.sleeve || '').trim() !== '' && (
                    <span>{isAr ? 'طول الكم' : 'Sleeve'}: {PRODUCT.sizeChart[activeSize].sleeve} {isAr ? 'سم' : 'cm'}</span>
                  )}
                  {String(PRODUCT.sizeChart[activeSize]?.pantsLength || '').trim() !== '' && (
                    <span>{isAr ? 'طول البنطلون' : 'Pants Length'}: {PRODUCT.sizeChart[activeSize].pantsLength} {isAr ? 'سم' : 'cm'}</span>
                  )}
                </div>
              </div>
            )}
          </div>
          )}

          <button className={styles.ctaBtn} onClick={() => addToCart()}>
            {isAr ? 'أضف إلى الطلب' : 'Add to Cart'}
          </button>
        </div>

      </div>

      {/* Checkout Form Section (At the very bottom) */}
      <div ref={checkoutRef} className={styles.checkoutWrapper}>
        {cart.length > 0 && !submitted && (
          <div className={styles.checkoutSection}>
            <h2 className={styles.checkoutTitle}>{isAr ? 'إتمام الطلب' : 'Complete Order'}</h2>
            <form onSubmit={handleOrder} className={styles.form}>
              <input 
                type="text" 
                placeholder={isAr ? 'الاسم بالكامل' : 'Full Name'} 
                required 
                className={styles.input}
                value={formData.name}
                onChange={e => setFormData({...formData, name: e.target.value})}
              />
              <input 
                type="tel" 
                placeholder={isAr ? 'رقم الموبايل' : 'Phone Number'} 
                required 
                className={styles.input}
                value={formData.phone}
                onChange={e => setFormData({...formData, phone: e.target.value})}
              />
              <input 
                type="text" 
                placeholder={isAr ? 'المحافظة' : 'Governorate'} 
                required 
                className={styles.input}
                value={formData.governorate}
                onChange={e => setFormData({...formData, governorate: e.target.value})}
              />
              <textarea 
                placeholder={isAr ? 'العنوان التفصيلي (المنطقة، الشارع، رقم العمارة، الشقة)' : 'Detailed Address'} 
                required 
                className={styles.textarea}
                value={formData.address}
                onChange={e => setFormData({...formData, address: e.target.value})}
              />
              <textarea 
                placeholder={isAr ? 'ملاحظات إضافية (اختياري)' : 'Order Notes (Optional)'} 
                className={styles.textarea}
                value={formData.notes}
                onChange={e => setFormData({...formData, notes: e.target.value})}
              />
              
              <div className={styles.summary}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', color: '#666', marginBottom: '6px' }}>
                  <span>{isAr ? 'قيمة المنتجات' : 'Products Subtotal'}</span>
                  <span>{cartSubtotal} {isAr ? 'ج.م' : 'EGP'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', color: '#666', marginBottom: '10px' }}>
                  <span>{isAr ? 'مصاريف الشحن' : 'Shipping'}</span>
                  <span>{productShipping} {isAr ? 'ج.م' : 'EGP'}</span>
                </div>
                <div className={styles.summaryTotal}>
                  <span>{isAr ? 'الإجمالي المطلوب' : 'Total Required'}</span>
                  <span>{cartTotal} {isAr ? 'ج.م' : 'EGP'}</span>
                </div>
              </div>

              <button type="submit" className={styles.ctaBtn}>
                {isAr ? 'تأكيد الطلب الآن' : 'Confirm Order Now'}
              </button>
            </form>
          </div>
        )}

        {/* Interactive Review Order Popup */}
        {reviewMode && (
          <div className={styles.successPopupOverlay}>
            <div className={`${styles.successPopup} ${styles.reviewPopup}`}>
              <h3>{isAr ? 'مراجعة وتأكيد الطلب' : 'Review & Edit Your Order'}</h3>
              <p className={styles.successNote}>
                {isAr
                  ? 'راجع منتجاتك — يمكنك تعديل الكمية أو إضافة شكل آخر بنفس مصاريف الشحن.'
                  : 'Review your items — adjust quantities or add another style with the same shipping fee.'}
              </p>

              <div className={styles.invoiceBox}>
                <div className={styles.invoiceHeaderBar}>
                  <h4 className={styles.invoiceTitle}>{isAr ? 'تفاصيل الفاتورة' : 'Order Summary'}</h4>
                  <span className={styles.invoiceCountPill}>
                    {isAr ? `${cartItemsCount} قطعة` : `${cartItemsCount} item(s)`}
                  </span>
                </div>

                <div className={styles.invoiceItems}>
                  {cart.map((item) => (
                    <div key={item.id} className={styles.invoiceItemCard}>
                      <div className={styles.invoiceItemTop}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.colorImage || '/images/black-suit.jpg'}
                          alt={item.colorLabel}
                          className={styles.invoiceThumb}
                        />
                        <div className={styles.invoiceItemInfo}>
                          <div className={styles.invoiceProductName}>
                            {item.productName || getSafeText(PRODUCT?.name, isAr, 'منتج')}
                          </div>
                          <div className={styles.invoiceVariantRow}>
                            <span className={styles.invoiceVariantChip}>{item.colorLabel}</span>
                            {item.size && (
                              <span className={styles.invoiceSizeChip}>
                                {isAr ? `مقاس ${item.size}` : `Size ${item.size}`}
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          className={styles.invoiceRemoveBtn}
                          onClick={() => removeItem(item.id)}
                          disabled={isSubmitting}
                          title={isAr ? 'حذف الصنف' : 'Remove item'}
                          aria-label={isAr ? 'حذف الصنف' : 'Remove item'}
                        >
                          ✕
                        </button>
                      </div>

                      <div className={styles.invoiceItemBottom}>
                        <div className={styles.invoiceQtyControl}>
                          <button
                            type="button"
                            className={styles.qtyStepBtn}
                            onClick={() =>
                              item.quantity > 1
                                ? updateQuantity(item.id, -1)
                                : removeItem(item.id)
                            }
                            disabled={isSubmitting}
                            aria-label={isAr ? 'تقليل الكمية' : 'Decrease quantity'}
                          >
                            −
                          </button>
                          <span className={styles.qtyValue}>{item.quantity}</span>
                          <button
                            type="button"
                            className={styles.qtyStepBtn}
                            onClick={() => updateQuantity(item.id, 1)}
                            disabled={isSubmitting}
                            aria-label={isAr ? 'زيادة الكمية' : 'Increase quantity'}
                          >
                            +
                          </button>
                        </div>
                        <span className={styles.invoiceItemPrice}>
                          {item.price * item.quantity} {isAr ? 'ج.م' : 'EGP'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Quick-add other styles/colors of the same product right inside the review modal */}
                {Array.isArray(PRODUCT?.colors) && PRODUCT.colors.length > 1 && (
                  <div className={styles.quickAddBox}>
                    <div className={styles.quickAddLabel}>
                      {isAr
                        ? '+ أضف شكل / لون آخر (بدون شحن إضافي):'
                        : '+ Add another style/color (same shipping):'}
                    </div>
                    <div className={styles.quickAddList}>
                      {PRODUCT.colors.map((c: any) => {
                        const thumb = c.images?.[0];
                        return (
                          <button
                            key={c.id}
                            type="button"
                            className={styles.quickAddChip}
                            onClick={() => addQuickColorInReview(c)}
                            disabled={isSubmitting}
                          >
                            {thumb ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img src={thumb} alt={getSafeText(c.label, isAr)} className={styles.quickAddThumb} />
                            ) : (
                              <span
                                className={styles.quickAddDot}
                                style={{ backgroundColor: c.hex || '#115e34' }}
                              />
                            )}
                            <span>+ {getSafeText(c.label, isAr)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className={styles.invoiceDivider}></div>
                <div className={styles.invoiceRow}>
                  <span>{isAr ? 'قيمة المنتجات' : 'Products Subtotal'}</span>
                  <span>{cartSubtotal} {isAr ? 'ج.م' : 'EGP'}</span>
                </div>
                <div className={styles.invoiceRow}>
                  <span>{isAr ? 'مصاريف الشحن' : 'Shipping'}</span>
                  <span>{productShipping} {isAr ? 'ج.م' : 'EGP'}</span>
                </div>
                <div className={`${styles.invoiceRow} ${styles.invoiceTotal}`}>
                  <span>{isAr ? 'الإجمالي عند الاستلام' : 'Total on Delivery'}</span>
                  <span>{cartTotal} {isAr ? 'ج.م' : 'EGP'}</span>
                </div>
              </div>

              <div className={styles.reviewActions}>
                <button
                  type="button"
                  className={styles.closeSuccessBtn}
                  onClick={submitFinalOrder}
                  disabled={isSubmitting || cart.length === 0}
                >
                  {isSubmitting
                    ? (isAr ? 'جاري تسجيل الطلب...' : 'Submitting...')
                    : (isAr ? `تأكيد وإتمام الطلب (${cartTotal} ج.م) ❤️` : `Confirm Order (${cartTotal} EGP) ❤️`)}
                </button>
                <button
                  type="button"
                  className={styles.cancelReviewBtn}
                  onClick={() => setReviewMode(false)}
                  disabled={isSubmitting}
                >
                  {isAr ? 'رجوع لتعديل البيانات' : 'Back to Edit Details'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Order Confirmed Popup + Mandatory Auto Redirect to Storefront */}
        {submitted && (
          <div className={styles.successPopupOverlay}>
            <div className={styles.successPopup}>
              <div className={styles.successIcon}>✓</div>
              <h3>{isAr ? 'تم استلام طلبك بنجاح!' : 'Order Received Successfully!'}</h3>
              <div className={styles.successShippingBox}>
                <span className={styles.shippingTruckIcon} aria-hidden="true">🚚</span>
                <p>
                  {isAr
                    ? 'سيتواصل معك أحد مندوبي شركة الشحن خلال 3 إلى 5 أيام عمل لتسليم طلبك.'
                    : 'A representative from the shipping company will contact you within 3 to 5 business days to deliver your order.'}
                </p>
              </div>
              <p className={styles.successCountdown}>
                {isAr
                  ? `جاري تحويلك تلقائياً لباقي منتجات المتجر خلال ${redirectSeconds} ثواني...`
                  : `Redirecting you to browse more products in ${redirectSeconds}s...`}
              </p>
              <button
                type="button"
                className={styles.browseMoreBtn}
                onClick={() => window.location.assign(`/${lang}`)}
              >
                {isAr ? '🛍️ تصفح باقي المنتجات الآن' : '🛍️ Browse More Products Now'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Drawers and Modals */}
      <MiniCartDrawer 
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        shipping={productShipping}
        updateQuantity={updateQuantity}
        removeItem={removeItem}
        onCheckout={handleCheckoutClick}
        isAr={isAr}
        colors={PRODUCT.colors}
        sizes={PRODUCT.sizes}
        onAdd={addToCart}
      />

      <SizeGuideModal 
        isOpen={isSizeGuideOpen}
        onClose={() => setIsSizeGuideOpen(false)}
        sizeChart={PRODUCT.sizeChart}
        isAr={isAr}
      />

      <StickyBottomCart 
        itemCount={cartItemsCount}
        totalPrice={cartTotal}
        onOpenCart={() => setIsCartOpen(true)}
        isAr={isAr}
      />
    </div>
  );
}
