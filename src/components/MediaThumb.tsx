import React, { useState } from 'react';
import { Film, Clapperboard } from 'lucide-react';
import { VideoFormat } from '../types';

interface MediaThumbProps {
  src?: string;
  alt: string;
  format?: VideoFormat;
  accentGradient?: string;
  className?: string;
  showDuration?: string;
}

export const MediaThumb: React.FC<MediaThumbProps> = ({
  src,
  alt,
  format = 'video',
  accentGradient = 'from-[#161E2C] via-[#121620] to-[#2C1F12]',
  className = '',
  showDuration,
}) => {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${accentGradient} ${
        format === 'reel' ? 'aspect-[9/16]' : 'aspect-video'
      } ${className}`}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#192231] via-[#131822] to-[#302111]">
          <div className="w-11 h-11 rounded-full bg-white/8 border border-white/10 flex items-center justify-center text-amber-400 mb-3">
            {format === 'reel' ? (
              <Clapperboard className="w-5 h-5" />
            ) : (
              <Film className="w-5 h-5" />
            )}
          </div>
          <p className="text-xs font-medium text-neutral-300 line-clamp-2 max-w-[200px]">
            {alt}
          </p>
        </div>
      )}

      {/* Subtle bottom scrim for duration legibility */}
      {showDuration && (
        <>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
          <span className="absolute bottom-2.5 right-2.5 px-1.5 py-0.5 text-[11px] font-mono tabular-nums font-medium text-white/95 bg-black/70 backdrop-blur-sm rounded">
            {showDuration}
          </span>
        </>
      )}
    </div>
  );
};
