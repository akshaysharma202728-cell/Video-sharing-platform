import { Currency } from '../types';

export const INR_PER_USD = 84;

export function formatCount(count: number): string {
  if (!Number.isFinite(count) || count < 0) return '0';
  if (count >= 1_000_000) {
    return `${(count / 1_000_000).toFixed(count >= 10_000_000 ? 0 : 1).replace(/\.0$/, '')}M`;
  }
  if (count >= 1_000) {
    return `${(count / 1_000).toFixed(count >= 100_000 ? 0 : 1).replace(/\.0$/, '')}K`;
  }
  return count.toLocaleString('en-US');
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatMoney(usdAmount: number, currency: Currency): string {
  const value = currency === 'INR' ? usdAmount * INR_PER_USD : usdAmount;
  if (currency === 'INR') {
    return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: value >= 100 ? 0 : 2 })}`;
  }
  return `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatRelativeTime(ts: unknown, fallback = 'Recently'): string {
  if (!ts) return fallback;
  let ms: number | null = null;
  if (typeof ts === 'object' && ts !== null && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    ms = (ts as { toMillis: () => number }).toMillis();
  } else if (ts instanceof Date) {
    ms = ts.getTime();
  } else if (typeof ts === 'number') {
    ms = ts;
  } else if (typeof ts === 'string') {
    const parsed = Date.parse(ts);
    if (!Number.isNaN(parsed)) ms = parsed;
  }
  if (ms === null) return fallback;
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  const diffMon = Math.floor(diffDay / 30);
  if (diffMon < 12) return `${diffMon}mo ago`;
  return `${Math.floor(diffMon / 12)}y ago`;
}

export function slugifyId(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 48) || `id_${Date.now()}`
  );
}

export function formatHandle(input: string): string {
  const cleaned = input.replace(/^@+/, '').replace(/[^a-zA-Z0-9_.]/g, '').slice(0, 36);
  return cleaned ? `@${cleaned}` : '@creator';
}

export function parseEmbedUrl(url: string): { type: 'video' | 'youtube' | 'vimeo' | 'ambient'; src: string } {
  const trimmed = (url || '').trim();
  if (!trimmed) return { type: 'ambient', src: '' };
  if (trimmed.startsWith('blob:') || /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(trimmed)) {
    return { type: 'video', src: trimmed };
  }
  const ytMatch = trimmed.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (ytMatch) {
    return { type: 'youtube', src: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0&modestbranding=1` };
  }
  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch) {
    return { type: 'vimeo', src: `https://player.vimeo.com/video/${vimeoMatch[1]}` };
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return { type: 'video', src: trimmed };
  }
  return { type: 'ambient', src: '' };
}

export async function compressImageToDataUrl(file: File, maxWidth = 640, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const AVATAR_PALETTE = [
  '#D97706',
  '#0E7490',
  '#BE123C',
  '#15803D',
  '#4338CA',
  '#B45309',
  '#0F766E',
  '#9333EA',
];

export const BANNER_STYLES: Record<string, string> = {
  obsidian: 'from-[#161B26] via-[#232A38] to-[#0D1017]',
  amber_dusk: 'from-[#2B1F12] via-[#4D3014] to-[#11141B]',
  indigo_mist: 'from-[#131C31] via-[#1E2E4E] to-[#0E121B]',
  emerald_slate: 'from-[#0F2420] via-[#173A33] to-[#0D1314]',
  crimson_film: 'from-[#2A1318] via-[#451E26] to-[#111319]',
};
