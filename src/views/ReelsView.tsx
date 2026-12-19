import React, { useEffect, useState } from 'react';
import {
  ChevronUp,
  ChevronDown,
  ThumbsUp,
  MessageSquare,
  Share2,
  Bookmark,
  Volume2,
  VolumeX,
  Check,
  X,
  Send,
} from 'lucide-react';
import { Channel, VideoComment, VideoItem } from '../types';
import { formatCount, parseEmbedUrl } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { addVideoComment, listenVideoComments, setVideoReaction } from '../services/storageService';

interface ReelsViewProps {
  reels: VideoItem[];
  channels: Channel[];
  initialVideoId?: string;
  subscribedIds: Set<string>;
  savedIds: Set<string>;
  onToggleSubscribe: (channel: Channel) => void;
  onToggleWatchLater: (video: VideoItem) => void;
  onOpenChannel: (channelId: string) => void;
  onVideoCountsChange: (videoId: string, delta: { likes?: number; comments?: number }) => void;
  onNotify: (msg: string) => void;
}

export const ReelsView: React.FC<ReelsViewProps> = ({
  reels,
  channels,
  initialVideoId,
  subscribedIds,
  savedIds,
  onToggleSubscribe,
  onToggleWatchLater,
  onOpenChannel,
  onVideoCountsChange,
  onNotify,
}) => {
  const { user, signInWithGoogle } = useAuth();
  const [index, setIndex] = useState(() => {
    if (!initialVideoId) return 0;
    const found = reels.findIndex((r) => r.id === initialVideoId);
    return found >= 0 ? found : 0;
  });
  const [muted, setMuted] = useState(true);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [comments, setComments] = useState<VideoComment[]>([]);
  const [commentInput, setCommentInput] = useState('');

  const current = reels[index];
  const currentChannel = channels.find((c) => c.id === current?.channelId) || (current
    ? {
        id: current.channelId,
        ownerId: current.ownerId,
        name: current.channelName,
        handle: current.channelHandle,
        description: '',
        category: current.category,
        avatarColor: current.channelAvatarColor,
        bannerStyle: 'obsidian',
        subscriberCount: 0,
        totalViews: current.viewsCount,
        videoCount: 1,
        monetizationEnabled: current.monetized,
        createdAt: current.createdAt,
        updatedAt: current.updatedAt,
        isShowcase: current.isShowcase,
      }
    : null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (drawerOpen) return;
      if (e.key === 'ArrowDown' && index < reels.length - 1) setIndex((i) => i + 1);
      if (e.key === 'ArrowUp' && index > 0) setIndex((i) => i - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, reels.length, drawerOpen]);

  useEffect(() => {
    if (!current || !drawerOpen) return;
    const unsub = listenVideoComments(current.id, setComments);
    return unsub;
  }, [current, drawerOpen]);

  if (!current || !currentChannel) {
    return (
      <div className="max-w-lg mx-auto py-24 text-center space-y-2 px-6">
        <h2 className="font-display text-2xl font-semibold">No reels yet</h2>
        <p className="text-sm text-neutral-500">Upload your first vertical 9:16 reel from Creator Studio.</p>
      </div>
    );
  }

  const parsed = parseEmbedUrl(current.videoUrl);
  const isLiked = likedIds.has(current.id);
  const isSubbed = subscribedIds.has(currentChannel.id);
  const isSaved = savedIds.has(current.id);

  const handleLike = async () => {
    if (!user) {
      await signInWithGoogle();
      return;
    }
    const nextLiked = !isLiked;
    setLikedIds((prev) => {
      const s = new Set(prev);
      if (nextLiked) s.add(current.id);
      else s.delete(current.id);
      return s;
    });
    onVideoCountsChange(current.id, { likes: nextLiked ? 1 : -1 });
    await setVideoReaction({
      video: current,
      uid: user.uid,
      prev: nextLiked ? null : 'like',
      next: nextLiked ? 'like' : null,
    });
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (!commentInput.trim()) return;
    await addVideoComment({
      video: current,
      authorId: user.uid,
      authorName: user.displayName || user.email?.split('@')[0] || 'Viewer',
      authorPhotoURL: user.photoURL || undefined,
      text: commentInput,
    });
    onVideoCountsChange(current.id, { comments: 1 });
    setCommentInput('');
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 py-6 flex items-center justify-center gap-6 min-h-[calc(100vh-80px)]">
      {/* Vertical 9:16 Reel Stage */}
      <div className="relative flex items-end gap-4">
        <div className="relative w-[min(92vw,410px)] h-[min(80vh,730px)] rounded-2xl overflow-hidden bg-black border border-white/10 shadow-2xl">
          {parsed.type === 'video' ? (
            <video
              key={current.id}
              src={parsed.src}
              autoPlay
              loop
              muted={muted}
              playsInline
              className="w-full h-full object-cover"
            />
          ) : (
            <img
              key={current.id}
              src={current.thumbnailUrl}
              alt={current.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          )}

          {/* Top Controls */}
          <div className="absolute inset-x-0 top-0 p-4 flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent">
            <span className="text-xs font-mono tabular-nums text-white/90">
              {index + 1} / {reels.length}
            </span>
            <button
              onClick={() => setMuted((m) => !m)}
              className="p-2 rounded-full bg-black/50 text-white hover:bg-black/70 cursor-pointer"
              aria-label="Toggle mute"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>

          {/* Bottom Info Overlay */}
          <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/90 via-black/45 to-transparent space-y-3 text-white">
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => onOpenChannel(currentChannel.id)}
                className="w-9 h-9 rounded-full flex items-center justify-center font-display font-bold text-xs text-white cursor-pointer shrink-0"
                style={{ backgroundColor: currentChannel.avatarColor }}
              >
                {currentChannel.name.charAt(0)}
              </button>
              <div className="min-w-0">
                <button
                  onClick={() => onOpenChannel(currentChannel.id)}
                  className="text-sm font-semibold hover:underline truncate block cursor-pointer"
                >
                  {currentChannel.handle}
                </button>
                <p className="text-[11px] text-white/70 tabular-nums">
                  {formatCount(current.viewsCount)} views
                </p>
              </div>
              <button
                onClick={() => onToggleSubscribe(currentChannel)}
                className={`ml-auto px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                  isSubbed ? 'bg-white/20 text-white' : 'bg-amber-500 text-[#0C0F14] hover:bg-amber-400'
                }`}
              >
                {isSubbed ? (
                  <span className="inline-flex items-center gap-1"><Check className="w-3 h-3" /> Subscribed</span>
                ) : (
                  'Subscribe'
                )}
              </button>
            </div>
            <p className="text-sm font-medium leading-snug">{current.title}</p>
            <p className="text-xs text-white/75 line-clamp-2">{current.description}</p>
          </div>
        </div>

        {/* Right Action Rail */}
        <div className="flex flex-col items-center gap-4 pb-6">
          <button
            onClick={handleLike}
            className="flex flex-col items-center gap-1 cursor-pointer group"
          >
            <div className={`w-11 h-11 rounded-full flex items-center justify-center border transition-colors ${
              isLiked
                ? 'bg-amber-500 border-amber-500 text-[#0C0F14]'
                : 'bg-white dark:bg-[#161B24] border-neutral-200 dark:border-white/10 group-hover:border-amber-500'
            }`}>
              <ThumbsUp className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-mono tabular-nums">{formatCount(current.likesCount)}</span>
          </button>

          <button
            onClick={() => setDrawerOpen((d) => !d)}
            className="flex flex-col items-center gap-1 cursor-pointer group"
          >
            <div className="w-11 h-11 rounded-full flex items-center justify-center bg-white dark:bg-[#161B24] border border-neutral-200 dark:border-white/10 group-hover:border-amber-500">
              <MessageSquare className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-mono tabular-nums">{formatCount(current.commentsCount)}</span>
          </button>

          <button
            onClick={() => onToggleWatchLater(current)}
            className="flex flex-col items-center gap-1 cursor-pointer group"
          >
            <div className={`w-11 h-11 rounded-full flex items-center justify-center border transition-colors ${
              isSaved
                ? 'bg-amber-500/20 border-amber-500 text-amber-500'
                : 'bg-white dark:bg-[#161B24] border-neutral-200 dark:border-white/10 group-hover:border-amber-500'
            }`}>
              <Bookmark className="w-4 h-4" />
            </div>
            <span className="text-[11px]">Save</span>
          </button>

          <button
            onClick={() => {
              navigator.clipboard?.writeText(`${window.location.origin}#reels/${current.id}`).catch(() => {});
              onNotify('Reel link copied');
            }}
            className="flex flex-col items-center gap-1 cursor-pointer group"
          >
            <div className="w-11 h-11 rounded-full flex items-center justify-center bg-white dark:bg-[#161B24] border border-neutral-200 dark:border-white/10 group-hover:border-amber-500">
              <Share2 className="w-4 h-4" />
            </div>
            <span className="text-[11px]">Share</span>
          </button>

          {/* Up / Down Reel Navigation */}
          <div className="flex flex-col gap-1.5 pt-2">
            <button
              disabled={index === 0}
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              className="w-10 h-10 rounded-full border border-neutral-200 dark:border-white/10 flex items-center justify-center hover:bg-neutral-100 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
              aria-label="Previous reel"
            >
              <ChevronUp className="w-5 h-5" />
            </button>
            <button
              disabled={index >= reels.length - 1}
              onClick={() => setIndex((i) => Math.min(reels.length - 1, i + 1))}
              className="w-10 h-10 rounded-full border border-neutral-200 dark:border-white/10 flex items-center justify-center hover:bg-neutral-100 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
              aria-label="Next reel"
            >
              <ChevronDown className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Live Comments Drawer */}
      {drawerOpen && (
        <aside className="hidden lg:flex flex-col w-80 h-[min(80vh,730px)] rounded-2xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#141820] overflow-hidden">
          <div className="px-5 py-4 border-b border-neutral-200 dark:border-white/8 flex items-center justify-between">
            <h3 className="font-display text-base font-semibold">Comments</h3>
            <button onClick={() => setDrawerOpen(false)} className="p-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-white/10 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 p-4 space-y-4 overflow-y-auto">
            {comments.length === 0 ? (
              <p className="text-xs text-neutral-500 text-center py-8">Start the conversation on this reel.</p>
            ) : (
              comments.map((c) => (
                <div key={c.id} className="space-y-1 text-sm">
                  <p className="text-xs font-semibold">{c.authorName}</p>
                  <p className="text-neutral-600 dark:text-neutral-300 text-xs leading-relaxed">{c.text}</p>
                </div>
              ))
            )}
          </div>
          <form onSubmit={handlePostComment} className="p-3 border-t border-neutral-200 dark:border-white/8 flex items-center gap-2">
            <input
              value={commentInput}
              onChange={(e) => setCommentInput(e.target.value)}
              placeholder={user ? 'Add comment...' : 'Sign in to comment'}
              className="flex-1 px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/[0.04] focus:outline-none focus:border-amber-500"
            />
            <button type="submit" className="p-2 rounded-lg bg-amber-500 text-[#0C0F14] cursor-pointer">
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </aside>
      )}
    </div>
  );
};
