import React, { useEffect, useMemo, useState } from 'react';
import {
  ThumbsUp,
  ThumbsDown,
  Share2,
  Bookmark,
  Heart,
  Bell,
  BellOff,
  Check,
  ArrowLeft,
  Pin,
  Trash2,
  ListPlus,
  Send,
  Copy,
} from 'lucide-react';
import {
  Channel,
  Currency,
  NotificationLevel,
  VideoComment,
  VideoItem,
} from '../types';
import { formatCount, formatDuration, formatRelativeTime } from '../lib/format';
import { CinemaPlayer } from '../components/CinemaPlayer';
import { MediaThumb } from '../components/MediaThumb';
import { useAuth } from '../context/AuthContext';
import {
  addVideoComment,
  deleteVideoComment,
  getUserVideoReaction,
  incrementVideoView,
  likeVideoComment,
  listenVideoComments,
  recordWatchHistory,
  setVideoReaction,
  togglePinComment,
} from '../services/storageService';

interface WatchViewProps {
  video: VideoItem;
  channel: Channel | null;
  upNext: VideoItem[];
  isSubscribed: boolean;
  notificationLevel: NotificationLevel;
  isSaved: boolean;
  currency: Currency;
  onBack: () => void;
  onWatchVideo: (video: VideoItem) => void;
  onOpenChannel: (channelId: string) => void;
  onToggleSubscribe: (channel: Channel) => void;
  onChangeNotifications: (channel: Channel, level: NotificationLevel) => void;
  onToggleWatchLater: (video: VideoItem) => void;
  onOpenPlaylistModal: (video: VideoItem) => void;
  onOpenSupportModal: (channel: Channel) => void;
  onVideoCountsChange: (videoId: string, delta: { likes?: number; dislikes?: number; comments?: number; views?: number }) => void;
  onNotify: (msg: string) => void;
}

export const WatchView: React.FC<WatchViewProps> = ({
  video,
  channel,
  upNext,
  isSubscribed,
  notificationLevel,
  isSaved,
  onBack,
  onWatchVideo,
  onOpenChannel,
  onToggleSubscribe,
  onChangeNotifications,
  onToggleWatchLater,
  onOpenPlaylistModal,
  onOpenSupportModal,
  onVideoCountsChange,
  onNotify,
}) => {
  const { user, signInWithGoogle } = useAuth();
  const [theaterMode, setTheaterMode] = useState(false);
  const [expandedDesc, setExpandedDesc] = useState(false);
  const [reaction, setReaction] = useState<'like' | 'dislike' | null>(null);
  const [comments, setComments] = useState<VideoComment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [posting, setPosting] = useState(false);
  const [bellMenuOpen, setBellMenuOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [likedCommentIds, setLikedCommentIds] = useState<Set<string>>(new Set());

  const resolvedChannel: Channel = useMemo(
    () =>
      channel || {
        id: video.channelId,
        ownerId: video.ownerId,
        name: video.channelName,
        handle: video.channelHandle,
        description: '',
        category: video.category,
        avatarColor: video.channelAvatarColor,
        bannerStyle: 'obsidian',
        subscriberCount: 0,
        totalViews: video.viewsCount,
        videoCount: 1,
        monetizationEnabled: video.monetized,
        createdAt: video.createdAt,
        updatedAt: video.updatedAt,
        isShowcase: video.isShowcase,
      },
    [channel, video]
  );

  // Record view + history on load
  useEffect(() => {
    setExpandedDesc(false);
    setShareOpen(false);
    setBellMenuOpen(false);
    onVideoCountsChange(video.id, { views: 1 });
    if (user) {
      recordWatchHistory(user.uid, video, 0);
      getUserVideoReaction(video.id, user.uid).then(setReaction);
    } else {
      setReaction(null);
    }
    incrementVideoView(video);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video.id, user?.uid]);

  // Live comments stream
  useEffect(() => {
    const unsub = listenVideoComments(video.id, setComments);
    return unsub;
  }, [video.id]);

  const handleReact = async (target: 'like' | 'dislike') => {
    if (!user) {
      await signInWithGoogle();
      return;
    }
    const prev = reaction;
    const next = prev === target ? null : target;
    setReaction(next);

    let likes = 0;
    let dislikes = 0;
    if (prev === 'like') likes -= 1;
    if (prev === 'dislike') dislikes -= 1;
    if (next === 'like') likes += 1;
    if (next === 'dislike') dislikes += 1;
    onVideoCountsChange(video.id, { likes, dislikes });

    try {
      await setVideoReaction({ video, uid: user.uid, prev, next });
    } catch {
      setReaction(prev);
      onVideoCountsChange(video.id, { likes: -likes, dislikes: -dislikes });
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (!commentText.trim()) return;
    setPosting(true);
    try {
      await addVideoComment({
        video,
        authorId: user.uid,
        authorName: user.displayName || user.email?.split('@')[0] || 'Viewer',
        authorPhotoURL: user.photoURL || undefined,
        text: commentText,
      });
      onVideoCountsChange(video.id, { comments: 1 });
      setCommentText('');
    } finally {
      setPosting(false);
    }
  };

  const handleCopyShare = () => {
    const url = `${window.location.origin}${window.location.pathname}#watch/${video.id}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    onNotify('Video link copied to clipboard');
    setShareOpen(false);
  };

  const isVideoOwner = user?.uid === video.ownerId;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-[#14171D] dark:hover:text-white cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Discover
      </button>

      <div className={`grid grid-cols-1 gap-8 ${theaterMode ? '' : 'lg:grid-cols-12'}`}>
        {/* Primary Player & Metadata Column */}
        <div className={`space-y-5 ${theaterMode ? 'col-span-1' : 'lg:col-span-8'}`}>
          <CinemaPlayer
            video={video}
            theaterMode={theaterMode}
            onToggleTheater={() => setTheaterMode((t) => !t)}
            onProgress={(sec) => {
              if (user) recordWatchHistory(user.uid, video, sec);
            }}
            onEnded={() => {
              if (upNext[0]) onWatchVideo(upNext[0]);
            }}
          />

          <div className="space-y-4">
            <h1 className="font-display text-xl sm:text-2xl font-semibold leading-snug tracking-tight">
              {video.title}
            </h1>

            {/* Channel row + Action controls */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-white/8">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  onClick={() => onOpenChannel(resolvedChannel.id)}
                  className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-display font-bold text-base shrink-0 cursor-pointer"
                  style={{ backgroundColor: resolvedChannel.avatarColor }}
                >
                  {resolvedChannel.name.charAt(0)}
                </button>
                <div className="min-w-0 mr-2">
                  <button
                    onClick={() => onOpenChannel(resolvedChannel.id)}
                    className="text-sm font-semibold hover:text-amber-500 truncate block cursor-pointer"
                  >
                    {resolvedChannel.name}
                  </button>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
                    {formatCount(resolvedChannel.subscriberCount)} subscribers
                  </p>
                </div>

                {!isVideoOwner && (
                  <div className="relative flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => onToggleSubscribe(resolvedChannel)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                        isSubscribed
                          ? 'bg-neutral-200 dark:bg-white/[0.1] text-[#14171D] dark:text-white'
                          : 'bg-amber-500 text-[#0C0F14] hover:bg-amber-400'
                      }`}
                    >
                      {isSubscribed && <Check className="w-3.5 h-3.5" />}
                      {isSubscribed ? 'Subscribed' : 'Subscribe'}
                    </button>

                    {isSubscribed && (
                      <div className="relative">
                        <button
                          onClick={() => setBellMenuOpen((o) => !o)}
                          className="p-2 rounded-lg border border-neutral-200 dark:border-white/10 hover:bg-neutral-100 dark:hover:bg-white/[0.06] cursor-pointer"
                          aria-label="Notification preferences"
                        >
                          {notificationLevel === 'none' ? (
                            <BellOff className="w-4 h-4 text-neutral-500" />
                          ) : (
                            <Bell className={`w-4 h-4 ${notificationLevel === 'all' ? 'text-amber-500' : ''}`} />
                          )}
                        </button>
                        {bellMenuOpen && (
                          <div className="absolute left-0 top-11 w-44 rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#161B24] shadow-xl py-1.5 z-30">
                            {(['all', 'personalized', 'none'] as NotificationLevel[]).map((lvl) => (
                              <button
                                key={lvl}
                                onClick={() => {
                                  onChangeNotifications(resolvedChannel, lvl);
                                  setBellMenuOpen(false);
                                }}
                                className="w-full px-3.5 py-2 text-left text-xs hover:bg-neutral-100 dark:hover:bg-white/[0.06] flex items-center justify-between capitalize cursor-pointer"
                              >
                                {lvl}
                                {notificationLevel === lvl && <Check className="w-3.5 h-3.5 text-amber-500" />}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center rounded-lg border border-neutral-200 dark:border-white/10 overflow-hidden bg-white dark:bg-white/[0.03]">
                  <button
                    onClick={() => handleReact('like')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium cursor-pointer transition-colors ${
                      reaction === 'like'
                        ? 'text-amber-500 bg-amber-500/12'
                        : 'hover:bg-neutral-100 dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span className="tabular-nums">{formatCount(video.likesCount)}</span>
                  </button>
                  <div className="w-px h-5 bg-neutral-200 dark:bg-white/10" />
                  <button
                    onClick={() => handleReact('dislike')}
                    className={`px-3 py-2 text-xs cursor-pointer transition-colors ${
                      reaction === 'dislike'
                        ? 'text-rose-500 bg-rose-500/12'
                        : 'hover:bg-neutral-100 dark:hover:bg-white/[0.06]'
                    }`}
                    aria-label="Dislike"
                  >
                    <ThumbsDown className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  onClick={() => onOpenSupportModal(resolvedChannel)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-white/[0.03] hover:border-amber-500/50 cursor-pointer"
                >
                  <Heart className="w-3.5 h-3.5 text-amber-500" />
                  Thanks / Join
                </button>

                <button
                  onClick={() => onToggleWatchLater(video)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border cursor-pointer ${
                    isSaved
                      ? 'border-amber-500/50 bg-amber-500/12 text-amber-600 dark:text-amber-400'
                      : 'border-neutral-200 dark:border-white/10 bg-white dark:bg-white/[0.03] hover:bg-neutral-100 dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  {isSaved ? 'Saved' : 'Save'}
                </button>

                <button
                  onClick={() => onOpenPlaylistModal(video)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-white/[0.03] hover:bg-neutral-100 dark:hover:bg-white/[0.06] cursor-pointer"
                  aria-label="Add to playlist"
                >
                  <ListPlus className="w-3.5 h-3.5" />
                  Playlist
                </button>

                <div className="relative">
                  <button
                    onClick={() => setShareOpen((o) => !o)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-white/[0.03] hover:bg-neutral-100 dark:hover:bg-white/[0.06] cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    Share
                  </button>
                  {shareOpen && (
                    <div className="absolute right-0 top-11 w-56 p-3 rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#161B24] shadow-xl z-30 space-y-2">
                      <p className="text-xs font-medium">Share this stream</p>
                      <button
                        onClick={handleCopyShare}
                        className="w-full inline-flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-lg bg-amber-500 text-[#0C0F14] hover:bg-amber-400 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Copy link
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Description Panel */}
            <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-[#131720] border border-neutral-200/80 dark:border-white/8 space-y-2">
              <div className="text-xs font-medium text-neutral-600 dark:text-neutral-300 tabular-nums flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>{formatCount(video.viewsCount)} views</span>
                <span aria-hidden="true">·</span>
                <span>{video.createdLabel || formatRelativeTime(video.createdAt)}</span>
                <span aria-hidden="true">·</span>
                <span>{video.category}</span>
                {video.monetized && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-600 dark:text-amber-400">Partner Monetized</span>
                  </>
                )}
              </div>
              <p className={`text-sm text-neutral-700 dark:text-neutral-300 whitespace-pre-line leading-relaxed ${expandedDesc ? '' : 'line-clamp-3'}`}>
                {video.description || 'No description added by the creator.'}
              </p>
              {video.description.length > 160 && (
                <button
                  onClick={() => setExpandedDesc((e) => !e)}
                  className="text-xs font-semibold text-amber-600 dark:text-amber-400 cursor-pointer"
                >
                  {expandedDesc ? 'Show less' : 'Read more'}
                </button>
              )}
            </div>

            {/* Comments Section */}
            <section className="pt-4 space-y-5">
              <h2 className="font-display text-lg font-semibold tabular-nums">
                {comments.length} {comments.length === 1 ? 'Comment' : 'Comments'}
              </h2>

              <form onSubmit={handlePostComment} className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-amber-500/20 text-amber-500 font-semibold text-xs flex items-center justify-center shrink-0">
                  {user ? (user.displayName || user.email || 'U').charAt(0).toUpperCase() : '?'}
                </div>
                <div className="flex-1 flex flex-col sm:flex-row gap-2">
                  <input
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder={user ? 'Add a thoughtful comment...' : 'Sign in with Gmail to join the discussion'}
                    maxLength={800}
                    className="flex-1 px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#131720] focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="submit"
                    disabled={posting || (Boolean(user) && !commentText.trim())}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-lg bg-amber-500 text-[#0C0F14] hover:bg-amber-400 cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {user ? (posting ? 'Posting...' : 'Comment') : 'Sign in'}
                  </button>
                </div>
              </form>

              <div className="space-y-4">
                {comments.map((c) => {
                  const liked = likedCommentIds.has(c.id);
                  const canDelete = user?.uid === c.authorId || isVideoOwner;
                  return (
                    <div
                      key={c.id}
                      className="flex items-start gap-3 pb-4 border-b border-neutral-100 dark:border-white/6 last:border-0"
                    >
                      {c.authorPhotoURL ? (
                        <img
                          src={c.authorPhotoURL}
                          alt={c.authorName}
                          referrerPolicy="no-referrer"
                          className="w-8 h-8 rounded-lg object-cover shrink-0"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-lg bg-neutral-200 dark:bg-white/10 text-xs font-semibold flex items-center justify-center shrink-0">
                          {c.authorName.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-semibold">{c.authorName}</span>
                          <span className="text-neutral-500">
                            {c.createdLabel || formatRelativeTime(c.createdAt)}
                          </span>
                          {c.pinned && (
                            <span className="inline-flex items-center gap-1 text-amber-500 font-medium">
                              <Pin className="w-3 h-3" /> Pinned
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed break-words">
                          {c.text}
                        </p>
                        <div className="flex items-center gap-4 pt-1 text-xs text-neutral-500">
                          <button
                            onClick={() => {
                              const nextLiked = !liked;
                              setLikedCommentIds((prev) => {
                                const s = new Set(prev);
                                if (nextLiked) s.add(c.id);
                                else s.delete(c.id);
                                return s;
                              });
                              setComments((prev) =>
                                prev.map((row) =>
                                  row.id === c.id ? { ...row, likesCount: row.likesCount + (nextLiked ? 1 : -1) } : row
                                )
                              );
                              if (user) {
                                likeVideoComment(video.id, c.id, nextLiked ? 1 : -1);
                              }
                            }}
                            className={`inline-flex items-center gap-1 cursor-pointer ${liked ? 'text-amber-500' : 'hover:text-neutral-300'}`}
                          >
                            <ThumbsUp className="w-3 h-3" />
                            <span className="tabular-nums">{c.likesCount}</span>
                          </button>

                          {isVideoOwner && (
                            <button
                              onClick={() => togglePinComment(video.id, c.id, !c.pinned)}
                              className="inline-flex items-center gap-1 hover:text-amber-500 cursor-pointer"
                            >
                              <Pin className="w-3 h-3" />
                              {c.pinned ? 'Unpin' : 'Pin'}
                            </button>
                          )}

                          {canDelete && (
                            <button
                              onClick={async () => {
                                await deleteVideoComment(video.id, c.id);
                                onVideoCountsChange(video.id, { comments: -1 });
                              }}
                              className="inline-flex items-center gap-1 hover:text-rose-500 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>

        {/* Up Next Queue Column */}
        <aside className={`space-y-4 ${theaterMode ? 'col-span-1' : 'lg:col-span-4'}`}>
          <h2 className="font-display text-base font-semibold tracking-tight">Up Next</h2>
          <div className={`grid gap-3.5 ${theaterMode ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'}`}>
            {upNext.map((item) => (
              <button
                key={item.id}
                onClick={() => onWatchVideo(item)}
                className="group flex gap-3 text-left cursor-pointer"
              >
                <div className="w-40 shrink-0 rounded-lg overflow-hidden border border-neutral-200/70 dark:border-white/8">
                  <MediaThumb
                    src={item.thumbnailUrl}
                    alt={item.title}
                    format="video"
                    accentGradient={item.visualAccent}
                    showDuration={formatDuration(item.durationSeconds)}
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <h3 className="text-sm font-medium leading-snug line-clamp-2 group-hover:text-amber-500 transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                    {item.channelName}
                  </p>
                  <p className="text-[11px] text-neutral-500 tabular-nums">
                    {formatCount(item.viewsCount)} views · {item.createdLabel || formatRelativeTime(item.createdAt)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
};
