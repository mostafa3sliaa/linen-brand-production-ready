"use client";
import { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import styles from './AdminDashboard.module.css';

type SizeChartRow = {
  shirtWidth: string;
  shirtLength: string;
  sleeve?: string;
  pantsLength: string;
  weight: string;
};

type AdminColor = {
  id: string;
  labelAr: string;
  hex: string;
  images: string[];
  femaleImages?: string[];
};

const DEFAULT_SIZE_CHART: Record<string, SizeChartRow> = {
  S: { shirtWidth: '50', shirtLength: '66', sleeve: '', pantsLength: '96', weight: 'من 45 كيلو إلى 55 كيلو' },
  M: { shirtWidth: '52', shirtLength: '68', sleeve: '', pantsLength: '98', weight: 'من 50 كيلو إلى 60 كيلو' },
  L: { shirtWidth: '54', shirtLength: '70', sleeve: '', pantsLength: '99', weight: 'من 60 كيلو إلى 70 كيلو' },
  XL: { shirtWidth: '56', shirtLength: '70', sleeve: '', pantsLength: '100', weight: 'من 70 كيلو إلى 80 كيلو' },
  '2XL': { shirtWidth: '58', shirtLength: '72', sleeve: '', pantsLength: '100', weight: 'من 80 كيلو إلى 90 كيلو' },
  '3XL': { shirtWidth: '60', shirtLength: '72', sleeve: '', pantsLength: '102', weight: 'من 90 كيلو إلى 100 كيلو' },
  '4XL': { shirtWidth: '62', shirtLength: '75', sleeve: '', pantsLength: '102', weight: 'من 100 كيلو إلى 110 كيلو' },
  '5XL': { shirtWidth: '65', shirtLength: '76', sleeve: '', pantsLength: '104', weight: 'من 110 كيلو إلى 115 كيلو' },
  '6XL': { shirtWidth: '69', shirtLength: '78', sleeve: '', pantsLength: '106', weight: 'من 115 كيلو إلى 120 كيلو' },
};

function buildEditableSizeChart(
  sizes: string[],
  existing?: Record<string, any>
): Record<string, SizeChartRow> {
  const result: Record<string, SizeChartRow> = {};
  for (const s of sizes) {
    const src = existing?.[s];
    if (src && typeof src === 'object') {
      result[s] = {
        shirtWidth: src.shirtWidth !== undefined && src.shirtWidth !== null ? String(src.shirtWidth) : '',
        shirtLength: src.shirtLength !== undefined && src.shirtLength !== null ? String(src.shirtLength) : '',
        sleeve: src.sleeve !== undefined && src.sleeve !== null ? String(src.sleeve) : '',
        pantsLength: src.pantsLength !== undefined && src.pantsLength !== null ? String(src.pantsLength) : '',
        weight: src.weight !== undefined && src.weight !== null ? String(src.weight) : '',
      };
    } else if (DEFAULT_SIZE_CHART[s]) {
      result[s] = { ...DEFAULT_SIZE_CHART[s] };
    } else {
      result[s] = { shirtWidth: '', shirtLength: '', sleeve: '', pantsLength: '', weight: '' };
    }
  }
  return result;
}

function formatEgyptianPhone(raw: any): string {
  const s = String(raw || '').trim().replace(/^'/, '');
  if (!s) return '';
  if (/^1[0125][0-9]{8}$/.test(s)) return `0${s}`;
  return s;
}

function getOrderAddress(o: any): string {
  return o?.['العنوان التفصيلي'] || o?.['العنوان بالتفصيل'] || o?.['العنوان'] || '';
}

function getOrderProductsTotal(o: any): string {
  return String(o?.['إجمالي المنتجات'] ?? o?.['سعر المنتجات'] ?? '').trim();
}

function getOrderShipping(o: any): string {
  return String(o?.['مصاريف الشحن'] ?? o?.['الشحن'] ?? '').trim();
}

function getOrderTotal(o: any): string {
  return String(o?.['الإجمالي الكلي'] ?? o?.['الإجمالي'] ?? '').trim();
}

function getCairoDateString(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000);
  return d.toLocaleDateString('en-GB', { timeZone: 'Africa/Cairo' });
}

function extractOrderProductName(order: any, catalogProducts: any[]): string {
  const rawItems = String(order?.['المنتجات'] || '').trim();
  if (!rawItems) return 'منتج غير محدد';

  const firstLine = rawItems.split('\n')[0].trim();
  const lower = firstLine.toLowerCase();

  // Match against active catalog products first
  for (const p of catalogProducts) {
    const arName = String(p?.name?.ar || '').trim();
    const enName = String(p?.name?.en || '').trim();
    if (arName && arName.length >= 2 && lower.includes(arName.toLowerCase())) {
      return arName;
    }
    if (enName && enName.length >= 2 && lower.includes(enName.toLowerCase())) {
      return arName || enName;
    }
  }

  // Legacy short name for linen suit
  if (lower.startsWith('كتان') || lower.includes('طقم كتان')) {
    return 'طقم كتان بريميوم';
  }

  // Extract clean product prefix before " - لون " or " - الكمية "
  const splitMatch = firstLine.split(/\s+-\s+(?:لون|الكمية|مقاس)/)[0]?.trim();
  if (splitMatch && splitMatch.length > 0 && splitMatch !== '.') {
    return splitMatch.length > 36 ? `${splitMatch.slice(0, 36)}…` : splitMatch;
  }

  return firstLine === '.' || firstLine.startsWith('. ') ? 'منتجات تجريبية' : firstLine.slice(0, 36);
}

function buildOrderCopyText(order: any): string {
  const phone = formatEgyptianPhone(order['رقم الهاتف']);
  const address = getOrderAddress(order);
  const prodTotal = getOrderProductsTotal(order) || '-';
  const shipping = getOrderShipping(order) || '-';
  const finalTotal = getOrderTotal(order) || '-';
  return `📦 تفاصيل الطلب (${order['رقم الطلب']}):
👤 العميل: ${order['اسم العميل']}
📞 الهاتف: ${phone}
📍 المحافظة: ${order['المحافظة']}
🏠 العنوان: ${address}
🏷️ المنتجات:
${order['المنتجات']}
💵 سعر المنتجات: ${prodTotal} جنيه
🚚 الشحن: ${shipping} جنيه
💰 الإجمالي الكلي: ${finalTotal} جنيه
📝 ملاحظات: ${order['ملاحظات'] || 'لا يوجد'}
⏰ التاريخ: ${order['التاريخ والوقت']}`;
}

function buildWhatsAppUrl(order: any): string {
  const phone = formatEgyptianPhone(order['رقم الهاتف']).replace(/[^0-9]/g, '');
  if (!phone) return '#';
  const waPhone = phone.startsWith('0') ? `2${phone}` : phone.startsWith('20') ? phone : `20${phone}`;
  const address = getOrderAddress(order);
  const total = getOrderTotal(order);
  const msg = `أهلاً بك يا ${order['اسم العميل'] || 'فندم'} 🌿
معاك متجر MITSH لتأكيد طلبك:

🏷️ المنتج:
${order['المنتجات']}
📍 العنوان: ${order['المحافظة'] || ''}${address ? ` - ${address}` : ''}
💰 الإجمالي شامل الشحن: ${total} جنيه

يرجى تأكيد الطلب لتجهيزه وشحنه فوراً ✨`;
  return `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`;
}

export default function AdminDashboard() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [activeTab, setActiveTab] = useState<'orders' | 'products' | 'settings'>('orders');

  // Orders State
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewOrder, setViewOrder] = useState<any | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedRowId, setCopiedRowId] = useState<string | null>(null);
  const [filterDate, setFilterDate] = useState<string>('All');
  const [filterProduct, setFilterProduct] = useState<string>('All');
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Products State
  const [products, setProducts] = useState<any[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [productSuccessMsg, setProductSuccessMsg] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // New Product Helpers State
  const [manualImageUrl, setManualImageUrl] = useState('');
  const [customSizeInput, setCustomSizeInput] = useState('');

  // New Product Form State
  const [newProduct, setNewProduct] = useState<{
    id: string;
    nameAr: string;
    nameEn: string;
    price: number;
    shipping: number;
    featuresAr: string;
    images: string[];
    colors: AdminColor[];
    sizes: string[];
    hasSizeChart: boolean;
    videoUrl: string;
    sizeChart: Record<string, SizeChartRow>;
  }>({
    id: '',
    nameAr: '',
    nameEn: '',
    price: 650,
    shipping: 50,
    featuresAr: 'خامة كتان فاخرة\nمناسب لكل الأوقات\nألوان أنيقة وعصرية',
    images: [] as string[],
    colors: [
      { id: 'c-black', labelAr: 'أسود', hex: '#000000', images: [] }
    ],
    sizes: ['M', 'L', 'XL', '2XL', '3XL', '4XL'],
    hasSizeChart: true,
    videoUrl: '',
    sizeChart: buildEditableSizeChart(['M', 'L', 'XL', '2XL', '3XL', '4XL']),
  });

  // Available size presets
  const sizePresets = ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL', '6XL'];

  // Settings State
  const [settings, setSettings] = useState({
    fbPixelId: '',
    tiktokPixelId: '',
    snapPixelId: ''
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState('');

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/orders');
      const data = await res.json();
      if (data.orders) {
        setOrders(data.orders.reverse());
      }
    } catch (err) {
      console.error("Failed to fetch orders", err);
    }
    setLoading(false);
  };

  const fetchProducts = async () => {
    setLoadingProducts(true);
    try {
      const res = await fetch('/api/products');
      const data = await res.json();
      if (data?.products) {
        setProducts(data.products);
      }
    } catch (err) {
      console.error("Failed to fetch products", err);
    }
    setLoadingProducts(false);
  };

  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/settings');
      const data = await res.json();
      if (data?.settings) {
        setSettings(data.settings);
      }
    } catch (err) {
      console.error("Failed to fetch settings", err);
    }
  };

  // Restore admin login session so refreshing the page doesn't ask for password again
  useEffect(() => {
    const savedAuth = typeof window !== 'undefined' ? localStorage.getItem('mitsh_admin_auth') : null;
    if (savedAuth === '1') {
      const t = setTimeout(() => {
        setIsAuthenticated(true);
        fetchOrders();
        fetchProducts();
        fetchSettings();
      }, 0);
      return () => clearTimeout(t);
    }
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === '1234') {
      if (typeof window !== 'undefined') {
        localStorage.setItem('mitsh_admin_auth', '1');
      }
      setIsAuthenticated(true);
      fetchOrders();
      fetchProducts();
      fetchSettings();
    } else {
      alert("كلمة المرور غير صحيحة");
    }
  };

  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('mitsh_admin_auth');
    }
    setIsAuthenticated(false);
    setPassword('');
  };

  const updateStatus = async (orderIds: string[], status: string) => {
    try {
      const res = await fetch('/api/orders/status', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderIds, status })
      });
      if (res.ok) {
        setOrders(prev => prev.map(o => 
          orderIds.includes(o['رقم الطلب']) ? { ...o, 'الحالة': status } : o
        ));
      }
    } catch (err) {
      console.error("Failed to update status", err);
    }
  };

  // Helper to extract clean ID if user pasted full URL or snippet
  const extractPixelId = (input: string) => {
    if (!input) return '';
    const trimmed = input.trim();
    const match = trimmed.match(/\b\d{10,20}\b/);
    return match ? match[0] : trimmed;
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings })
      });
      const data = await res.json();
      if (data.success || res.ok) {
        setSettingsSavedMsg('تم حفظ وتحديث البيكسل بنجاح! يعمل الآن على كامل المتجر ✓');
        setTimeout(() => setSettingsSavedMsg(''), 4000);
      } else {
        alert('حدث خطأ أثناء حفظ الإعدادات');
      }
    } catch (err) {
      console.error("Error saving settings", err);
      alert('حدث خطأ غير متوقع');
    }
    setSavingSettings(false);
  };

  // Client-side image compression
  const compressImage = (file: File): Promise<Blob> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new window.Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const maxDim = 1200;
          let width = img.width;
          let height = img.height;
          if (width > height && width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          canvas.toBlob((blob) => {
            resolve(blob || file);
          }, 'image/jpeg', 0.85);
        };
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  // Handle uploading multiple images from device
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    try {
      const newUrls: string[] = [];
      for (const file of Array.from(files)) {
        const compressedBlob = await compressImage(file);
        const formData = new FormData();
        formData.append('file', compressedBlob, file.name);

        const res = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        });
        const data = await res.json();
        if (data?.url) {
          newUrls.push(data.url);
        }
      }

      if (newUrls.length > 0) {
        setNewProduct(prev => ({
          ...prev,
          images: [...prev.images, ...newUrls]
        }));
      }
    } catch (err) {
      console.error("Upload error:", err);
      alert("حدث خطأ أثناء رفع الصور");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const addManualImage = () => {
    if (!manualImageUrl.trim()) return;
    setNewProduct(prev => ({
      ...prev,
      images: [...prev.images, manualImageUrl.trim()]
    }));
    setManualImageUrl('');
  };

  const removeImage = (index: number) => {
    setNewProduct(prev => {
      const removedUrl = prev.images[index];
      return {
        ...prev,
        images: prev.images.filter((_, i) => i !== index),
        colors: prev.colors.map(c => ({
          ...c,
          images: c.images.filter(url => url !== removedUrl),
        })),
      };
    });
  };

  // Colors management
  const addColor = () => {
    setNewProduct(prev => ({
      ...prev,
      colors: [...prev.colors, { id: `c-${Date.now()}`, labelAr: 'لون جديد', hex: '#666666', images: [] }]
    }));
  };

  const updateColor = (index: number, key: 'labelAr' | 'hex', value: string) => {
    setNewProduct(prev => {
      const updated = [...prev.colors];
      updated[index] = { ...updated[index], [key]: value };
      return { ...prev, colors: updated };
    });
  };

  const selectColorImage = (colorIndex: number, imgUrl: string) => {
    setNewProduct(prev => {
      const updated = [...prev.colors];
      const currentFirst = updated[colorIndex].images?.[0];
      updated[colorIndex] = {
        ...updated[colorIndex],
        // Single-click binds this exact photo to this color; clicking the same selected photo again unbinds it
        images: currentFirst === imgUrl ? [] : [imgUrl],
      };
      return { ...prev, colors: updated };
    });
  };

  const handleColorImageUpload = async (colorIndex: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const compressedBlob = await compressImage(file);
        const formData = new FormData();
        formData.append('file', compressedBlob, file.name);

        const res = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        });
        const data = await res.json();
        if (data?.url) {
          uploadedUrls.push(data.url);
        }
      }

      if (uploadedUrls.length > 0) {
        setNewProduct(prev => {
          const updatedColors = [...prev.colors];
          updatedColors[colorIndex] = {
            ...updatedColors[colorIndex],
            images: [uploadedUrls[0]],
          };
          return {
            ...prev,
            images: [...prev.images, ...uploadedUrls.filter(u => !prev.images.includes(u))],
            colors: updatedColors,
          };
        });
      }
    } catch (err) {
      console.error("Color image upload error:", err);
      alert("حدث خطأ أثناء رفع صورة اللون");
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const removeColor = (index: number) => {
    if (newProduct.colors.length <= 1) {
      alert("يجب أن يحتوي المنتج على لون واحد على الأقل");
      return;
    }
    setNewProduct(prev => ({
      ...prev,
      colors: prev.colors.filter((_, i) => i !== index)
    }));
  };

  // Sizes management
  const toggleSize = (size: string) => {
    setNewProduct(prev => {
      const exists = prev.sizes.includes(size);
      const updatedSizes = exists ? prev.sizes.filter(s => s !== size) : [...prev.sizes, size];
      const nextChart = { ...prev.sizeChart };
      if (!exists && !nextChart[size]) {
        nextChart[size] = DEFAULT_SIZE_CHART[size]
          ? { ...DEFAULT_SIZE_CHART[size] }
          : { shirtWidth: '', shirtLength: '', sleeve: '', pantsLength: '', weight: '' };
      }
      return { ...prev, sizes: updatedSizes, sizeChart: nextChart };
    });
  };

  const addCustomSize = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customSizeInput.trim()) return;
    const val = customSizeInput.trim();
    if (!newProduct.sizes.includes(val)) {
      setNewProduct(prev => ({
        ...prev,
        sizes: [...prev.sizes, val],
        sizeChart: {
          ...prev.sizeChart,
          [val]: prev.sizeChart[val] || DEFAULT_SIZE_CHART[val.toUpperCase()] || {
            shirtWidth: '',
            shirtLength: '',
            sleeve: '',
            pantsLength: '',
            weight: '',
          },
        },
      }));
    }
    setCustomSizeInput('');
  };

  const updateSizeChartCell = (size: string, field: keyof SizeChartRow, value: string) => {
    setNewProduct(prev => ({
      ...prev,
      sizeChart: {
        ...prev.sizeChart,
        [size]: {
          ...(prev.sizeChart[size] || { shirtWidth: '', shirtLength: '', sleeve: '', pantsLength: '', weight: '' }),
          [field]: value,
        },
      },
    }));
  };

  const clearSizeChartValues = () => {
    setNewProduct(prev => {
      const cleared: Record<string, SizeChartRow> = {};
      for (const s of prev.sizes) {
        cleared[s] = { shirtWidth: '', shirtLength: '', sleeve: '', pantsLength: '', weight: '' };
      }
      return { ...prev, sizeChart: cleared };
    });
  };

  const handleOpenAddProduct = () => {
    setIsEditing(false);
    const defaultSizes = ['M', 'L', 'XL', '2XL', '3XL', '4XL'];
    setNewProduct({
      id: '',
      nameAr: '',
      nameEn: '',
      price: 650,
      shipping: 50,
      featuresAr: 'خامة كتان فاخرة\nمناسب لكل الأوقات\nألوان أنيقة وعصرية',
      images: [],
      colors: [
        { id: 'c-black', labelAr: 'أسود', hex: '#000000', images: [] }
      ],
      sizes: defaultSizes,
      hasSizeChart: true,
      videoUrl: '',
      sizeChart: buildEditableSizeChart(defaultSizes),
    });
    setIsAddProductOpen(true);
  };

  const handleOpenEditProduct = (p: any) => {
    setIsEditing(true);
    let allImgs: string[] = [];
    if (p.colors && p.colors.length > 0) {
      p.colors.forEach((c: any) => {
        if (Array.isArray(c.images)) {
          c.images.forEach((img: string) => {
            if (img && !allImgs.includes(img)) allImgs.push(img);
          });
        }
      });
    }
    if (Array.isArray(p.images)) {
      p.images.forEach((img: string) => {
        if (img && !allImgs.includes(img)) allImgs.push(img);
      });
    }
    if (allImgs.length === 0 && p.image) {
      allImgs = [p.image];
    }

    const loadedSizes: string[] = Array.isArray(p.sizes) ? p.sizes : [];

    setNewProduct({
      id: p.id || '',
      nameAr: p.name?.ar || '',
      nameEn: p.name?.en || '',
      price: p.price ?? 650,
      shipping: p.shipping ?? 50,
      featuresAr: Array.isArray(p.features?.ar) 
        ? p.features.ar.join('\n') 
        : (typeof p.featuresAr === 'string' ? p.featuresAr : 'خامة كتان فاخرة\nمناسب لكل الأوقات'),
      images: allImgs,
      colors: p.colors && p.colors.length > 0 
        ? p.colors.map((c: any, idx: number) => {
            const cImgs = Array.isArray(c.images) ? c.images.filter(Boolean) : [];
            // If an older multi-color product copied all images to every color, show it unbound so user can cleanly click 1 photo
            const isLegacyAllCopy = p.colors.length > 1 && allImgs.length > 1 && cImgs.length === allImgs.length;
            return {
              id: c.id || `c-${idx}`,
              labelAr: c.label?.ar || c.labelAr || 'لون',
              hex: c.hex || '#000000',
              images: isLegacyAllCopy ? [] : cImgs.slice(0, 1),
              femaleImages: Array.isArray(c.femaleImages) ? c.femaleImages.filter(Boolean) : undefined,
            };
          }) 
        : [{ id: 'c-black', labelAr: 'أسود', hex: '#000000', images: allImgs.slice(0, 1) }],
      sizes: loadedSizes,
      hasSizeChart: p.hasSizeChart !== false && (!!p.sizeChart || p.hasSizeChart === true),
      videoUrl: p.videoUrl || '',
      sizeChart: buildEditableSizeChart(loadedSizes, p.sizeChart),
    });
    setIsAddProductOpen(true);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProduct.nameAr) {
      alert("يرجى كتابة اسم المنتج بالعربي");
      return;
    }

    if (newProduct.images.length === 0) {
      alert("يرجى إضافة صورة واحدة على الأقل للمنتج (عبر الرفع أو الرابط)");
      return;
    }

    const slug = newProduct.id.trim() || `prod-${Date.now().toString().slice(-6)}`;
    const featuresList = newProduct.featuresAr
      .split('\n')
      .map(f => f.trim())
      .filter(Boolean);

    const finalColors = newProduct.colors.map((c, i) => ({
      id: c.id || `color-${i}`,
      label: { ar: c.labelAr, en: c.labelAr },
      hex: c.hex,
      images: c.images && c.images.length > 0 ? c.images : newProduct.images,
      ...(c.femaleImages && c.femaleImages.length > 0 ? { femaleImages: c.femaleImages } : {}),
    }));

    const finalSizes = Array.isArray(newProduct.sizes) ? newProduct.sizes : [];

    let finalSizeChart: Record<string, any> | undefined = undefined;
    if (newProduct.hasSizeChart && finalSizes.length > 0) {
      finalSizeChart = {};
      for (const s of finalSizes) {
        const row = newProduct.sizeChart?.[s] || DEFAULT_SIZE_CHART[s] || {
          shirtWidth: '',
          shirtLength: '',
          sleeve: '',
          pantsLength: '',
          weight: '',
        };
        finalSizeChart[s] = {
          ...(row.shirtWidth?.trim() ? { shirtWidth: row.shirtWidth.trim() } : {}),
          ...(row.shirtLength?.trim() ? { shirtLength: row.shirtLength.trim() } : {}),
          ...(row.sleeve?.trim() ? { sleeve: row.sleeve.trim() } : {}),
          ...(row.pantsLength?.trim() ? { pantsLength: row.pantsLength.trim() } : {}),
          ...(row.weight?.trim() ? { weight: row.weight.trim() } : {}),
        };
      }
    }

    const productPayload = {
      id: slug,
      name: {
        ar: newProduct.nameAr,
        en: newProduct.nameEn || newProduct.nameAr,
      },
      price: Number(newProduct.price) || 650,
      shipping: Number(newProduct.shipping) || 50,
      videoUrl: newProduct.videoUrl.trim() || undefined,
      hasSizeChart: newProduct.hasSizeChart && finalSizes.length > 0,
      images: newProduct.images,
      features: {
        ar: featuresList.length > 0 ? featuresList : ['خامة عالية الجودة', 'تصميم عصري'],
        en: ['Premium Quality', 'Modern Design']
      },
      colors: finalColors,
      sizes: finalSizes,
      sizeChart: finalSizeChart
    };

    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product: productPayload })
      });
      const data = await res.json();
      if (data.success || res.ok) {
        setIsAddProductOpen(false);
        setProductSuccessMsg(
          isEditing 
            ? `تم تعديل وتحديث المنتج "${newProduct.nameAr}" بنجاح!` 
            : `تمت إضافة ونشر المنتج "${newProduct.nameAr}" بنجاح!`
        );
        setTimeout(() => setProductSuccessMsg(''), 5000);
        fetchProducts();
        setIsEditing(false);
        // Reset form
        const resetSizes = ['M', 'L', 'XL', '2XL', '3XL', '4XL'];
        setNewProduct({
          id: '',
          nameAr: '',
          nameEn: '',
          price: 650,
          shipping: 50,
          featuresAr: 'خامة كتان فاخرة\nمناسب لكل الأوقات\nألوان أنيقة وعصرية',
          images: [],
          colors: [
            { id: 'c-black', labelAr: 'أسود', hex: '#000000', images: [] }
          ],
          sizes: resetSizes,
          hasSizeChart: true,
          videoUrl: '',
          sizeChart: buildEditableSizeChart(resetSizes),
        });
      } else {
        alert("فشل في حفظ المنتج: " + (data.error || "خطأ غير معروف"));
      }
    } catch (err) {
      console.error("Error creating/editing product:", err);
      alert(isEditing ? "حدث خطأ أثناء تعديل المنتج" : "حدث خطأ أثناء إضافة المنتج");
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!confirm(`هل أنت متأكد من رغبتك في حذف المنتج: "${name}"؟`)) {
      return;
    }
    try {
      const res = await fetch(`/api/products?id=${encodeURIComponent(id)}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (data.success || res.ok) {
        fetchProducts();
      } else {
        alert(data.error || "فشل حذف المنتج");
      }
    } catch (err) {
      console.error("Error deleting product:", err);
      alert("حدث خطأ أثناء الحذف");
    }
  };

  const todayStr = useMemo(() => getCairoDateString(0), []);
  const yesterdayStr = useMemo(() => getCairoDateString(-1), []);

  // Count phone occurrences to warn about duplicate orders
  const phoneCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of orders) {
      const p = formatEgyptianPhone(o['رقم الهاتف']);
      if (p) map.set(p, (map.get(p) || 0) + 1);
    }
    return map;
  }, [orders]);

  // Group orders by product so user can separate products with 1 click
  const productTabs = useMemo(() => {
    const counts = new Map<string, number>();
    for (const o of orders) {
      const pName = extractOrderProductName(o, products);
      counts.set(pName, (counts.get(pName) || 0) + 1);
    }
    const sorted = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count }));
    return [{ name: 'All', count: orders.length }, ...sorted];
  }, [orders, products]);

  // Get unique dates for filter
  const uniqueDates = useMemo(() => {
    const dates = orders.map(o => {
      const dateTime = o['التاريخ والوقت'] || '';
      return dateTime.split(' ')[0];
    }).filter(d => d);
    return Array.from(new Set(dates));
  }, [orders]);

  // Filter orders by product, status, date, and search query
  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      // Product Match
      if (filterProduct !== 'All') {
        const orderProd = extractOrderProductName(o, products);
        if (orderProd !== filterProduct) return false;
      }

      // Status Match
      if (filterStatus !== 'All') {
        const st = o['الحالة'] || 'New';
        if (st !== filterStatus) return false;
      }

      // Date Match
      const dateTime = o['التاريخ والوقت'] || '';
      const dateMatch = filterDate === 'All' || dateTime.startsWith(filterDate);
      if (!dateMatch) return false;

      // Search Match (Name, Phone with or without 0, Governorate, Address, Items)
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const nameMatch = String(o['اسم العميل'] || '').toLowerCase().includes(q);
        const rawPhone = String(o['رقم الهاتف'] || '').toLowerCase();
        const fmtPhone = formatEgyptianPhone(o['رقم الهاتف']).toLowerCase();
        const govMatch = String(o['المحافظة'] || '').toLowerCase().includes(q);
        const addrMatch = getOrderAddress(o).toLowerCase().includes(q);
        const itemsMatch = String(o['المنتجات'] || '').toLowerCase().includes(q);
        if (!nameMatch && !rawPhone.includes(q) && !fmtPhone.includes(q) && !govMatch && !addrMatch && !itemsMatch) {
          return false;
        }
      }

      return true;
    });
  }, [orders, products, filterProduct, filterStatus, filterDate, searchQuery]);

  // Filtered sales revenue (excludes Cancelled orders)
  const filteredRevenue = useMemo(() => {
    return filteredOrders.reduce((sum, o) => {
      if (o['الحالة'] === 'Cancelled') return sum;
      const val = Number(String(getOrderTotal(o)).replace(/[^0-9.]/g, '')) || 0;
      return sum + val;
    }, 0);
  }, [filteredOrders]);

  // Build filtered Excel download URL
  const exportUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (filterDate !== 'All') params.set('date', filterDate);
    if (filterStatus !== 'All') params.set('status', filterStatus);
    if (filterProduct !== 'All') params.set('product', filterProduct);
    if (searchQuery.trim()) params.set('search', searchQuery.trim());
    const qs = params.toString();
    return `/api/orders/export${qs ? `?${qs}` : ''}`;
  }, [filterDate, filterStatus, filterProduct, searchQuery]);

  const markAllProcessed = () => {
    const newOrderIds = filteredOrders.filter(o => o['الحالة'] === 'New').map(o => o['رقم الطلب']);
    if (newOrderIds.length > 0) {
      updateStatus(newOrderIds, 'Processed');
    }
  };

  const handleQuickCopy = (order: any) => {
    navigator.clipboard.writeText(buildOrderCopyText(order));
    const id = order['رقم الطلب'];
    setCopiedRowId(id);
    setTimeout(() => {
      setCopiedRowId(prev => (prev === id ? null : prev));
    }, 1800);
  };

  if (!isAuthenticated) {
    return (
      <div className={styles.loginContainer} dir="rtl">
        <div className={styles.loginCard}>
          <h2>لوحة تحكم المتجر</h2>
          <form onSubmit={handleLogin}>
            <input 
              type="password" 
              placeholder="أدخل كلمة المرور" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={styles.loginInput}
            />
            <button type="submit" className={styles.loginBtn}>تسجيل الدخول</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.wrapper}>
        
        {/* Navigation Tabs */}
        <div className={styles.tabsNav}>
          <button 
            className={`${styles.tabBtn} ${activeTab === 'orders' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('orders')}
          >
            <span>📦</span> الطلبات الواردة ({orders.length})
          </button>
          <button 
            className={`${styles.tabBtn} ${activeTab === 'products' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('products')}
          >
            <span>🏷️</span> إدارة المنتجات ({products.length})
          </button>
          <button 
            className={`${styles.tabBtn} ${activeTab === 'settings' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            <span>⚙️</span> إعدادات البيكسل والتتبع
          </button>
          <div style={{ marginInlineStart: 'auto', display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <Link
              href="/ar"
              target="_blank"
              className={styles.exportBtn}
              style={{ padding: '8px 14px', fontSize: '13px', borderRadius: '8px' }}
              title="فتح الصفحة الرئيسية للمتجر"
            >
              🌐 فتح الموقع
            </Link>
            <button
              type="button"
              onClick={() => { fetchOrders(); fetchProducts(); }}
              className={styles.secondaryBtn}
              title="تحديث البيانات"
            >
              🔄 تحديث
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className={styles.deleteProductBtn}
              title="تسجيل الخروج"
            >
              خروج
            </button>
          </div>
        </div>

        {/* Success Notifications */}
        {productSuccessMsg && (
          <div className={styles.successBanner}>
            <span>✓</span> {productSuccessMsg}
          </div>
        )}

        {/* TAB 1: ORDERS */}
        {activeTab === 'orders' && (
          <>
            <div className={styles.header}>
              <div className={styles.headerLeft}>
                <h1 className={styles.title}>الطلبات الواردة</h1>

                <div className={styles.filterGroup}>
                  <input
                    type="text"
                    placeholder="بحث بالاسم، الموبايل، المحافظة..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className={styles.searchInput}
                  />
                  <select 
                    value={filterDate} 
                    onChange={(e) => setFilterDate(e.target.value)}
                    className={styles.dateFilter}
                  >
                    <option value="All">كل التواريخ</option>
                    {uniqueDates.map(date => (
                      <option key={date} value={date}>{date}</option>
                    ))}
                  </select>
                </div>

                {filteredOrders.some(o => o['الحالة'] === 'New') && (
                  <button onClick={markAllProcessed} className={styles.secondaryBtn}>
                    تحديد الظاهر كـ تم الشحن ✓
                  </button>
                )}
              </div>

              <a href={exportUrl} className={styles.exportBtn} download>
                <span>📥</span> تحميل إكسيل ({filteredOrders.length})
              </a>
            </div>

            {/* Product Separation Bar */}
            <div className={styles.productFilterSection}>
              <span className={styles.filterRowLabel}>🏷️ فصل حسب المنتج:</span>
              <div className={styles.pillRow}>
                {productTabs.map(tab => (
                  <button
                    key={tab.name}
                    type="button"
                    onClick={() => setFilterProduct(tab.name)}
                    className={`${styles.filterPill} ${filterProduct === tab.name ? styles.filterPillActive : ''}`}
                  >
                    <span>{tab.name === 'All' ? 'كل المنتجات' : tab.name}</span>
                    <span className={styles.pillCount}>{tab.count}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Status + Quick Date Row */}
            <div className={styles.quickFiltersBar}>
              <div className={styles.pillRow}>
                <span className={styles.filterRowLabel}>📌 الحالة:</span>
                {[
                  { id: 'All', label: 'الكل' },
                  { id: 'New', label: '🔵 جديد' },
                  { id: 'Confirmed', label: '🟡 تم التأكيد' },
                  { id: 'Processed', label: '🟢 تم الشحن' },
                  { id: 'Cancelled', label: '🔴 ملغي' },
                ].map(st => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setFilterStatus(st.id)}
                    className={`${styles.statusPill} ${filterStatus === st.id ? styles.statusPillActive : ''}`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              <div className={styles.pillRow}>
                <span className={styles.filterRowLabel}>📅 سريع:</span>
                <button
                  type="button"
                  onClick={() => setFilterDate('All')}
                  className={`${styles.statusPill} ${filterDate === 'All' ? styles.statusPillActive : ''}`}
                >
                  الكل
                </button>
                <button
                  type="button"
                  onClick={() => setFilterDate(todayStr)}
                  className={`${styles.statusPill} ${filterDate === todayStr ? styles.statusPillActive : ''}`}
                >
                  اليوم
                </button>
                <button
                  type="button"
                  onClick={() => setFilterDate(yesterdayStr)}
                  className={`${styles.statusPill} ${filterDate === yesterdayStr ? styles.statusPillActive : ''}`}
                >
                  أمس
                </button>
              </div>
            </div>

            <div className={styles.statsContainer}>
              <div className={styles.statCard} onClick={() => setFilterStatus('All')} style={{ cursor: 'pointer' }}>
                <span className={styles.statLabel}>الطلبات المعروضة</span>
                <span className={styles.statValue}>{filteredOrders.length}</span>
              </div>
              <div className={`${styles.statCard} ${styles.new}`} onClick={() => setFilterStatus('New')} style={{ cursor: 'pointer' }}>
                <span className={styles.statLabel}>طلبات جديدة</span>
                <span className={styles.statValue}>{filteredOrders.filter(o => o['الحالة'] === 'New').length}</span>
              </div>
              <div className={`${styles.statCard} ${styles.processed}`} onClick={() => setFilterStatus('Processed')} style={{ cursor: 'pointer' }}>
                <span className={styles.statLabel}>تم التأكيد / الشحن</span>
                <span className={styles.statValue}>
                  {filteredOrders.filter(o => o['الحالة'] === 'Processed' || o['الحالة'] === 'Confirmed').length}
                </span>
              </div>
              <div className={`${styles.statCard} ${styles.revenueCard}`}>
                <span className={styles.statLabel}>إجمالي المبيعات (بدون الملغي)</span>
                <span className={styles.statValue}>{filteredRevenue.toLocaleString('en-US')} ج</span>
              </div>
            </div>

            {loading ? (
              <div className={styles.loading}>جاري جلب الطلبات...</div>
            ) : filteredOrders.length === 0 ? (
              <div className={styles.emptyState}>لا توجد طلبات مطابقة للفلاتر المختارة.</div>
            ) : (
              <>
                {/* Desktop Table View (>= 961px) */}
                <div className={styles.tableResponsive}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>الحالة</th>
                        <th>التاريخ والوقت</th>
                        <th>العميل والموبايل</th>
                        <th>العنوان</th>
                        <th>المنتج والتفاصيل</th>
                        <th>الأسعار والشحن</th>
                        <th>إجراءات سريعة</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOrders.map((order, idx) => {
                        const status = order['الحالة'] || 'New';
                        const isNew = status === 'New';
                        const phone = formatEgyptianPhone(order['رقم الهاتف']);
                        const dupCount = phone ? (phoneCounts.get(phone) || 0) : 0;
                        const address = getOrderAddress(order);
                        const prodTotal = getOrderProductsTotal(order);
                        const shipping = getOrderShipping(order);
                        const total = getOrderTotal(order);
                        const isRowCopied = copiedRowId === order['رقم الطلب'];
                        const prodCategory = extractOrderProductName(order, products);

                        return (
                          <tr key={order['رقم الطلب'] || idx} className={isNew ? styles.newRow : ''}>
                            <td>
                              <select
                                value={status}
                                onChange={(e) => updateStatus([order['رقم الطلب']], e.target.value)}
                                className={`${styles.statusSelect} ${styles[status.toLowerCase()] || ''}`}
                              >
                                <option value="New">🔵 جديد</option>
                                <option value="Confirmed">🟡 تم التأكيد</option>
                                <option value="Processed">🟢 تم الشحن</option>
                                <option value="Cancelled">🔴 ملغي</option>
                              </select>
                            </td>
                            <td className={styles.dateTimeCell}>
                              <div className={styles.dateText}>{(order['التاريخ والوقت'] || '').split(' ')[0]}</div>
                              <div className={styles.timeText}>{(order['التاريخ والوقت'] || '').split(' ')[1] || ''}</div>
                            </td>
                            <td>
                              <div className={styles.customerName}>{order['اسم العميل']}</div>
                              <div className={styles.customerPhone} dir="ltr">{phone || '-'}</div>
                              {dupCount >= 2 && (
                                <span className={styles.duplicateBadge} title={`هذا الرقم طلب ${dupCount} مرات`}>
                                  ⚠️ مكرر ({dupCount})
                                </span>
                              )}
                            </td>
                            <td className={styles.addressCell}>
                              <div className={styles.govTag}>{order['المحافظة']}</div>
                              <div className={styles.addressText}>{address || '-'}</div>
                              {order['ملاحظات'] && (
                                <div className={styles.orderNoteInline}>📝 {order['ملاحظات']}</div>
                              )}
                            </td>
                            <td className={styles.itemsCell}>
                              <span className={styles.productTag}>{prodCategory}</span>
                              <pre className={styles.preItems}>{order['المنتجات']}</pre>
                            </td>
                            <td className={styles.priceCell}>
                              <div>منتجات: <strong>{prodTotal ? `${prodTotal} ج` : '-'}</strong></div>
                              <div>شحن: <strong>{shipping ? `${shipping} ج` : '-'}</strong></div>
                              <div className={styles.totalPrice}>الإجمالي: {total ? `${total} ج` : '-'}</div>
                            </td>
                            <td>
                              <div className={styles.actionCell}>
                                {phone && (
                                  <a
                                    href={buildWhatsAppUrl(order)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={styles.whatsappBtn}
                                    title="تأكيد الطلب عبر واتساب"
                                  >
                                    💬 واتساب
                                  </a>
                                )}
                                <div className={styles.actionSubRow}>
                                  <button
                                    type="button"
                                    className={`${styles.quickCopyBtn} ${isRowCopied ? styles.quickCopyBtnDone : ''}`}
                                    style={{ flex: 1 }}
                                    title="نسخ تفاصيل الطلب فوراً"
                                    onClick={() => handleQuickCopy(order)}
                                  >
                                    {isRowCopied ? '✓ تم' : '📋 نسخ'}
                                  </button>
                                  <button 
                                    type="button"
                                    className={styles.iconBtn}
                                    title="عرض تفاصيل الطلب"
                                    onClick={() => {
                                      setViewOrder(order);
                                      setCopied(false);
                                    }}
                                  >
                                    👁️
                                  </button>
                                </div>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile & Tablet Card View (<= 960px — zero horizontal scroll!) */}
                <div className={styles.mobileOrdersList}>
                  {filteredOrders.map((order, idx) => {
                    const status = order['الحالة'] || 'New';
                    const isNew = status === 'New';
                    const phone = formatEgyptianPhone(order['رقم الهاتف']);
                    const dupCount = phone ? (phoneCounts.get(phone) || 0) : 0;
                    const address = getOrderAddress(order);
                    const prodTotal = getOrderProductsTotal(order);
                    const shipping = getOrderShipping(order);
                    const total = getOrderTotal(order);
                    const isRowCopied = copiedRowId === order['رقم الطلب'];
                    const prodCategory = extractOrderProductName(order, products);

                    return (
                      <div
                        key={`m-${order['رقم الطلب'] || idx}`}
                        className={`${styles.mobileOrderCard} ${isNew ? styles.mobileOrderCardNew : ''}`}
                      >
                        <div className={styles.mobileOrderTop}>
                          <select
                            value={status}
                            onChange={(e) => updateStatus([order['رقم الطلب']], e.target.value)}
                            className={`${styles.statusSelect} ${styles[status.toLowerCase()] || ''}`}
                          >
                            <option value="New">🔵 جديد</option>
                            <option value="Confirmed">🟡 تم التأكيد</option>
                            <option value="Processed">🟢 تم الشحن</option>
                            <option value="Cancelled">🔴 ملغي</option>
                          </select>
                          <div className={styles.mobileOrderDate}>
                            {order['التاريخ والوقت']}
                          </div>
                        </div>

                        <div className={styles.mobileOrderCustomer}>
                          <div>
                            <div className={styles.customerName}>{order['اسم العميل']}</div>
                            <div className={styles.customerPhone} dir="ltr">{phone || '-'}</div>
                          </div>
                          {dupCount >= 2 && (
                            <span className={styles.duplicateBadge}>⚠️ مكرر ({dupCount})</span>
                          )}
                        </div>

                        <div className={styles.mobileOrderAddress}>
                          <span className={styles.govTag}>{order['المحافظة']}</span>
                          <span className={styles.addressText}>{address || '-'}</span>
                          {order['ملاحظات'] && (
                            <div className={styles.orderNoteInline}>📝 {order['ملاحظات']}</div>
                          )}
                        </div>

                        <div className={styles.mobileOrderItems}>
                          <span className={styles.productTag}>{prodCategory}</span>
                          <pre className={styles.preItems}>{order['المنتجات']}</pre>
                        </div>

                        <div className={styles.mobileOrderPrices}>
                          <span>منتجات: <strong>{prodTotal ? `${prodTotal} ج` : '-'}</strong></span>
                          <span>شحن: <strong>{shipping ? `${shipping} ج` : '-'}</strong></span>
                          <span className={styles.totalPrice}>الإجمالي: {total ? `${total} ج` : '-'}</span>
                        </div>

                        <div className={styles.mobileOrderActions}>
                          {phone && (
                            <a
                              href={buildWhatsAppUrl(order)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={styles.whatsappBtn}
                              style={{ flex: 1, padding: '9px 10px' }}
                            >
                              💬 واتساب
                            </a>
                          )}
                          <button
                            type="button"
                            className={`${styles.quickCopyBtn} ${isRowCopied ? styles.quickCopyBtnDone : ''}`}
                            style={{ flex: 1, padding: '9px 10px' }}
                            onClick={() => handleQuickCopy(order)}
                          >
                            {isRowCopied ? '✓ تم النسخ' : '📋 نسخ'}
                          </button>
                          <button
                            type="button"
                            className={styles.iconBtn}
                            style={{ padding: '8px 12px' }}
                            onClick={() => {
                              setViewOrder(order);
                              setCopied(false);
                            }}
                          >
                            👁️
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </>
        )}

        {/* TAB 2: PRODUCTS */}
        {activeTab === 'products' && (
          <div>
            <div className={styles.productsHeader}>
              <div>
                <h1 className={styles.title}>إدارة المنتجات</h1>
                <p style={{ color: '#6c757d', fontSize: '14px', marginTop: '4px' }}>
                  يمكنك إضافة أي منتج جديد وسيتم إنشاء صفحة متكاملة له ورابط مخصص للإعلانات تلقائياً!
                </p>
              </div>
              <button 
                onClick={handleOpenAddProduct}
                className={styles.addProductBtn}
              >
                <span>+</span> إضافة منتج جديد
              </button>
            </div>

            {loadingProducts ? (
              <div className={styles.loading}>جاري جلب المنتجات...</div>
            ) : products.length === 0 ? (
              <div className={styles.emptyState}>لا توجد منتجات مسجلة حتى الآن.</div>
            ) : (
              <div className={styles.productGrid}>
                {products.map((p, idx) => {
                  const mainImg = p.colors?.[0]?.images?.[0] || '/images/black-suit.jpg';
                  return (
                    <div key={p.id || idx} className={styles.productCard}>
                      <div className={styles.productImageWrap}>
                        <img 
                          src={mainImg} 
                          alt={p.name?.ar || ''} 
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                        />
                      </div>
                      <div className={styles.productCardBody}>
                        <h3 className={styles.productCardTitle}>{p.name?.ar}</h3>
                        <div className={styles.productCardPrice}>{p.price} جنيه (+ {p.shipping || 50} شحن)</div>
                        
                        <div className={styles.productCardBadges}>
                          <span style={{ fontSize: '12px', fontWeight: 600, color: '#6c757d' }}>الألوان:</span>
                          {p.colors?.map((c: any, cIdx: number) => (
                            <span 
                              key={cIdx} 
                              className={styles.colorBadge} 
                              style={{ backgroundColor: c.hex }} 
                              title={c.label?.ar}
                            />
                          ))}
                          <span style={{ fontSize: '12px', fontWeight: 600, color: '#6c757d', marginRight: '8px' }}>المقاسات:</span>
                          <span className={styles.sizeBadge}>
                            {Array.isArray(p.sizes) && p.sizes.length > 0 ? p.sizes.join(' - ') : 'بدون مقاسات'}
                          </span>
                        </div>

                        <div className={styles.productCardActions}>
                          <Link 
                            href={`/ar/p/${p.id}`} 
                            target="_blank"
                            className={styles.viewProductLink}
                          >
                            👁️ فتح صفحة المنتج
                          </Link>
                          <button 
                            type="button"
                            onClick={() => handleOpenEditProduct(p)}
                            className={styles.editProductBtn}
                            title="تعديل تفاصيل أو صور أو أسعار المنتج"
                          >
                            ✏️ تعديل
                          </button>
                          {products.length > 1 && (
                            <button 
                              onClick={() => handleDeleteProduct(p.id, p.name?.ar)}
                              className={styles.deleteProductBtn}
                              title="حذف المنتج"
                            >
                              🗑️ حذف
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: SETTINGS & PIXELS */}
        {activeTab === 'settings' && (
          <div className={styles.settingsCard}>
            <h2 className={styles.settingsTitle}>إعدادات بيكسل منصات الإعلانات</h2>
            <p className={styles.settingsSubtitle}>
              ضع معرّف البيكسل (Pixel ID) الخاص بالحساب الإعلاني، أو انسخ الرابط كاملاً وسيقوم النظام باستخراجه تلقائياً. بمجرد الحفظ، سيبدأ المتجر فوراً بتتبع الزوار وطلبات الشراء!
            </p>

            {settingsSavedMsg && (
              <div className={styles.successBanner}>
                {settingsSavedMsg}
              </div>
            )}

            <form onSubmit={handleSaveSettings}>
              {/* Facebook Pixel */}
              <div className={styles.settingField}>
                <label className={styles.settingLabel}>
                  <span>🔵</span> Facebook Pixel ID / Dataset ID
                </label>
                <input 
                  type="text" 
                  value={settings.fbPixelId}
                  onChange={(e) => {
                    const extracted = extractPixelId(e.target.value);
                    setSettings({ ...settings, fbPixelId: extracted });
                  }}
                  placeholder="مثال: 1726555298615011"
                  className={styles.settingInput}
                />
                <p className={styles.settingHelp}>
                  الرقم النشط حالياً: <strong>{settings.fbPixelId || 'لم يتم الضبط'}</strong>
                </p>
              </div>

              {/* TikTok Pixel */}
              <div className={styles.settingField}>
                <label className={styles.settingLabel}>
                  <span>⚫</span> TikTok Pixel ID
                </label>
                <input 
                  type="text" 
                  value={settings.tiktokPixelId}
                  onChange={(e) => setSettings({ ...settings, tiktokPixelId: e.target.value.trim() })}
                  placeholder="مثال: D9INTRJC77U820ARL2J0"
                  className={styles.settingInput}
                />
                <p className={styles.settingHelp}>
                  الرقم النشط حالياً: <strong>{settings.tiktokPixelId || 'لم يتم الضبط'}</strong>
                </p>
              </div>

              {/* Snapchat Pixel */}
              <div className={styles.settingField}>
                <label className={styles.settingLabel}>
                  <span>🟡</span> Snapchat Pixel ID (اختياري)
                </label>
                <input 
                  type="text" 
                  value={settings.snapPixelId}
                  onChange={(e) => setSettings({ ...settings, snapPixelId: e.target.value.trim() })}
                  placeholder="مثال: 12345678-abcd-..."
                  className={styles.settingInput}
                />
              </div>

              <button 
                type="submit" 
                disabled={savingSettings}
                className={styles.saveSettingsBtn}
              >
                {savingSettings ? 'جاري الحفظ والربط...' : 'حفظ الإعدادات وتفعيل البيكسل الآن ✓'}
              </button>
            </form>
          </div>
        )}

      </div>

      {/* Modal: Add New Product */}
      {isAddProductOpen && (
        <div className={styles.formModalOverlay}>
          <div className={styles.formModalContent}>
            <div className={styles.formModalHeader}>
              <h2 style={{ fontSize: '18px', fontWeight: 800 }}>
                {isEditing ? `✏️ تعديل المنتج: ${newProduct.nameAr || ''}` : 'إضافة منتج جديد للمتجر'}
              </h2>
              <button 
                className={styles.closeModalBtn}
                onClick={() => setIsAddProductOpen(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateProduct}>
              <div className={styles.formGrid}>
                
                {/* 1. Basic Info */}
                <div className={styles.formGroup}>
                  <label>اسم المنتج بالعربي *</label>
                  <input 
                    type="text" 
                    required
                    placeholder="مثال: طقم كتان كلاسيك"
                    value={newProduct.nameAr}
                    onChange={(e) => {
                      const name = e.target.value;
                      setNewProduct(prev => ({
                        ...prev,
                        nameAr: name,
                        id: prev.id ? prev.id : `prod-${Date.now().toString().slice(-6)}`
                      }));
                    }}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label>معرف الرابط (Slug) *</label>
                  <input 
                    type="text" 
                    required
                    disabled={isEditing}
                    style={isEditing ? { opacity: 0.7, cursor: 'not-allowed', background: '#f1f3f5' } : {}}
                    placeholder="مثال: classic-suit"
                    value={newProduct.id}
                    onChange={(e) => setNewProduct({ ...newProduct, id: e.target.value.toLowerCase().replace(/\s+/g, '-') })}
                  />
                  <p style={{ fontSize: '11px', color: '#6c757d', marginTop: '4px' }}>
                    {isEditing 
                      ? '🔒 معرف الرابط ثابت أثناء التعديل لضمان عدم توقف روابط الإعلانات المنشورة.' 
                      : '💡 هو الكلمة بالإنجليزية في رابط المنتج. يُكتب تلقائياً، ويمكنك تركه كما هو!'}
                  </p>
                </div>

                <div className={styles.formGroup}>
                  <label>السعر (جنيه) *</label>
                  <input 
                    type="number" 
                    required
                    value={newProduct.price}
                    onChange={(e) => setNewProduct({ ...newProduct, price: Number(e.target.value) })}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label>سعر الشحن (جنيه) *</label>
                  <input 
                    type="number" 
                    required
                    value={newProduct.shipping}
                    onChange={(e) => setNewProduct({ ...newProduct, shipping: Number(e.target.value) })}
                  />
                </div>

                {/* 2. Multiple Images Upload */}
                <div className={styles.formGroupFull}>
                  <label style={{ fontSize: '14px', fontWeight: 800 }}>صور المنتج (يمكنك رفع أكثر من صورة) *</label>
                  
                  {/* File upload from device */}
                  <div 
                    className={styles.uploadDropzone}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      accept="image/*" 
                      multiple
                      style={{ display: 'none' }} 
                      onChange={handleImageUpload}
                    />
                    {uploading ? (
                      <div className={styles.uploadLoading}>⏳ جاري رفع وضغط الصور من جهازك، ثواني...</div>
                    ) : (
                      <>
                        <div style={{ fontSize: '28px' }}>📷</div>
                        <div style={{ fontWeight: 700, fontSize: '14px', color: '#115e34' }}>
                          اضغط هنا لرفع صور من جهازك (كمبيوتر أو موبايل)
                        </div>
                        <div style={{ fontSize: '12px', color: '#6c757d' }}>
                          يمكنك اختيار أكثر من صورة معاً (JPG, PNG, WebP)
                        </div>
                      </>
                    )}
                  </div>

                  {/* Uploaded Images Gallery */}
                  {newProduct.images.length > 0 && (
                    <div style={{ marginTop: '10px' }}>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: '#495057' }}>
                        الصور المرفوعة للمنتج ({newProduct.images.length}):
                      </span>
                      <div className={styles.imagesList}>
                        {newProduct.images.map((imgUrl, imgIdx) => (
                          <div key={imgIdx} className={styles.imageItemThumb}>
                            <img src={imgUrl} alt="صورة المنتج" />
                            <button 
                              type="button"
                              className={styles.removeImageBtn}
                              onClick={() => removeImage(imgIdx)}
                              title="حذف الصورة"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Manual URL option */}
                  <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                    <input 
                      type="text" 
                      placeholder="أو أضف رابط صورة مباشر واضغط إضافة..."
                      value={manualImageUrl}
                      onChange={(e) => setManualImageUrl(e.target.value)}
                    />
                    <button 
                      type="button" 
                      className={styles.secondaryBtn} 
                      onClick={addManualImage}
                      style={{ whiteSpace: 'nowrap' }}
                    >
                      + إضافة
                    </button>
                  </div>
                </div>

                {/* 3. Colors List with Image Binding */}
                <div className={styles.formGroupFull}>
                  <label style={{ fontSize: '14px', fontWeight: 800 }}>
                    ألوان المنتج وربط كل لون بصورته
                  </label>
                  <p style={{ fontSize: '12px', color: '#6c757d', margin: '0 0 8px' }}>
                    💡 اضغط على الصورة أسفل كل لون لربطها به — وعندما يضغط العميل على اللون في الموقع ستظهر له صورته مباشرة!
                  </p>
                  <div className={styles.colorsContainer}>
                    {newProduct.colors.map((color, colorIdx) => (
                      <div key={color.id || colorIdx} className={styles.colorCard}>
                        <div className={styles.colorRow}>
                          <input 
                            type="color" 
                            value={color.hex}
                            onChange={(e) => updateColor(colorIdx, 'hex', e.target.value)}
                            style={{ width: '40px', height: '36px', padding: '0', cursor: 'pointer', border: 'none', background: 'transparent' }}
                          />
                          <input 
                            type="text" 
                            placeholder="اسم اللون (مثال: أسود، بيج، أبيض)"
                            value={color.labelAr}
                            onChange={(e) => updateColor(colorIdx, 'labelAr', e.target.value)}
                          />
                          {newProduct.colors.length > 1 && (
                            <button 
                              type="button" 
                              className={styles.removeColorBtn}
                              onClick={() => removeColor(colorIdx)}
                            >
                              حذف اللون
                            </button>
                          )}
                        </div>

                        {/* Bind image to this specific color */}
                        <div className={styles.colorBindSection}>
                          <div className={styles.colorBindHeader}>
                            <span>
                              🖼️ صورة لون &quot;{color.labelAr || 'اللون'}&quot;
                              {color.images.length > 0 ? ' (✓ مرتبطة بصورة)' : ' (اضغط على صورة واحدة لربطها)'}
                            </span>
                            <label className={styles.colorUploadBtn}>
                              <span>+ رفع صورة لهذا اللون</span>
                              <input
                                type="file"
                                accept="image/*"
                                style={{ display: 'none' }}
                                onChange={(e) => handleColorImageUpload(colorIdx, e)}
                              />
                            </label>
                          </div>

                          {newProduct.images.length === 0 ? (
                            <div style={{ fontSize: '11px', color: '#868e96' }}>
                              ارفع صور المنتج بالأعلى أو اضغط &quot;+ رفع صورة لهذا اللون&quot; لربط صورة مباشرة.
                            </div>
                          ) : (
                            <div className={styles.colorImagePicker}>
                              {newProduct.images.map((imgUrl, imgIdx) => {
                                const isSelected = color.images[0] === imgUrl;
                                return (
                                  <button
                                    key={`${color.id}-img-${imgIdx}`}
                                    type="button"
                                    onClick={() => selectColorImage(colorIdx, imgUrl)}
                                    className={`${styles.colorImageOption} ${isSelected ? styles.colorImageOptionSelected : ''}`}
                                    title={isSelected ? 'هذه هي الصورة المرتبطة بهذا اللون' : 'اضغط لربط هذه الصورة بهذا اللون'}
                                  >
                                    <img src={imgUrl} alt="" />
                                    {isSelected && (
                                      <span className={styles.colorImageBadge}>
                                        ✓ صورة اللون
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                    <button 
                      type="button" 
                      className={styles.addColorBtn}
                      onClick={addColor}
                    >
                      + إضافة لون آخر للمنتج
                    </button>
                  </div>
                </div>

                {/* 4. Sizes Selection */}
                <div className={styles.formGroupFull}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '6px' }}>
                    <label style={{ fontSize: '14px', fontWeight: 800, margin: 0 }}>
                      المقاسات المتوفرة (اختياري — اتركها فارغة لو المنتج بدون مقاسات)
                    </label>
                    {newProduct.sizes.length > 0 && (
                      <button
                        type="button"
                        className={styles.removeColorBtn}
                        onClick={() => setNewProduct(prev => ({ ...prev, sizes: [], hasSizeChart: false }))}
                      >
                        ✕ إلغاء كل المقاسات (بدون مقاسات)
                      </button>
                    )}
                  </div>
                  <div className={styles.sizeChips}>
                    {sizePresets.map((s) => {
                      const isSelected = newProduct.sizes.includes(s);
                      return (
                        <button
                          key={s}
                          type="button"
                          className={`${styles.sizeChip} ${isSelected ? styles.sizeChipActive : ''}`}
                          onClick={() => toggleSize(s)}
                        >
                          {isSelected ? `✓ ${s}` : s}
                        </button>
                      );
                    })}
                    {/* Show custom sizes so they can be seen & toggled off */}
                    {newProduct.sizes
                      .filter((s) => !sizePresets.includes(s))
                      .map((customS) => (
                        <button
                          key={customS}
                          type="button"
                          className={`${styles.sizeChip} ${styles.sizeChipActive}`}
                          onClick={() => toggleSize(customS)}
                          title="اضغط لحذف المقاس"
                        >
                          ✓ {customS} ✕
                        </button>
                      ))}
                  </div>
                  {/* Custom size input */}
                  <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                    <input 
                      type="text" 
                      placeholder="أو اكتب مقاس مخصص (مثال: ون سايز أو Free Size أو 38)..."
                      value={customSizeInput}
                      onChange={(e) => setCustomSizeInput(e.target.value)}
                    />
                    <button 
                      type="button" 
                      className={styles.secondaryBtn}
                      onClick={addCustomSize}
                      style={{ whiteSpace: 'nowrap' }}
                    >
                      + إضافة مقاس
                    </button>
                  </div>
                </div>

                {/* 5. Size Chart Toggle & Live Editor */}
                <div className={styles.formGroupFull}>
                  <label className={styles.toggleBox}>
                    <input 
                      type="checkbox" 
                      checked={newProduct.hasSizeChart}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setNewProduct(prev => ({
                          ...prev,
                          hasSizeChart: checked,
                          sizeChart: checked ? buildEditableSizeChart(prev.sizes, prev.sizeChart) : prev.sizeChart,
                        }));
                      }}
                    />
                    <div>
                      <strong style={{ display: 'block', fontSize: '14px' }}>تفعيل وتعديل جدول المقاسات والأوزان لهذا المنتج</strong>
                      <span style={{ fontSize: '12px', color: '#6c757d' }}>
                        {newProduct.hasSizeChart 
                          ? '✓ مفعّل: يمكنك تعديل الأوزان والمقاسات لكل مقاس من الجدول بالأسفل.' 
                          : '✕ معطّل: لن يظهر زر جدول المقاسات للعميل.'}
                      </span>
                    </div>
                  </label>

                  {newProduct.hasSizeChart && newProduct.sizes.length > 0 && (
                    <div className={styles.sizeChartEditor}>
                      <div className={styles.sizeChartEditorHeader}>
                        <span style={{ fontSize: '13px', fontWeight: 800, color: '#212529' }}>
                          📏 تعديل جدول المقاسات (اترك أي خانة غير مطلوبة فارغة ولن تظهر للعميل)
                        </span>
                        <button
                          type="button"
                          className={styles.secondaryBtn}
                          onClick={clearSizeChartValues}
                          style={{ fontSize: '11px', padding: '4px 10px' }}
                        >
                          🧹 مسح كل القيم
                        </button>
                      </div>

                      <div className={styles.sizeChartTableWrap}>
                        <table className={styles.sizeChartTable}>
                          <thead>
                            <tr>
                              <th>المقاس</th>
                              <th style={{ minWidth: '150px' }}>الوزن المناسب</th>
                              <th>العرض (سم)</th>
                              <th>الطول (سم)</th>
                              <th>طول الكم (سم)</th>
                              <th>طول البنطلون (سم)</th>
                            </tr>
                          </thead>
                          <tbody>
                            {newProduct.sizes.map((size) => {
                              const row = newProduct.sizeChart?.[size] || {
                                shirtWidth: '',
                                shirtLength: '',
                                sleeve: '',
                                pantsLength: '',
                                weight: '',
                              };
                              return (
                                <tr key={size}>
                                  <td>
                                    <span className={styles.sizeChartSizeTag}>{size}</span>
                                  </td>
                                  <td>
                                    <input
                                      type="text"
                                      placeholder="مثال: من 60 لـ 75 كيلو"
                                      value={row.weight}
                                      onChange={(e) => updateSizeChartCell(size, 'weight', e.target.value)}
                                    />
                                  </td>
                                  <td>
                                    <input
                                      type="text"
                                      placeholder="54"
                                      value={row.shirtWidth}
                                      onChange={(e) => updateSizeChartCell(size, 'shirtWidth', e.target.value)}
                                    />
                                  </td>
                                  <td>
                                    <input
                                      type="text"
                                      placeholder="70"
                                      value={row.shirtLength}
                                      onChange={(e) => updateSizeChartCell(size, 'shirtLength', e.target.value)}
                                    />
                                  </td>
                                  <td>
                                    <input
                                      type="text"
                                      placeholder="اختياري"
                                      value={row.sleeve || ''}
                                      onChange={(e) => updateSizeChartCell(size, 'sleeve', e.target.value)}
                                    />
                                  </td>
                                  <td>
                                    <input
                                      type="text"
                                      placeholder="اختياري"
                                      value={row.pantsLength}
                                      onChange={(e) => updateSizeChartCell(size, 'pantsLength', e.target.value)}
                                    />
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>

                {/* 6. Video Support */}
                <div className={styles.formGroupFull}>
                  <label>🎥 رابط فيديو للمنتج (اختياري - YouTube أو Reel أو فيديو مباشر)</label>
                  <input 
                    type="text" 
                    placeholder="مثال: https://www.youtube.com/watch?v=... أو رابط فيديو مباشر"
                    value={newProduct.videoUrl}
                    onChange={(e) => setNewProduct({ ...newProduct, videoUrl: e.target.value })}
                  />
                  <p style={{ fontSize: '11px', color: '#6c757d', marginTop: '4px' }}>
                    إذا كان لديك فيديو للمنتج على يوتيوب أو تيك توك، ضع الرابط هنا وسيظهر للعملاء في صفحة المنتج!
                  </p>
                </div>

                {/* 7. Features */}
                <div className={styles.formGroupFull}>
                  <label>مميزات المنتج (سطر لكل ميزة)</label>
                  <textarea 
                    rows={3}
                    value={newProduct.featuresAr}
                    onChange={(e) => setNewProduct({ ...newProduct, featuresAr: e.target.value })}
                  />
                </div>

              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '24px' }}>
                <button 
                  type="submit" 
                  className={styles.saveSettingsBtn}
                  style={{ background: '#115e34' }}
                >
                  {isEditing ? 'حفظ وتحديث بيانات المنتج ✓' : 'حفظ ونشر صفحة المنتج الآن ✓'}
                </button>
                <button 
                  type="button" 
                  className={styles.secondaryBtn}
                  onClick={() => setIsAddProductOpen(false)}
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Order Modal */}
      {viewOrder && (
        <div className={styles.modalOverlay} onClick={() => setViewOrder(null)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>تفاصيل الطلب: {viewOrder['رقم الطلب']}</h3>
              <button className={styles.closeBtn} onClick={() => setViewOrder(null)}>✕</button>
            </div>
            
            <div className={styles.modalBody}>
              <div className={styles.orderSummaryText}>
                {buildOrderCopyText(viewOrder)}
              </div>
            </div>

            <div className={styles.modalFooter} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              {formatEgyptianPhone(viewOrder['رقم الهاتف']) && (
                <a
                  href={buildWhatsAppUrl(viewOrder)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.whatsappBtn}
                  style={{ padding: '12px 18px', fontSize: '14px' }}
                >
                  💬 تأكيد الطلب على واتساب
                </a>
              )}
              <button 
                className={`${styles.copyBtn} ${copied ? styles.copiedBtn : ''}`}
                style={{ flex: 1 }}
                onClick={() => {
                  navigator.clipboard.writeText(buildOrderCopyText(viewOrder));
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
              >
                {copied ? 'تم النسخ بنجاح! ✓' : '📋 نسخ تفاصيل الطلب بالكامل'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
