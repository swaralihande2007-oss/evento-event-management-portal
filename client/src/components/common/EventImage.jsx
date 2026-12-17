import { useEffect, useState } from 'react';
import { getFallbackImage, resolveEventImage } from '../../utils/eventImages';

export default function EventImage({
  src,
  category = 'Concerts',
  alt = 'Evénto celebration',
  className = '',
  loading = 'lazy',
}) {
  const fallbackSrc = getFallbackImage(category);
  const resolved = resolveEventImage(src, category);
  const [currentSrc, setCurrentSrc] = useState(resolved);

  useEffect(() => {
    setCurrentSrc(resolveEventImage(src, category));
  }, [src, category]);

  return (
    <img
      src={currentSrc}
      alt={alt}
      loading={loading}
      onError={() => {
        if (currentSrc !== fallbackSrc) {
          setCurrentSrc(fallbackSrc);
        }
      }}
      className={className}
    />
  );
}
