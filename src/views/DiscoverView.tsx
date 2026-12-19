import React, { useMemo, useState } from 'react';
import { Play, Search, ArrowRight, Upload, Bell, Check } from 'lucide-react';
import { CATEGORIES, Category, Channel, VideoFormat, VideoItem } from '../types';
import { formatCount, formatDuration, formatRelativeTime } from '../lib/format';
import { MediaThumb } from '../components/MediaThumb';

interface DiscoverViewProps {
  videos: VideoItem[];
  channels: Channel[];
  subscribedIds: Set<string>;
  onWatchVideo: (video: VideoItem) => void;
  onOpenReels: (startVideoId?: string) => void;
  onOpenChannel: (channelId: string) => void;
  onToggleSubscribe: (channel: Channel) => void;
  onOpenUpload: () => void;
}

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  videos,
  channels,
  subscribedIds,
  onWatchVideo,
  onOpenReels,
  onOpenChannel,
  onToggleSubscribe,
  onOpenUpload,
}) => {
  const [search, setSearch] = useState('');
  const [formatFilter, setFormatFilter] = useState<'all' | VideoFormat>('all');
  const [activeCategory, setActiveCategory] = useState<'All' | Category>('All');

  const spotlight = useMemo(() => {
    return (
      videos.find((v) => v.format === 'video' && v.thumbnailUrl) ||
      videos.find((v) => v.format === 'video') ||
      videos[0]
    );
  }, [videos]);

  const spotlightChannel = useMemo(
    () => channels.find((c) => c.id === spotlight?.channelId),
    [channels, spotlight]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return videos.filter((v) => {
      if (v.visibility !== 'public') return false;
      if (formatFilter !== 'all' && v.format !== formatFilter) return false;
      if (activeCategory !== 'All' && v.category !== activeCategory) return false;
      if (q) {
        return (
          v.title.toLowerCase().includes(q) ||
          v.channelName.toLowerCase().includes(q) ||
          v.category.toLowerCase().includes(q) ||
          v.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [videos, search, formatFilter, activeCategory]);

  const longVideos = useMemo(
    () => filtered.filter((v) => v.format === 'video'),
    [filtered]
  );

  const reelsList = useMemo(
    () => filtered.filter((v) => v.format === 'reel'),
    [filtered]
  );

  const showSpotlight = !search && activeCategory === 'All' && formatFilter === 'all' && spotlight;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-10">
      {/* Editorial Screening Spotlight (Distinct from YouTube's flat grid) */}
      {showSpotlight && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch rounded-2xl overflow-hidden border border-neutral-200/80 dark:border-white/8 bg-white dark:bg-[#12161E]">
          <button
            onClick={() => onWatchVideo(spotlight)}
            className="group lg:col-span-7 relative text-left cursor-pointer overflow-hidden"
          >
            <MediaThumb
              src={spotlight.thumbnailUrl}
              alt={spotlight.title}
              format="video"
              accentGradient={spotlight.visualAccent}
              showDuration={formatDuration(spotlight.durationSeconds)}
              className="w-full h-full lg:aspect-auto lg:min-h-[380px]"
            />
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-black/25">
              <div className="w-16 h-16 rounded-full bg-amber-500 text-[#0C0F14] flex items-center justify-center shadow-xl">
                <Play className="w-7 h-7 fill-current ml-0.5" />
              </div>
            </div>
          </button>

          <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                <span className="font-medium text-amber-600 dark:text-amber-400">Featured Screening</span>
                <span aria-hidden="true">·</span>
                <span>{spotlight.category}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatDuration(spotlight.durationSeconds)}</span>
              </div>

              <h1
                onClick={() => onWatchVideo(spotlight)}
                className="font-display text-2xl sm:text-3xl font-semibold leading-tight tracking-tight cursor-pointer hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
              >
                {spotlight.title}
              </h1>

              <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed line-clamp-3">
                {spotlight.description}
              </p>

              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => onOpenChannel(spotlight.channelId)}
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-display font-bold text-sm cursor-pointer shrink-0"
                  style={{ backgroundColor: spotlight.channelAvatarColor }}
                >
                  {spotlight.channelName.charAt(0)}
                </button>
                <div className="min-w-0">
                  <button
                    onClick={() => onOpenChannel(spotlight.channelId)}
                    className="text-sm font-semibold hover:text-amber-500 transition-colors truncate block cursor-pointer"
                  >
                    {spotlight.channelName}
                  </button>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
                    {formatCount(spotlight.viewsCount)} views · {spotlight.createdLabel || formatRelativeTime(spotlight.createdAt)}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-neutral-100 dark:border-white/8">
              <button
                onClick={() => onWatchVideo(spotlight)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-amber-500 text-[#0C0F14] hover:bg-amber-400 transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Watch now
              </button>
              {spotlightChannel && (
                <button
                  onClick={() => onToggleSubscribe(spotlightChannel)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                    subscribedIds.has(spotlightChannel.id)
                      ? 'border-neutral-300 dark:border-white/15 bg-neutral-100 dark:bg-white/[0.08] text-neutral-800 dark:text-neutral-100'
                      : 'border-neutral-200 dark:border-white/15 hover:bg-neutral-50 dark:hover:bg-white/[0.06]'
                  }`}
                >
                  {subscribedIds.has(spotlightChannel.id) ? (
                    <>
                      <Check className="w-4 h-4 text-amber-500" />
                      Subscribed
                    </>
                  ) : (
                    <>
                      <Bell className="w-4 h-4" />
                      Subscribe
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Workspace Toolbar: Search + Format Toggle + Publish Action */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center gap-3 justify-between">
          <div className="relative flex-1 max-w-xl">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search videos, reels, or creators..."
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#12161E] focus:outline-none focus:border-amber-500 transition-colors"
            />
          </div>

          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-neutral-200/70 dark:bg-white/[0.06] shrink-0">
              {([
                { id: 'all', label: 'All' },
                { id: 'video', label: 'Videos' },
                { id: 'reel', label: 'Reels' },
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFormatFilter(tab.id)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    formatFilter === tab.id
                      ? 'bg-white dark:bg-[#1F2633] text-[#14171D] dark:text-white shadow-sm'
                      : 'text-neutral-600 dark:text-neutral-400 hover:text-[#14171D] dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              onClick={onOpenUpload}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-neutral-200 dark:border-white/12 bg-white dark:bg-[#141820] hover:border-amber-500/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5 text-amber-500" />
              Publish
            </button>
          </div>
        </div>

        {/* Category Filter Strip */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {(['All', ...CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeCategory === cat
                  ? 'bg-[#14171D] text-white dark:bg-amber-500 dark:text-[#0C0F14]'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/70 dark:hover:bg-white/[0.06]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Vertical Reels Strip */}
      {reelsList.length > 0 && formatFilter !== 'video' && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold tracking-tight">Vertical Reels</h2>
            <button
              onClick={() => onOpenReels()}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
            >
              Open Reel Feed
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {reelsList.map((reel) => (
              <button
                key={reel.id}
                onClick={() => onOpenReels(reel.id)}
                className="group text-left space-y-2.5 cursor-pointer"
              >
                <div className="rounded-xl overflow-hidden border border-neutral-200/70 dark:border-white/8">
                  <MediaThumb
                    src={reel.thumbnailUrl}
                    alt={reel.title}
                    format="reel"
                    accentGradient={reel.visualAccent}
                    showDuration={formatDuration(reel.durationSeconds)}
                  />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-medium leading-snug line-clamp-2 group-hover:text-amber-500 transition-colors">
                    {reel.title}
                  </h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums truncate">
                    {reel.channelName} · {formatCount(reel.viewsCount)} views
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Long-form Video Grid */}
      {formatFilter !== 'reel' && (
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold tracking-tight">
              {search ? `Results for "${search}"` : activeCategory === 'All' ? 'Latest Releases' : `${activeCategory} Videos`}
            </h2>
            <span className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
              {longVideos.length} {longVideos.length === 1 ? 'video' : 'videos'}
            </span>
          </div>

          {longVideos.length === 0 ? (
            <div className="py-16 text-center rounded-2xl border border-neutral-200 dark:border-white/8 bg-white/50 dark:bg-white/[0.02] space-y-3">
              <p className="font-display text-lg font-medium">No videos match your filters</p>
              <p className="text-sm text-neutral-500">Try clearing the search query or switching categories.</p>
              <button
                onClick={() => {
                  setSearch('');
                  setActiveCategory('All');
                  setFormatFilter('all');
                }}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-neutral-300 dark:border-white/15 cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-8">
              {longVideos.map((video) => (
                <article key={video.id} className="group flex flex-col gap-3">
                  <button
                    onClick={() => onWatchVideo(video)}
                    className="rounded-xl overflow-hidden border border-neutral-200/70 dark:border-white/8 text-left cursor-pointer"
                  >
                    <MediaThumb
                      src={video.thumbnailUrl}
                      alt={video.title}
                      format="video"
                      accentGradient={video.visualAccent}
                      showDuration={formatDuration(video.durationSeconds)}
                    />
                  </button>

                  <div className="flex items-start gap-3">
                    <button
                      onClick={() => onOpenChannel(video.channelId)}
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-white font-display font-bold text-xs shrink-0 mt-0.5 cursor-pointer"
                      style={{ backgroundColor: video.channelAvatarColor }}
                      aria-label={video.channelName}
                    >
                      {video.channelName.charAt(0)}
                    </button>
                    <div className="min-w-0 space-y-1">
                      <h3
                        onClick={() => onWatchVideo(video)}
                        className="text-[15px] font-semibold leading-snug line-clamp-2 cursor-pointer group-hover:text-amber-500 transition-colors"
                      >
                        {video.title}
                      </h3>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 tabular-nums">
                        <button
                          onClick={() => onOpenChannel(video.channelId)}
                          className="hover:text-[#14171D] dark:hover:text-neutral-200 cursor-pointer"
                        >
                          {video.channelName}
                        </button>
                        <span aria-hidden="true">·</span>
                        <span>{formatCount(video.viewsCount)} views</span>
                        <span aria-hidden="true">·</span>
                        <span>{video.createdLabel || formatRelativeTime(video.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
