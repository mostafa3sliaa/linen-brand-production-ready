"use client";
import { useState, useRef, MouseEvent, TouchEvent, useEffect, useMemo } from 'react';
import Image from 'next/image';
import styles from './ImageGallery.module.css';

type Color = {
  id: string;
  label: { ar: string; en: string };
  hex: string;
  images: string[];
  femaleImages?: string[];
};

type GalleryItem = {
  id: string;
  src: string;
  label: string;
  color?: Color;
  isExclusiveToColor?: boolean;
};

type Props = {
  colors: Color[];
  productImages?: string[];
  activeColorId: string;
  colorTrigger?: number;
  onColorChange: (color: Color) => void;
  isAr: boolean;
  gender: 'men' | 'women';
};

export default function ImageGallery({
  colors,
  productImages,
  activeColorId,
  colorTrigger = 0,
  onColorChange,
  isAr,
  gender,
}: Props) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoomStyle, setZoomStyle] = useState({});
  const [isZooming, setIsZooming] = useState(false);
  const touchStartXRef = useRef<number | null>(null);

  const activeColor = colors.find((c) => c.id === activeColorId) || colors[0];

  // Build unified gallery list preserving uploaded order and mapping each image to its color owner
  const galleryImages: GalleryItem[] = useMemo(() => {
    const getColorImgs = (c: Color): string[] => {
      if (gender === 'women' && Array.isArray(c.femaleImages) && c.femaleImages.length > 0) {
        return c.femaleImages;
      }
      return Array.isArray(c.images) ? c.images : [];
    };

    const ownersBySrc = new Map<string, Color[]>();
    for (const c of colors) {
      const uniqueForColor = new Set(getColorImgs(c).filter(Boolean));
      uniqueForColor.forEach((src) => {
        const list = ownersBySrc.get(src) || [];
        list.push(c);
        ownersBySrc.set(src, list);
      });
    }

    const orderedSrcs: string[] = [];
    const pushUnique = (src?: string) => {
      if (src && !orderedSrcs.includes(src)) {
        orderedSrcs.push(src);
      }
    };

    // Keep general uploaded images in their original order when gender is men (or no femaleImages)
    const hasFemale = gender === 'women' && colors.some((c) => Array.isArray(c.femaleImages) && c.femaleImages.length > 0);
    if (!hasFemale && Array.isArray(productImages) && productImages.length > 0) {
      productImages.forEach(pushUnique);
    }

    // Add all color images (ensures every bound image & women's images are always included)
    for (const c of colors) {
      getColorImgs(c).forEach(pushUnique);
    }

    if (orderedSrcs.length === 0) {
      orderedSrcs.push('/images/black-suit.jpg');
    }

    return orderedSrcs.map((src, i) => {
      const owners = ownersBySrc.get(src) || [];
      const primaryOwner = owners[0];
      const label = primaryOwner
        ? isAr
          ? primaryOwner.label?.ar || primaryOwner.label?.en || ''
          : primaryOwner.label?.en || primaryOwner.label?.ar || ''
        : isAr
          ? activeColor?.label?.ar || ''
          : activeColor?.label?.en || '';

      return {
        id: `${primaryOwner?.id || 'img'}-${i}`,
        src,
        label,
        color: primaryOwner,
        isExclusiveToColor: owners.length === 1,
      };
    });
  }, [colors, productImages, gender, isAr, activeColor?.label?.ar, activeColor?.label?.en]);

  // Helper to resolve the exact bound image index for the currently selected color
  const findIndexForColor = (color?: Color): number => {
    if (!color) return 0;
    const targetSrc =
      gender === 'women' && Array.isArray(color.femaleImages) && color.femaleImages.length > 0
        ? color.femaleImages[0]
        : color.images?.[0];

    if (targetSrc) {
      const exactIdx = galleryImages.findIndex((item) => item.src === targetSrc);
      if (exactIdx >= 0) return exactIdx;
    }
    const ownerIdx = galleryImages.findIndex((item) => item.color?.id === color.id);
    return ownerIdx >= 0 ? ownerIdx : 0;
  };

  const [activeIndex, setActiveIndex] = useState<number>(() => findIndexForColor(activeColor));

  // Immediately jump to the active color's bound image whenever color or gender changes (or same color clicked again)
  useEffect(() => {
    const idx = findIndexForColor(activeColor);
    setActiveIndex(idx);
  }, [activeColorId, colorTrigger, gender, galleryImages]);

  const goToIndex = (index: number, syncColor = true) => {
    const total = galleryImages.length;
    if (total === 0) return;
    const safeIdx = ((index % total) + total) % total;
    setActiveIndex(safeIdx);

    if (syncColor) {
      const item = galleryImages[safeIdx];
      if (item?.color && item.isExclusiveToColor && item.color.id !== activeColorId) {
        onColorChange(item.color);
      }
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        goToIndex(isAr ? activeIndex - 1 : activeIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        goToIndex(isAr ? activeIndex + 1 : activeIndex - 1);
      } else if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [galleryImages, activeIndex, isFullscreen, isAr]);

  // Mobile Touch Swipe
  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null || galleryImages.length <= 1) return;
    const diffX = e.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(diffX) > 40) {
      if (diffX < 0) {
        goToIndex(isAr ? activeIndex - 1 : activeIndex + 1);
      } else {
        goToIndex(isAr ? activeIndex + 1 : activeIndex - 1);
      }
    }
  };

  // Desktop Hover Zoom Effect
  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (window.innerWidth < 768 || isFullscreen) return;
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setIsZooming(true);
    setZoomStyle({
      transformOrigin: `${x}% ${y}%`,
      transform: 'scale(1.5)',
    });
  };

  const handleMouseLeave = () => {
    setIsZooming(false);
    setZoomStyle({
      transformOrigin: 'center center',
      transform: 'scale(1)',
    });
  };

  const safeActiveIndex = Math.max(0, Math.min(galleryImages.length - 1, activeIndex));
  const currentItem = galleryImages[safeActiveIndex] || galleryImages[0];

  return (
    <div className={`${styles.galleryWrapper} ${isFullscreen ? styles.fullscreen : ''}`}>
      {isFullscreen && (
        <button className={styles.closeFullscreen} onClick={() => setIsFullscreen(false)}>✕</button>
      )}

      {/* Main Image Stage */}
      <div
        className={styles.mainStage}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={() => { if (!isFullscreen && window.innerWidth >= 768) setIsFullscreen(true); }}
      >
        {currentItem && (
          <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            {currentItem.src?.startsWith('data:') || currentItem.src?.startsWith('blob:') ? (
              <img
                key={currentItem.src}
                src={currentItem.src}
                alt={currentItem.label}
                className={`${styles.mainImage} ${isZooming ? styles.zoomed : ''}`}
                style={{ width: '100%', height: '100%', objectFit: 'contain', ...(isZooming ? zoomStyle : {}) }}
              />
            ) : (
              <Image
                key={currentItem.src}
                src={currentItem.src || '/images/black-suit.jpg'}
                alt={currentItem.label}
                fill
                unoptimized
                sizes="(max-width: 768px) 100vw, 50vw"
                className={`${styles.mainImage} ${isZooming ? styles.zoomed : ''}`}
                style={{ objectFit: 'contain', ...(isZooming ? zoomStyle : {}) }}
                priority
              />
            )}
          </div>
        )}

        {/* Prev / Next Arrows */}
        {galleryImages.length > 1 && (
          <>
            <button
              type="button"
              className={`${styles.navArrow} ${styles.navArrowPrev}`}
              onClick={(e) => {
                e.stopPropagation();
                goToIndex(safeActiveIndex - 1);
              }}
              aria-label={isAr ? 'الصورة السابقة' : 'Previous photo'}
            >
              {isAr ? '›' : '‹'}
            </button>
            <button
              type="button"
              className={`${styles.navArrow} ${styles.navArrowNext}`}
              onClick={(e) => {
                e.stopPropagation();
                goToIndex(safeActiveIndex + 1);
              }}
              aria-label={isAr ? 'الصورة التالية' : 'Next photo'}
            >
              {isAr ? '‹' : '›'}
            </button>
          </>
        )}
      </div>

      {/* Thumbnails */}
      {!isFullscreen && galleryImages.length > 1 && (
        <div className={styles.thumbnailList}>
          {galleryImages.map((item, idx) => (
            <button
              key={item.id || idx}
              type="button"
              onClick={() => goToIndex(idx)}
              className={`${styles.thumbnailBtn} ${safeActiveIndex === idx ? styles.activeThumb : ''}`}
              aria-label={item.label}
            >
              {item.src?.startsWith('data:') || item.src?.startsWith('blob:') ? (
                <img src={item.src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <Image src={item.src || '/images/black-suit.jpg'} alt="" fill unoptimized sizes="80px" style={{ objectFit: 'cover' }} />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
