import React, { useState } from 'react';
import { X, Upload, Film, Clapperboard, Image as ImageIcon, Check, Heart, Plus } from 'lucide-react';
import {
  CATEGORIES,
  Category,
  Channel,
  Currency,
  LIMITS,
  Playlist,
  VideoFormat,
  VideoItem,
  Visibility,
} from '../types';
import { AVATAR_PALETTE, BANNER_STYLES, compressImageToDataUrl, formatMoney } from '../lib/format';
import { THUMBNAIL_PRESETS } from '../data/showcaseCatalog';

// === Create Channel Modal ===
interface CreateChannelModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (data: {
    name: string;
    handle: string;
    description: string;
    category: Category;
    avatarColor: string;
    bannerStyle: string;
  }) => Promise<void>;
}

export const CreateChannelModal: React.FC<CreateChannelModalProps> = ({ open, onClose, onCreate }) => {
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Category>('Cinema');
  const [avatarColor, setAvatarColor] = useState(AVATAR_PALETTE[0]);
  const [bannerStyle, setBannerStyle] = useState('amber_dusk');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Channel name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onCreate({
        name,
        handle: handle || name.toLowerCase().replace(/[^a-z0-9]/g, ''),
        description,
        category,
        avatarColor,
        bannerStyle,
      });
      setName('');
      setHandle('');
      setDescription('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create channel.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-2xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#141820] overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 dark:border-white/8">
          <h2 className="font-display text-lg font-semibold">Create your channel</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-white/10 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={submit} className="p-6 space-y-4">
          <div className={`h-20 rounded-xl bg-gradient-to-r ${BANNER_STYLES[bannerStyle]} flex items-end p-4`}>
            <div className="flex items-center gap-3">
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-display font-bold text-lg shadow-lg"
                style={{ backgroundColor: avatarColor }}
              >
                {(name || 'C').charAt(0).toUpperCase()}
              </div>
              <div className="text-white">
                <p className="text-sm font-semibold">{name || 'Your Channel Name'}</p>
                <p className="text-xs text-white/70">@{handle.replace(/^@/, '') || 'yourhandle'}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">Channel Name</span>
              <input
                required
                maxLength={LIMITS.NAME_MAX}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Studio Aarav"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/[0.04] focus:outline-none focus:border-amber-500"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">Handle</span>
              <input
                maxLength={LIMITS.HANDLE_MAX - 1}
                value={handle}
                onChange={(e) => setHandle(e.target.value.replace(/[^a-zA-Z0-9_.]/g, ''))}
                placeholder="studioaarav"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/[0.04] focus:outline-none focus:border-amber-500"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">Primary Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#1A1F2B] focus:outline-none focus:border-amber-500"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">About your channel</span>
            <textarea
              rows={3}
              maxLength={LIMITS.CHANNEL_DESC_MAX}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tell viewers what videos, reels, or stories you share..."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/[0.04] focus:outline-none focus:border-amber-500 resize-none"
            />
          </label>

          <div className="space-y-2">
            <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">Identity Color</span>
            <div className="flex items-center gap-2">
              {AVATAR_PALETTE.map((hex) => (
                <button
                  type="button"
                  key={hex}
                  onClick={() => setAvatarColor(hex)}
                  className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${
                    avatarColor === hex ? 'ring-2 ring-offset-2 ring-amber-500 dark:ring-offset-[#141820] scale-110' : ''
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">Banner Tone</span>
            <div className="grid grid-cols-5 gap-2">
              {Object.entries(BANNER_STYLES).map(([key, grad]) => (
                <button
                  type="button"
                  key={key}
                  onClick={() => setBannerStyle(key)}
                  className={`h-8 rounded-lg bg-gradient-to-r ${grad} cursor-pointer border-2 ${
                    bannerStyle === key ? 'border-amber-500' : 'border-transparent'
                  }`}
                />
              ))}
            </div>
          </div>

          {error && <p className="text-xs text-rose-500">{error}</p>}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-neutral-200 dark:border-white/10 hover:bg-neutral-50 dark:hover:bg-white/5 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-semibold rounded-lg bg-amber-500 text-[#0C0F14] hover:bg-amber-400 transition-colors cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Creating...' : 'Create Channel'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// === Upload Video / Reel Modal ===
interface UploadModalProps {
  open: boolean;
  onClose: () => void;
  channel: Channel | null;
  onUpload: (data: {
    title: string;
    description: string;
    category: Category;
    format: VideoFormat;
    visibility: Visibility;
    durationSeconds: number;
    thumbnailUrl: string;
    videoUrl: string;
    monetized: boolean;
  }) => Promise<void>;
}

export const UploadModal: React.FC<UploadModalProps> = ({ open, onClose, channel, onUpload }) => {
  const [format, setFormat] = useState<VideoFormat>('video');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Category>(channel?.category || 'Cinema');
  const [visibility, setVisibility] = useState<Visibility>('public');
  const [videoUrl, setVideoUrl] = useState('');
  const [localFileName, setLocalFileName] = useState('');
  const [durationSeconds, setDurationSeconds] = useState(240);
  const [thumbnailUrl, setThumbnailUrl] = useState(THUMBNAIL_PRESETS[0].url);
  const [monetized, setMonetized] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!open || !channel) return null;

  const handleVideoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const blobUrl = URL.createObjectURL(file);
    setVideoUrl(blobUrl);
    setLocalFileName(file.name);
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.src = blobUrl;
    probe.onloadedmetadata = () => {
      if (Number.isFinite(probe.duration) && probe.duration > 0) {
        setDurationSeconds(Math.round(probe.duration));
      }
    };
  };

  const handleThumbFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 520, 0.7);
      if (dataUrl.length < LIMITS.THUMB_MAX) {
        setThumbnailUrl(dataUrl);
      } else {
        setError('Thumbnail image too large—try a smaller image or pick a preset cover.');
      }
    } catch {
      setError('Could not process that thumbnail image.');
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2) {
      setError('Enter a title of at least 2 characters.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onUpload({
        title,
        description,
        category,
        format,
        visibility,
        durationSeconds: format === 'reel' ? Math.min(180, durationSeconds || 45) : durationSeconds || 300,
        thumbnailUrl,
        videoUrl,
        monetized,
      });
      setTitle('');
      setDescription('');
      setVideoUrl('');
      setLocalFileName('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#141820] overflow-hidden shadow-2xl my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 dark:border-white/8">
          <div>
            <h2 className="font-display text-lg font-semibold">Publish to {channel.name}</h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">Upload a landscape video or vertical 9:16 reel</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-white/10 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={submit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Format Switcher */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-neutral-100 dark:bg-white/[0.05]">
            <button
              type="button"
              onClick={() => {
                setFormat('video');
                setDurationSeconds(240);
                setThumbnailUrl(THUMBNAIL_PRESETS[0].url);
              }}
              className={`flex items-center justify-center gap-2 py-2.5 text-sm font-medium rounded-lg cursor-pointer transition-colors ${
                format === 'video'
                  ? 'bg-white dark:bg-[#1D2330] text-[#14171D] dark:text-white shadow-sm'
                  : 'text-neutral-500 dark:text-neutral-400'
              }`}
            >
              <Film className="w-4 h-4" />
              Long-Form Video (16:9)
            </button>
            <button
              type="button"
              onClick={() => {
                setFormat('reel');
                setDurationSeconds(45);
                setThumbnailUrl(THUMBNAIL_PRESETS[4].url);
              }}
              className={`flex items-center justify-center gap-2 py-2.5 text-sm font-medium rounded-lg cursor-pointer transition-colors ${
                format === 'reel'
                  ? 'bg-white dark:bg-[#1D2330] text-[#14171D] dark:text-white shadow-sm'
                  : 'text-neutral-500 dark:text-neutral-400'
              }`}
            >
              <Clapperboard className="w-4 h-4" />
              Vertical Reel (9:16)
            </button>
          </div>

          {/* Media Source */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col items-center justify-center p-4 rounded-xl border border-dashed border-neutral-300 dark:border-white/15 bg-neutral-50/50 dark:bg-white/[0.02] hover:border-amber-500/70 transition-colors cursor-pointer text-center">
              <Upload className="w-5 h-5 text-amber-500 mb-1.5" />
              <span className="text-xs font-medium">
                {localFileName ? localFileName : 'Select local video file'}
              </span>
              <span className="text-[11px] text-neutral-500 mt-0.5">Instant HD playback preview</span>
              <input type="file" accept="video/*" onChange={handleVideoFile} className="hidden" />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">Or paste MP4 / YouTube / Vimeo URL</span>
              <input
                maxLength={LIMITS.URL_MAX}
                value={localFileName ? '' : videoUrl}
                onChange={(e) => {
                  setLocalFileName('');
                  setVideoUrl(e.target.value);
                }}
                placeholder="https://example.com/film.mp4"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/[0.04] focus:outline-none focus:border-amber-500"
              />
              <span className="block text-[11px] text-neutral-500">Leave blank to publish with animated cinema cover.</span>
            </label>
          </div>

          {/* Title & Description */}
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">Title</span>
            <input
              required
              maxLength={LIMITS.VIDEO_TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={format === 'reel' ? 'A quick 45-second look inside...' : 'Write a clear, compelling title'}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/[0.04] focus:outline-none focus:border-amber-500"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">Description</span>
            <textarea
              rows={3}
              maxLength={LIMITS.VIDEO_DESC_MAX}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Share context, gear notes, chapters, or credits..."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/[0.04] focus:outline-none focus:border-amber-500 resize-none"
            />
          </label>

          {/* Thumbnail Picker */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">Cover Thumbnail</span>
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400 cursor-pointer hover:underline">
                <ImageIcon className="w-3.5 h-3.5" />
                Upload custom image
                <input type="file" accept="image/*" onChange={handleThumbFile} className="hidden" />
              </label>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {THUMBNAIL_PRESETS.map((preset) => (
                <button
                  type="button"
                  key={preset.label}
                  onClick={() => setThumbnailUrl(preset.url)}
                  className={`relative rounded-lg overflow-hidden aspect-video border-2 cursor-pointer ${
                    thumbnailUrl === preset.url ? 'border-amber-500' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#1A1F2B]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">Visibility</span>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as Visibility)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#1A1F2B]"
              >
                <option value="public">Public</option>
                <option value="unlisted">Unlisted</option>
                <option value="private">Private</option>
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">Duration (sec)</span>
              <input
                type="number"
                min={5}
                max={86400}
                value={durationSeconds}
                onChange={(e) => setDurationSeconds(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/[0.04]"
              />
            </label>
          </div>

          <label className="flex items-center justify-between p-3.5 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50/70 dark:bg-white/[0.03] cursor-pointer">
            <div>
              <p className="text-sm font-medium">Enable monetization on this upload</p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Run pre-roll sponsor slots and track revenue in Creator Studio.</p>
            </div>
            <input
              type="checkbox"
              checked={monetized}
              onChange={(e) => setMonetized(e.target.checked)}
              className="w-4 h-4 accent-amber-500 cursor-pointer"
            />
          </label>

          {error && <p className="text-xs text-rose-500">{error}</p>}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-neutral-200 dark:border-white/10 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-semibold rounded-lg bg-amber-500 text-[#0C0F14] hover:bg-amber-400 cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Publishing...' : format === 'reel' ? 'Publish Reel' : 'Publish Video'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// === Support / Super Thanks / Membership Modal ===
interface SupportModalProps {
  open: boolean;
  onClose: () => void;
  channel: Channel | null;
  currency: Currency;
  onSubmit: (data: { type: 'membership' | 'super_thanks'; tier: string; amountUsd: number; message: string }) => Promise<void>;
}

const SUPPORT_TIERS = [
  { id: 'bronze', label: 'Backer', amountUsd: 1.99, perk: 'Member badge on comments & early posts' },
  { id: 'silver', label: 'Patron', amountUsd: 4.99, perk: 'Behind-the-scenes cuts & members chat' },
  { id: 'gold', label: 'Executive', amountUsd: 11.99, perk: 'End-credit mention & raw project notes' },
];

export const SupportModal: React.FC<SupportModalProps> = ({ open, onClose, channel, currency, onSubmit }) => {
  const [mode, setMode] = useState<'super_thanks' | 'membership'>('super_thanks');
  const [amountUsd, setAmountUsd] = useState(2);
  const [tier, setTier] = useState('Backer');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open || !channel) return null;

  const submit = async () => {
    setSubmitting(true);
    try {
      await onSubmit({ type: mode, tier: mode === 'membership' ? tier : 'Super Thanks', amountUsd, message });
      setMessage('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#141820] overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 dark:border-white/8">
          <h2 className="font-display text-lg font-semibold flex items-center gap-2">
            <Heart className="w-4 h-4 text-amber-500" />
            Support {channel.name}
          </h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-white/10 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-neutral-100 dark:bg-white/[0.06]">
            <button
              onClick={() => {
                setMode('super_thanks');
                setAmountUsd(2);
              }}
              className={`py-2 text-xs font-medium rounded-md cursor-pointer ${
                mode === 'super_thanks' ? 'bg-white dark:bg-[#1F2533] shadow-sm' : 'text-neutral-500'
              }`}
            >
              Super Thanks
            </button>
            <button
              onClick={() => {
                setMode('membership');
                setTier('Backer');
                setAmountUsd(1.99);
              }}
              className={`py-2 text-xs font-medium rounded-md cursor-pointer ${
                mode === 'membership' ? 'bg-white dark:bg-[#1F2533] shadow-sm' : 'text-neutral-500'
              }`}
            >
              Join Membership
            </button>
          </div>

          {mode === 'super_thanks' ? (
            <div className="grid grid-cols-4 gap-2">
              {[1, 2, 5, 10].map((amt) => (
                <button
                  key={amt}
                  onClick={() => setAmountUsd(amt)}
                  className={`py-2.5 rounded-lg border text-sm font-mono tabular-nums cursor-pointer ${
                    amountUsd === amt
                      ? 'border-amber-500 bg-amber-500/12 text-amber-600 dark:text-amber-400'
                      : 'border-neutral-200 dark:border-white/10'
                  }`}
                >
                  {formatMoney(amt, currency)}
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-2.5">
              {SUPPORT_TIERS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    setTier(t.label);
                    setAmountUsd(t.amountUsd);
                  }}
                  className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer flex items-center justify-between ${
                    tier === t.label
                      ? 'border-amber-500 bg-amber-500/10'
                      : 'border-neutral-200 dark:border-white/10 hover:bg-neutral-50 dark:hover:bg-white/[0.03]'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold">{t.label}</p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">{t.perk}</p>
                  </div>
                  <span className="text-sm font-mono tabular-nums font-medium">
                    {formatMoney(t.amountUsd, currency)}/mo
                  </span>
                </button>
              ))}
            </div>
          )}

          <textarea
            rows={2}
            maxLength={300}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Add an encouraging note for the creator..."
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/[0.04] resize-none focus:outline-none focus:border-amber-500"
          />

          <button
            onClick={submit}
            disabled={submitting}
            className="w-full py-2.5 text-sm font-semibold rounded-lg bg-amber-500 text-[#0C0F14] hover:bg-amber-400 cursor-pointer disabled:opacity-60"
          >
            {submitting
              ? 'Recording pledge...'
              : `${mode === 'membership' ? 'Join as ' + tier : 'Send Super Thanks'} · ${formatMoney(amountUsd, currency)}`}
          </button>
          <p className="text-[11px] text-center text-neutral-500">
            Simulated creator monetization pledge — no real card is charged.
          </p>
        </div>
      </div>
    </div>
  );
};

// === Save to Playlist Modal ===
interface SavePlaylistModalProps {
  open: boolean;
  onClose: () => void;
  video: VideoItem | null;
  playlists: Playlist[];
  onCreatePlaylist: (name: string) => Promise<Playlist>;
  onAddToPlaylist: (playlistId: string) => Promise<void>;
}

export const SavePlaylistModal: React.FC<SavePlaylistModalProps> = ({
  open,
  onClose,
  video,
  playlists,
  onCreatePlaylist,
  onAddToPlaylist,
}) => {
  const [newName, setNewName] = useState('');
  const [addedIds, setAddedIds] = useState<string[]>([]);

  if (!open || !video) return null;

  const handleCreate = async () => {
    if (!newName.trim()) return;
    const pl = await onCreatePlaylist(newName.trim());
    await onAddToPlaylist(pl.id);
    setAddedIds((prev) => [...prev, pl.id]);
    setNewName('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#141820] overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-neutral-200 dark:border-white/8">
          <h3 className="font-display text-base font-semibold">Save to playlist</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-white/10 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {playlists.length === 0 ? (
              <p className="text-xs text-neutral-500 py-3 text-center">No playlists yet. Create one below.</p>
            ) : (
              playlists.map((pl) => {
                const done = addedIds.includes(pl.id);
                return (
                  <button
                    key={pl.id}
                    onClick={async () => {
                      await onAddToPlaylist(pl.id);
                      setAddedIds((prev) => [...prev, pl.id]);
                    }}
                    className="w-full px-3 py-2.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-white/[0.06] flex items-center justify-between text-sm cursor-pointer"
                  >
                    <span className="truncate">{pl.name}</span>
                    {done ? (
                      <Check className="w-4 h-4 text-amber-500 shrink-0" />
                    ) : (
                      <span className="text-xs font-mono text-neutral-500">{pl.videoCount}</span>
                    )}
                  </button>
                );
              })
            )}
          </div>

          <div className="flex items-center gap-2 pt-2 border-t border-neutral-100 dark:border-white/8">
            <input
              maxLength={LIMITS.PLAYLIST_NAME_MAX}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New playlist name"
              className="flex-1 px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/[0.04] focus:outline-none focus:border-amber-500"
            />
            <button
              onClick={handleCreate}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg bg-amber-500 text-[#0C0F14] hover:bg-amber-400 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
