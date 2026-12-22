"use client";
import { useState, useRef, MouseEvent, useEffect, useMemo } from 'react';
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
  onColorChange: (color: Color) => void;
  isAr: boolean;
  gender: 'men' | 'women';
};

export default function ImageGallery({
  colors,
  productImages,
  activeColorId,
  onColorChange,
  isAr,
  gender,
}: Props) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoomStyle, setZoomStyle] = useState({});
  const [isZooming, setIsZooming] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const activeColor = colors.find((c) => c.id === activeColorId) || colors[0];

  // Build unified gallery list where each color's bound images are included and mapped to their color
  const galleryImages: GalleryItem[] = useMemo(() => {
    const items: GalleryItem[] = [];
    const ownerCount = new Map<string, number>();

    const getColorImgs = (c: Color): string[] => {
      if (gender === 'women' && Array.isArray(c.femaleImages) && c.femaleImages.length > 0) {
        return c.femaleImages;
      }
      return Array.isArray(c.images) ? c.images : [];
    };

    // Count how many colors reference each image URL
    for (const c of colors) {
      const uniqueForColor = new Set(getColorImgs(c).filter(Boolean));
      uniqueForColor.forEach((src) => {
        ownerCount.set(src, (ownerCount.get(src) || 0) + 1);
      });
    }

    const addedSrcs = new Set<string>();

    // Add every color's images in order
    for (const c of colors) {
      const imgs = getColorImgs(c);
      const label = isAr ? c.label?.ar || c.label?.en || '' : c.label?.en || c.label?.ar || '';
      imgs.forEach((src, i) => {
        if (!src || addedSrcs.has(src)) return;
        addedSrcs.add(src);
        items.push({
          id: `${c.id}-${i}`,
          src,
          label,
          color: c,
          isExclusiveToColor: (ownerCount.get(src) || 0) === 1,
        });
      });
    }

    // Append any extra general product images not explicitly bound to a color
    if (Array.isArray(productImages)) {
      productImages.forEach((src, i) => {
        if (!src || addedSrcs.has(src)) return;
        addedSrcs.add(src);
        items.push({
          id: `prod-img-${i}`,
          src,
          label: isAr ? activeColor?.label?.ar || '' : activeColor?.label?.en || '',
        });
      });
    }

    if (items.length === 0) {
      items.push({
        id: 'fallback-0',
        src: '/images/black-suit.jpg',
        label: isAr ? activeColor?.label?.ar || '' : activeColor?.label?.en || '',
      });
    }

    return items;
  }, [colors, productImages, gender, isAr, activeColor?.label?.ar, activeColor?.label?.en]);

  const [activeIndex, setActiveIndex] = useState(0);
  const isScrollingRef = useRef(false);
  const hasMountedRef = useRef(false);

  // Smooth horizontal scroll without ever shifting the vertical page
  const scrollTo = (index: number, notifyColor = true) => {
    const safeIdx = Math.max(0, Math.min(galleryImages.length - 1, index));
    setActiveIndex(safeIdx);

    const container = scrollContainerRef.current;
    if (container) {
      const child = container.children[safeIdx] as HTMLElement | undefined;
      if (child) {
        const delta = child.getBoundingClientRect().left - container.getBoundingClientRect().left;
        if (Math.abs(delta) > 2) {
          isScrollingRef.current = true;
          container.scrollBy({ left: delta, behavior: 'smooth' });
          setTimeout(() => {
            isScrollingRef.current = false;
          }, 420);
        }
      }
    }

    if (notifyColor) {
      const item = galleryImages[safeIdx];
      if (item?.color && item.isExclusiveToColor && item.color.id !== activeColorId) {
        onColorChange(item.color);
      }
    }
  };

  // Whenever the customer clicks a color (or switches gender), jump immediately to that color's bound image!
  useEffect(() => {
    if (!activeColor) return;
    const targetSrc =
      gender === 'women' && Array.isArray(activeColor.femaleImages) && activeColor.femaleImages.length > 0
        ? activeColor.femaleImages[0]
        : activeColor.images?.[0];

    let idx = targetSrc ? galleryImages.findIndex((item) => item.src === targetSrc) : -1;
    if (idx < 0) {
      idx = galleryImages.findIndex((item) => item.color?.id === activeColorId);
    }

    if (idx >= 0) {
      if (!hasMountedRef.current) {
        hasMountedRef.current = true;
        setActiveIndex(idx);
      } else {
        scrollTo(idx, false);
      }
    } else {
      hasMountedRef.current = true;
    }
  }, [activeColorId, gender, galleryImages]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        scrollTo(activeIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        scrollTo(activeIndex - 1);
      } else if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [galleryImages, activeIndex, isFullscreen]);

  // Sync state on manual swipe
  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container || isScrollingRef.current) return;

    const contRect = container.getBoundingClientRect();
    let closestIdx = activeIndex;
    let minDiff = Infinity;

    for (let i = 0; i < container.children.length; i++) {
      const child = container.children[i] as HTMLElement;
      const diff = Math.abs(child.getBoundingClientRect().left - contRect.left);
      if (diff < minDiff) {
        minDiff = diff;
        closestIdx = i;
      }
    }

    if (closestIdx !== activeIndex && galleryImages[closestIdx]) {
      setActiveIndex(closestIdx);
      const item = galleryImages[closestIdx];
      if (item?.color && item.isExclusiveToColor && item.color.id !== activeColorId) {
        onColorChange(item.color);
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

  return (
    <div className={`${styles.galleryWrapper} ${isFullscreen ? styles.fullscreen : ''}`}>
      {isFullscreen && (
        <button className={styles.closeFullscreen} onClick={() => setIsFullscreen(false)}>✕</button>
      )}

      {/* Main Swipeable Container */}
      <div
        className={styles.mainContainer}
        ref={scrollContainerRef}
        onScroll={handleScroll}
      >
        {galleryImages.map((item, idx) => (
          <div
            key={item.id || idx}
            className={styles.imageItem}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            onClick={() => { if (!isFullscreen && window.innerWidth >= 768) setIsFullscreen(true); }}
          >
            <div style={{ position: 'relative', width: '100%', height: '100%' }}>
              {item.src?.startsWith('data:') || item.src?.startsWith('blob:') ? (
                <img
                  src={item.src}
                  alt={item.label}
                  className={`${styles.mainImage} ${isZooming && activeIndex === idx ? styles.zoomed : ''}`}
                  style={{ width: '100%', height: '100%', objectFit: 'contain', ...(isZooming && activeIndex === idx ? zoomStyle : {}) }}
                />
              ) : (
                <Image
                  src={item.src || '/images/black-suit.jpg'}
                  alt={item.label}
                  fill
                  unoptimized
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className={`${styles.mainImage} ${isZooming && activeIndex === idx ? styles.zoomed : ''}`}
                  style={{ objectFit: 'contain', ...(isZooming && activeIndex === idx ? zoomStyle : {}) }}
                  priority={idx === 0}
                />
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Pagination dots for Mobile */}
      {galleryImages.length > 1 && (
        <div className={styles.pagination}>
          {galleryImages.map((item, idx) => (
            <div
              key={item.id || idx}
              className={`${styles.dot} ${activeIndex === idx ? styles.activeDot : ''}`}
              onClick={() => scrollTo(idx)}
            />
          ))}
        </div>
      )}

      {/* Thumbnails */}
      {!isFullscreen && galleryImages.length > 1 && (
        <div className={styles.thumbnailList}>
          {galleryImages.map((item, idx) => (
            <button
              key={item.id || idx}
              type="button"
              onClick={() => scrollTo(idx)}
              className={`${styles.thumbnailBtn} ${activeIndex === idx ? styles.activeThumb : ''}`}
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
