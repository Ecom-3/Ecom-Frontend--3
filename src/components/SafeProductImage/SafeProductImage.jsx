import { useState } from 'react';
import fallbackProductImage from '../../assets/images/mango_pickle_jar.webp';
import { responsiveCatalogImage } from '../../utils/responsiveImage.js';

const SafeProductImage = ({ src, alt, fallback = fallbackProductImage, onFallback, loading = 'lazy', decoding = 'async', ...props }) => {
  const [failure, setFailure] = useState({ src: null, mode: 'optimized' });
  const currentFailure = failure.src === src ? failure : { src, mode: 'optimized' };
  const optimized = responsiveCatalogImage(src);
  const useFallback = currentFailure.mode === 'fallback' || !src;
  const useOriginal = currentFailure.mode === 'original';
  const imageSrc = useFallback ? fallback : optimized && !useOriginal ? optimized.src : src;
  const imageSrcSet = optimized && !useOriginal && !useFallback ? optimized.srcSet : undefined;
  const handleError = () => {
    if (optimized && !useOriginal && !useFallback) {
      setFailure({ src, mode: 'original' });
    } else if (!useFallback) {
      setFailure({ src, mode: 'fallback' });
      onFallback?.(src || '');
    }
  };

  return <img {...props} src={imageSrc} srcSet={imageSrcSet} alt={alt} loading={loading} decoding={decoding} onError={handleError} />;
};

export default SafeProductImage;
