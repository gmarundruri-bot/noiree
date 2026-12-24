import {useId, useState} from 'react';

interface ArchFrameProps {
  src: string;
  alt: string;
  className?: string;
  aspectClass?: string;
  showBorder?: boolean;
}

/**
 * Bingkai lengkung runcing gotik (ogive pointed arch) menggunakan SVG clipPath
 * agar bentuk lancip selalu tajam dan seragam di semua ukuran layar.
 */
export function ArchFrame({
  src,
  alt,
  className = '',
  aspectClass = 'aspect-[3/4]',
  showBorder = true,
}: ArchFrameProps) {
  const uid = useId().replace(/:/g, '');
  const clipId = `gothic-arch-${uid}`;
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className={`relative w-full ${aspectClass} select-none ${className}`}>
      <svg className="absolute w-0 h-0" aria-hidden="true">
        <defs>
          <clipPath id={clipId} clipPathUnits="objectBoundingBox">
            <path d="M 0,1 L 0,0.40 C 0,0.19 0.21,0.06 0.5,0 C 0.79,0.06 1,0.19 1,0.40 L 1,1 Z" />
          </clipPath>
        </defs>
      </svg>

      <div
        className="w-full h-full bg-[#EEEDEF] overflow-hidden flex items-center justify-center"
        style={{clipPath: `url(#${clipId})`}}
      >
        {!imgFailed && src ? (
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center px-6 text-center bg-gradient-to-b from-[#EEEDEF] to-[#E2DFE4]">
            <span className="font-display text-2xl text-[#3B1F3F] tracking-wide mb-1">Noiree</span>
            <span className="text-xs text-[#8E8A93] line-clamp-2">{alt}</span>
          </div>
        )}
      </div>

      {showBorder && (
        <svg
          className="pointer-events-none absolute inset-0 w-full h-full"
          viewBox="0 0 100 133.33"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M 0.5,132.83 L 0.5,53.33 C 0.5,25.33 21.5,8 50,0.5 C 78.5,8 99.5,25.33 99.5,53.33 L 99.5,132.83 Z"
            fill="none"
            stroke="#8E8A93"
            strokeOpacity="0.45"
            strokeWidth="0.65"
          />
        </svg>
      )}
    </div>
  );
}
