import React, { useState, useEffect, useRef } from 'react';
import { getContextualFallbackImage } from '../../assets/images';

interface ProgressiveImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt'> {
  src: string;
  alt: string;
  aspectRatio?: string;
  className?: string;
  containerClassName?: string;
  priority?: boolean;
  rootMargin?: string;
  city?: string;
  category?: string;
  subject?: string;
  fallbackSrc?: string;
  objectFit?: 'cover' | 'contain';
  objectPosition?: string;
}

/**
 * Reusable accessible image component with contextual city/category fallback,
 * anti-loop guard, lazy loading for below-the-fold images, and CLS-safe sizing.
 */
export const ProgressiveImage: React.FC<ProgressiveImageProps> = ({
  src,
  alt,
  aspectRatio = 'aspect-[16/10]',
  className = '',
  containerClassName = '',
  priority = false,
  rootMargin = '300px',
  city,
  category,
  subject,
  fallbackSrc,
  objectFit = 'cover',
  objectPosition = 'center center',
  style,
  decoding,
  loading,
  ...rest
}) => {
  const contextualFallback = getContextualFallbackImage({
    city,
    category,
    subject: subject || alt,
    fallbackSrc,
  });

  const [imgSrc, setImgSrc] = useState<string>(src || contextualFallback);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const [fallbackUsed, setFallbackUsed] = useState<boolean>(false);
  const [unavailable, setUnavailable] = useState<boolean>(false);
  const [shouldLoad, setShouldLoad] = useState<boolean>(priority);
  const containerRef = useRef<HTMLDivElement>(null);
  const imgElementRef = useRef<HTMLImageElement>(null);

  // Sync internal state when parent changes `src`
  useEffect(() => {
    setImgSrc(src || contextualFallback);
    setFallbackUsed(false);
    setUnavailable(false);
    setIsLoaded(false);
  }, [src, contextualFallback]);

  // Immediately mark loaded if cached in browser memory
  useEffect(() => {
    const el = imgElementRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setIsLoaded(true);
    }
  }, [imgSrc, shouldLoad]);

  // Lazy-observe below-the-fold images
  useEffect(() => {
    if (priority) {
      setShouldLoad(true);
      return;
    }
    if (!containerRef.current) return;
    if (!('IntersectionObserver' in window)) {
      setShouldLoad(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setShouldLoad(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin }
    );

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [priority, rootMargin]);

  const handleLoad = () => {
    setIsLoaded(true);
  };

  const handleError = () => {
    if (!fallbackUsed && imgSrc !== contextualFallback) {
      setFallbackUsed(true);
      setImgSrc(contextualFallback);
      return;
    }
    setUnavailable(true);
    setIsLoaded(true);
  };

  const isAutoAspect = !aspectRatio || aspectRatio === 'auto' || aspectRatio === 'none';

  return (
    <div
      ref={containerRef}
      className={`relative w-full min-w-0 overflow-hidden bg-[#F5F5F3] ${isAutoAspect ? '' : aspectRatio} ${containerClassName}`}
    >
      {/* Subtle skeleton layer preventing layout shift while decoding */}
      <div
        className={`absolute inset-0 bg-[#EAEAE8] transition-opacity duration-500 ease-out pointer-events-none ${
          isLoaded ? 'opacity-0' : 'opacity-100'
        }`}
      />

      {unavailable ? (
        <div
          role="img"
          aria-label={alt}
          className="w-full h-full min-h-[120px] flex flex-col items-center justify-center bg-[#F5F2EB] text-[#5C5954] px-4 text-center"
        >
          <span className="text-xs font-semibold tracking-wide uppercase text-[#FF5F1F]">
            {city || 'TravelOnBuddy'}
          </span>
          <span className="text-xs font-medium mt-1 line-clamp-2">{alt}</span>
        </div>
      ) : (
        shouldLoad && (
          <img
            ref={imgElementRef}
            src={imgSrc}
            alt={alt}
            loading={loading || (priority ? 'eager' : 'lazy')}
            decoding={decoding || (priority ? 'sync' : 'async')}
            fetchPriority={priority ? 'high' : 'auto'}
            onLoad={handleLoad}
            onError={handleError}
            style={{
              objectFit,
              objectPosition,
              ...style,
            }}
            className={`w-full ${isAutoAspect ? 'h-auto' : 'h-full'} transition-opacity duration-500 ease-out ${
              isLoaded ? 'opacity-100' : 'opacity-0'
            } ${className}`}
            {...rest}
          />
        )
      )}
    </div>
  );
};

/**
 * Helper onError callback factory for standalone <img> elements outside ProgressiveImage.
 * Guarantees at most one retry using a contextual fallback, never looping.
 */
export function applyContextualImageFallback(
  event: React.SyntheticEvent<HTMLImageElement>,
  opts?: { city?: string; category?: string; subject?: string; fallbackSrc?: string }
): void {
  const imgEl = event.currentTarget;
  if (imgEl.dataset.fallbackApplied === '1') {
    return;
  }
  imgEl.dataset.fallbackApplied = '1';
  const fallback = getContextualFallbackImage(opts);
  if (imgEl.src !== fallback) {
    imgEl.src = fallback;
  }
}
