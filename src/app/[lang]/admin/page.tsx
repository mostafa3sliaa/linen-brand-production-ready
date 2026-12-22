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

export default function AdminDashboard() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [activeTab, setActiveTab] = useState<'orders' | 'products' | 'settings'>('orders');

  // Orders State
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewOrder, setViewOrder] = useState<any | null>(null);
  const [copied, setCopied] = useState(false);
  const [filterDate, setFilterDate] = useState<string>('All');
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

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === '1234') {
      setIsAuthenticated(true);
      fetchOrders();
      fetchProducts();
      fetchSettings();
    } else {
      alert("كلمة المرور غير صحيحة");
    }
  };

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

  const updateStatus = async (orderIds: string[], status: string) => {
    try {
      const res = await fetch('/api/orders/status', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderIds, status })
      });
      if (res.ok) {
        setOrders(orders.map(o => 
          orderIds.includes(o['رقم الطلب']) ? { ...o, 'الحالة': status } : o
        ));
      }
    } catch (err) {
      console.error("Failed to update status", err);
    }
  };

  const markAllProcessed = () => {
    const newOrderIds = orders.filter(o => o['الحالة'] === 'New').map(o => o['رقم الطلب']);
    if (newOrderIds.length > 0) {
      updateStatus(newOrderIds, 'Processed');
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

    const loadedSizes: string[] = Array.isArray(p.sizes) && p.sizes.length > 0
      ? p.sizes
      : ['M', 'L', 'XL', '2XL', '3XL', '4XL'];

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

    const finalSizes = newProduct.sizes.length > 0 ? newProduct.sizes : ['M', 'L', 'XL', '2XL'];

    let finalSizeChart: Record<string, any> | undefined = undefined;
    if (newProduct.hasSizeChart) {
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
      hasSizeChart: newProduct.hasSizeChart,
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

  // Get unique dates for filter
  const uniqueDates = useMemo(() => {
    const dates = orders.map(o => {
      const dateTime = o['التاريخ والوقت'] || '';
      return dateTime.split(' ')[0]; // Extract just the DD/MM/YYYY part
    }).filter(d => d);
    return Array.from(new Set(dates));
  }, [orders]);

  // Filter orders by selected date and search query
  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      // Date Match
      const dateTime = o['التاريخ والوقت'] || '';
      const dateMatch = filterDate === 'All' || dateTime.startsWith(filterDate);
      
      // Search Match
      const searchLower = searchQuery.toLowerCase();
      const nameMatch = (o['اسم العميل'] || '').toLowerCase().includes(searchLower);
      const phoneMatch = (o['رقم الهاتف'] || '').includes(searchLower);
      const searchMatch = !searchQuery || nameMatch || phoneMatch;

      return dateMatch && searchMatch;
    });
  }, [orders, filterDate, searchQuery]);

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
            <span>📦</span> الطلبات الواردة ({filteredOrders.length})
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
                    placeholder="بحث بالاسم أو رقم الموبايل..."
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

                <button onClick={markAllProcessed} className={styles.secondaryBtn}>
                  تحديد الكل كـ مقروء ✓
                </button>
              </div>
              <a href={`/api/orders/export${filterDate !== 'All' ? `?date=${encodeURIComponent(filterDate)}` : ''}`} className={styles.exportBtn} download>
                <span>📥</span> تحميل ملف إكسيل
              </a>
            </div>

            <div className={styles.statsContainer}>
              <div className={styles.statCard}>
                <span className={styles.statLabel}>إجمالي الطلبات</span>
                <span className={styles.statValue}>{filteredOrders.length}</span>
              </div>
              <div className={`${styles.statCard} ${styles.new}`}>
                <span className={styles.statLabel}>الطلبات الجديدة</span>
                <span className={styles.statValue}>{filteredOrders.filter(o => o['الحالة'] === 'New').length}</span>
              </div>
              <div className={`${styles.statCard} ${styles.processed}`}>
                <span className={styles.statLabel}>تم التسليم (مقروء)</span>
                <span className={styles.statValue}>{filteredOrders.filter(o => o['الحالة'] === 'Processed').length}</span>
              </div>
            </div>

            {loading ? (
              <div className={styles.loading}>جاري جلب الطلبات...</div>
            ) : filteredOrders.length === 0 ? (
              <div className={styles.emptyState}>لا توجد طلبات مطابقة للبحث أو التاريخ.</div>
            ) : (
              <div className={styles.tableResponsive}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>الحالة</th>
                      <th>التاريخ والوقت</th>
                      <th>العميل والهاتف</th>
                      <th>العنوان</th>
                      <th>المنتج والمقاس</th>
                      <th>الأسعار والشحن</th>
                      <th>الإجراء</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((order, idx) => {
                      const isNew = order['الحالة'] === 'New';
                      return (
                        <tr key={idx} className={isNew ? styles.newRow : ''}>
                          <td>
                            <select
                              value={order['الحالة']}
                              onChange={(e) => updateStatus([order['رقم الطلب']], e.target.value)}
                              className={`${styles.statusSelect} ${styles[order['الحالة'].toLowerCase()]}`}
                            >
                              <option value="New">جديد</option>
                              <option value="Processed">تم</option>
                              <option value="Cancelled">ملغي</option>
                            </select>
                          </td>
                          <td className={styles.dateTimeCell}>
                            <div className={styles.dateText}>{(order['التاريخ والوقت'] || '').split(' ')[0]}</div>
                            <div className={styles.timeText}>{(order['التاريخ والوقت'] || '').split(' ')[1] || ''}</div>
                          </td>
                          <td>
                            <div className={styles.customerName}>{order['اسم العميل']}</div>
                            <div className={styles.customerPhone}>{order['رقم الهاتف']}</div>
                          </td>
                          <td className={styles.addressCell}>
                            <div className={styles.govTag}>{order['المحافظة']}</div>
                            <div className={styles.addressText}>{order['العنوان بالتفصيل']}</div>
                          </td>
                          <td className={styles.itemsCell}>
                            <pre className={styles.preItems}>{order['المنتجات']}</pre>
                          </td>
                          <td className={styles.priceCell}>
                            <div>منتجات: {order['سعر المنتجات'] ? `${order['سعر المنتجات']} ج` : '-'}</div>
                            <div>شحن: {order['الشحن'] ? `${order['الشحن']} ج` : '-'}</div>
                            <div className={styles.totalPrice}>الإجمالي: {order['الإجمالي الكلي'] ? `${order['الإجمالي الكلي']} ج` : '-'}</div>
                          </td>
                          <td>
                            <div className={styles.actionCell}>
                              <button 
                                className={styles.iconBtn}
                                title="عرض ونسخ تفاصيل الطلب"
                                onClick={() => {
                                  setViewOrder(order);
                                  setCopied(false);
                                }}
                              >
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                                  <circle cx="12" cy="12" r="3"></circle>
                                </svg>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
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
                          <span className={styles.sizeBadge}>{p.sizes?.join(' - ') || 'M إلى 6XL'}</span>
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
                  <label style={{ fontSize: '14px', fontWeight: 800 }}>المقاسات المتوفرة (اضغط لتحديد المقاس)</label>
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
                {`📦 تفاصيل الطلب (${viewOrder['رقم الطلب']}):
👤 العميل: ${viewOrder['اسم العميل']}
📞 الهاتف: ${viewOrder['رقم الهاتف']}
📍 المحافظة: ${viewOrder['المحافظة']}
🏠 العنوان: ${viewOrder['العنوان بالتفصيل']}
🏷️ المنتجات:
${viewOrder['المنتجات']}
💵 سعر المنتجات: ${viewOrder['سعر المنتجات']} جنيه
🚚 الشحن: ${viewOrder['الشحن']} جنيه
💰 الإجمالي الكلي: ${viewOrder['الإجمالي الكلي']} جنيه
📝 ملاحظات: ${viewOrder['ملاحظات'] || 'لا يوجد'}
⏰ التاريخ: ${viewOrder['التاريخ والوقت']}`}
              </div>
            </div>

            <div className={styles.modalFooter}>
              <button 
                className={`${styles.copyBtn} ${copied ? styles.copiedBtn : ''}`}
                onClick={() => {
                  const textToCopy = `📦 تفاصيل الطلب (${viewOrder['رقم الطلب']}):\n👤 العميل: ${viewOrder['اسم العميل']}\n📞 الهاتف: ${viewOrder['رقم الهاتف']}\n📍 المحافظة: ${viewOrder['المحافظة']}\n🏠 العنوان: ${viewOrder['العنوان بالتفصيل']}\n🏷️ المنتجات:\n${viewOrder['المنتجات']}\n💵 سعر المنتجات: ${viewOrder['سعر المنتجات']} جنيه\n🚚 الشحن: ${viewOrder['الشحن']} جنيه\n💰 الإجمالي الكلي: ${viewOrder['الإجمالي الكلي']} جنيه\n📝 ملاحظات: ${viewOrder['ملاحظات'] || 'لا يوجد'}\n⏰ التاريخ: ${viewOrder['التاريخ والوقت']}`;
                  navigator.clipboard.writeText(textToCopy);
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
