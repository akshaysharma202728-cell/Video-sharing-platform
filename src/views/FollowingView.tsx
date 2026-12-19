import React, { useMemo } from 'react';
import { Bell, BellOff, UserMinus } from 'lucide-react';
import { Channel, NotificationLevel, UserSubscription, VideoItem } from '../types';
import { formatCount, formatDuration, formatRelativeTime } from '../lib/format';
import { MediaThumb } from '../components/MediaThumb';
import { useAuth } from '../context/AuthContext';

interface FollowingViewProps {
  subscriptions: UserSubscription[];
  channels: Channel[];
  videos: VideoItem[];
  onWatchVideo: (video: VideoItem) => void;
  onOpenReels: (videoId: string) => void;
  onOpenChannel: (channelId: string) => void;
  onUnsubscribe: (channel: Channel) => void;
  onChangeNotifications: (channel: Channel, level: NotificationLevel) => void;
  onExploreDiscover: () => void;
}

export const FollowingView: React.FC<FollowingViewProps> = ({
  subscriptions,
  channels,
  videos,
  onWatchVideo,
  onOpenReels,
  onOpenChannel,
  onUnsubscribe,
  onChangeNotifications,
  onExploreDiscover,
}) => {
  const { user, signInWithGoogle } = useAuth();

  const subIds = useMemo(() => new Set(subscriptions.map((s) => s.channelId)), [subscriptions]);
  const feedVideos = useMemo(
    () => videos.filter((v) => v.visibility === 'public' && subIds.has(v.channelId)),
    [videos, subIds]
  );

  if (!user) {
    return (
      <div className="max-w-lg mx-auto py-24 px-6 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold">Follow your favorite creators</h1>
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          Sign in with your Gmail account to subscribe to channels and keep a personal feed of new videos and reels.
        </p>
        <button
          onClick={signInWithGoogle}
          className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-amber-500 text-[#0C0F14] hover:bg-amber-400 cursor-pointer"
        >
          Sign in with Google
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-neutral-200 dark:border-white/8 pb-6">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">Following</h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1 tabular-nums">
            {subscriptions.length} subscribed {subscriptions.length === 1 ? 'channel' : 'channels'}
          </p>
        </div>
      </div>

      {subscriptions.length === 0 ? (
        <div className="py-16 px-6 text-center rounded-2xl border border-neutral-200 dark:border-white/8 bg-white/50 dark:bg-white/[0.02] space-y-4">
          <p className="font-display text-xl font-medium">Your feed is quiet right now</p>
          <p className="text-sm text-neutral-500 max-w-md mx-auto">
            Subscribe to creators across Discover and Reels to see their latest uploads right here.
          </p>
          <button
            onClick={onExploreDiscover}
            className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-amber-500 text-[#0C0F14] hover:bg-amber-400 cursor-pointer"
          >
            Browse Discover
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Feed Grid */}
          <div className="lg:col-span-8 space-y-5">
            <h2 className="font-display text-lg font-semibold">Latest from your channels</h2>
            {feedVideos.length === 0 ? (
              <p className="text-sm text-neutral-500 py-8">No public uploads from your subscribed channels yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {feedVideos.map((v) => (
                  <article key={v.id} className="group space-y-2.5">
                    <button
                      onClick={() => (v.format === 'reel' ? onOpenReels(v.id) : onWatchVideo(v))}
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
                      onClick={() => (v.format === 'reel' ? onOpenReels(v.id) : onWatchVideo(v))}
                      className="text-sm font-semibold line-clamp-2 cursor-pointer group-hover:text-amber-500"
                    >
                      {v.title}
                    </h3>
                    <p className="text-xs text-neutral-500 tabular-nums">
                      {v.channelName} · {formatCount(v.viewsCount)} views · {v.createdLabel || formatRelativeTime(v.createdAt)}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* Manage Subscriptions Panel */}
          <aside className="lg:col-span-4 space-y-4">
            <h2 className="font-display text-lg font-semibold">Manage Subscriptions</h2>
            <div className="rounded-2xl border border-neutral-200 dark:border-white/8 bg-white dark:bg-[#12161E] divide-y divide-neutral-100 dark:divide-white/6">
              {subscriptions.map((sub) => {
                const ch = channels.find((c) => c.id === sub.channelId) || {
                  id: sub.channelId,
                  ownerId: '',
                  name: sub.channelName,
                  handle: sub.channelHandle,
                  description: '',
                  category: 'Cinema' as const,
                  avatarColor: sub.channelAvatarColor,
                  bannerStyle: 'obsidian',
                  subscriberCount: 0,
                  totalViews: 0,
                  videoCount: 0,
                  monetizationEnabled: false,
                  createdAt: sub.createdAt,
                  updatedAt: sub.createdAt,
                  isShowcase: sub.channelId.startsWith('ch_pass') || sub.channelId.startsWith('ch_signal') || sub.channelId.startsWith('ch_ember') || sub.channelId.startsWith('ch_loft') || sub.channelId.startsWith('ch_wheel'),
                };
                return (
                  <div key={sub.channelId} className="p-4 flex items-center justify-between gap-3">
                    <button
                      onClick={() => onOpenChannel(sub.channelId)}
                      className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                    >
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-display font-bold text-sm shrink-0"
                        style={{ backgroundColor: sub.channelAvatarColor }}
                      >
                        {sub.channelName.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{sub.channelName}</p>
                        <p className="text-xs text-neutral-500 truncate">{sub.channelHandle}</p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() =>
                          onChangeNotifications(ch, sub.notifications === 'all' ? 'none' : 'all')
                        }
                        className="p-2 rounded-lg border border-neutral-200 dark:border-white/10 hover:bg-neutral-100 dark:hover:bg-white/[0.06] cursor-pointer"
                        title={sub.notifications === 'all' ? 'Mute notifications' : 'Enable all notifications'}
                      >
                        {sub.notifications === 'none' ? (
                          <BellOff className="w-3.5 h-3.5 text-neutral-500" />
                        ) : (
                          <Bell className="w-3.5 h-3.5 text-amber-500" />
                        )}
                      </button>
                      <button
                        onClick={() => onUnsubscribe(ch)}
                        className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-white/10 text-neutral-600 dark:text-neutral-300 hover:text-rose-500 hover:border-rose-500/40 cursor-pointer"
                        title="Unsubscribe"
                      >
                        <UserMinus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
