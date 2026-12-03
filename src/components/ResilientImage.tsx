import { useEffect, useState } from 'react';
import { Coffee } from 'lucide-react';
import { resolveOptimizedImage } from '../data/menu';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  priority?: boolean;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackLabel = 'Alaska Ice · Dale Coffee',
  priority = false,
}: ResilientImageProps) {
  const [hasError, setHasError] = useState(false);
  const optimizedSrc = resolveOptimizedImage(src);

  useEffect(() => {
    setHasError(false);
  }, [optimizedSrc]);

  if (hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-slate-200 to-blue-50 text-slate-600 p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Coffee className="w-8 h-8 text-blue-700 mb-3" aria-hidden="true" />
        <p className="text-sm font-medium text-slate-800">{fallbackLabel}</p>
      </div>
    );
  }

  return (
    <img
      src={optimizedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
      loading={priority ? 'eager' : 'lazy'}
      decoding={priority ? 'sync' : 'async'}
      fetchPriority={priority ? 'high' : 'auto'}
    />
  );
}
