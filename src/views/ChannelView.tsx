import React, { useMemo, useState } from 'react';
import { Bell, Check, Heart, Upload, ArrowLeft } from 'lucide-react';
import { Channel, VideoItem } from '../types';
import { BANNER_STYLES, formatCount, formatDuration, formatRelativeTime } from '../lib/format';
import { MediaThumb } from '../components/MediaThumb';
import { useAuth } from '../context/AuthContext';

interface ChannelViewProps {
  channel: Channel;
  videos: VideoItem[];
  isSubscribed: boolean;
  onBack: () => void;
  onToggleSubscribe: (channel: Channel) => void;
  onOpenSupportModal: (channel: Channel) => void;
  onOpenUpload: () => void;
  onWatchVideo: (video: VideoItem) => void;
  onOpenReels: (videoId: string) => void;
}

export const ChannelView: React.FC<ChannelViewProps> = ({
  channel,
  videos,
  isSubscribed,
  onBack,
  onToggleSubscribe,
  onOpenSupportModal,
  onOpenUpload,
  onWatchVideo,
  onOpenReels,
}) => {
  const { user } = useAuth();
  const [tab, setTab] = useState<'videos' | 'reels' | 'about'>('videos');
  const isOwner = user?.uid === channel.ownerId;

  const channelVideos = useMemo(
    () => videos.filter((v) => v.channelId === channel.id && v.format === 'video' && (isOwner || v.visibility === 'public')),
    [videos, channel.id, isOwner]
  );

  const channelReels = useMemo(
    () => videos.filter((v) => v.channelId === channel.id && v.format === 'reel' && (isOwner || v.visibility === 'public')),
    [videos, channel.id, isOwner]
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-[#14171D] dark:hover:text-white cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back
      </button>

      {/* Channel Header Banner */}
      <section className="rounded-2xl overflow-hidden border border-neutral-200 dark:border-white/8 bg-white dark:bg-[#12161E]">
        <div className={`h-36 sm:h-48 bg-gradient-to-r ${BANNER_STYLES[channel.bannerStyle] || BANNER_STYLES.obsidian}`} />
        <div className="p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-5">
            <div
              className="w-20 h-20 rounded-2xl flex items-center justify-center text-white font-display font-bold text-3xl shrink-0 shadow-lg -mt-12 md:-mt-0 border-4 border-white dark:border-[#12161E]"
              style={{ backgroundColor: channel.avatarColor }}
            >
              {channel.name.charAt(0)}
            </div>
            <div className="space-y-1">
              <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">{channel.name}</h1>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
                {channel.handle} · {formatCount(channel.subscriberCount)} subscribers · {formatCount(channel.totalViews)} views · {channel.videoCount} uploads
              </p>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 max-w-2xl line-clamp-2 pt-1">
                {channel.description || 'Creator channel on FrameStage.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {isOwner ? (
              <button
                onClick={onOpenUpload}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-amber-500 text-[#0C0F14] hover:bg-amber-400 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Upload Video / Reel
              </button>
            ) : (
              <>
                <button
                  onClick={() => onToggleSubscribe(channel)}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg cursor-pointer transition-colors ${
                    isSubscribed
                      ? 'bg-neutral-200 dark:bg-white/[0.1] text-[#14171D] dark:text-white'
                      : 'bg-amber-500 text-[#0C0F14] hover:bg-amber-400'
                  }`}
                >
                  {isSubscribed ? <Check className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
                  {isSubscribed ? 'Subscribed' : 'Subscribe'}
                </button>
                <button
                  onClick={() => onOpenSupportModal(channel)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-neutral-200 dark:border-white/15 hover:border-amber-500/50 cursor-pointer"
                >
                  <Heart className="w-4 h-4 text-amber-500" />
                  Join / Thanks
                </button>
              </>
            )}
          </div>
        </div>

        {/* Channel Tabs */}
        <div className="px-6 sm:px-8 border-t border-neutral-200 dark:border-white/8 flex items-center gap-6 text-sm font-medium">
          {([
            { id: 'videos', label: `Videos (${channelVideos.length})` },
            { id: 'reels', label: `Reels (${channelReels.length})` },
            { id: 'about', label: 'About' },
          ] as const).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`relative py-3.5 cursor-pointer transition-colors ${
                tab === t.id ? 'text-[#14171D] dark:text-white' : 'text-neutral-500 hover:text-[#14171D] dark:hover:text-white'
              }`}
            >
              {t.label}
              {tab === t.id && <span className="absolute inset-x-0 bottom-0 h-[2px] bg-amber-500" />}
            </button>
          ))}
        </div>
      </section>

      {tab === 'videos' && (
        channelVideos.length === 0 ? (
          <div className="py-16 text-center rounded-2xl border border-neutral-200 dark:border-white/8 text-sm text-neutral-500">
            No landscape videos published on this channel yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {channelVideos.map((v) => (
              <article key={v.id} className="group space-y-2.5">
                <button
                  onClick={() => onWatchVideo(v)}
                  className="w-full rounded-xl overflow-hidden border border-neutral-200/70 dark:border-white/8 cursor-pointer"
                >
                  <MediaThumb
                    src={v.thumbnailUrl}
                    alt={v.title}
                    format="video"
                    accentGradient={v.visualAccent}
                    showDuration={formatDuration(v.durationSeconds)}
                  />
                </button>
                <h3
                  onClick={() => onWatchVideo(v)}
                  className="text-sm font-semibold line-clamp-2 cursor-pointer group-hover:text-amber-500"
                >
                  {v.title}
                </h3>
                <p className="text-xs text-neutral-500 tabular-nums">
                  {formatCount(v.viewsCount)} views · {v.createdLabel || formatRelativeTime(v.createdAt)}
                </p>
              </article>
            ))}
          </div>
        )
      )}

      {tab === 'reels' && (
        channelReels.length === 0 ? (
          <div className="py-16 text-center rounded-2xl border border-neutral-200 dark:border-white/8 text-sm text-neutral-500">
            No vertical reels published yet.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {channelReels.map((r) => (
              <button
                key={r.id}
                onClick={() => onOpenReels(r.id)}
                className="group text-left space-y-2 cursor-pointer"
              >
                <div className="rounded-xl overflow-hidden border border-neutral-200/70 dark:border-white/8">
                  <MediaThumb
                    src={r.thumbnailUrl}
                    alt={r.title}
                    format="reel"
                    accentGradient={r.visualAccent}
                    showDuration={formatDuration(r.durationSeconds)}
                  />
                </div>
                <p className="text-xs font-medium line-clamp-2 group-hover:text-amber-500">{r.title}</p>
              </button>
            ))}
          </div>
        )
      )}

      {tab === 'about' && (
        <div className="max-w-2xl p-6 rounded-2xl border border-neutral-200 dark:border-white/8 bg-white dark:bg-[#12161E] space-y-4">
          <h2 className="font-display text-lg font-semibold">About {channel.name}</h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed whitespace-pre-line">
            {channel.description || 'No bio added yet.'}
          </p>
          <div className="pt-4 border-t border-neutral-100 dark:border-white/8 grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm tabular-nums">
            <div>
              <p className="text-xs text-neutral-500">Category</p>
              <p className="font-medium mt-0.5">{channel.category}</p>
            </div>
            <div>
              <p className="text-xs text-neutral-500">Total Views</p>
              <p className="font-medium mt-0.5">{formatCount(channel.totalViews)}</p>
            </div>
            <div>
              <p className="text-xs text-neutral-500">Partner Status</p>
              <p className="font-medium mt-0.5">{channel.monetizationEnabled ? 'Monetized' : 'Standard'}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
