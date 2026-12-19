import React, { useEffect, useState } from 'react';
import { Trash2, Plus, Play } from 'lucide-react';
import {
  Playlist,
  PlaylistItem,
  SavedVideoItem,
  VideoItem,
  WatchHistoryItem,
} from '../types';
import { formatDuration } from '../lib/format';
import { MediaThumb } from '../components/MediaThumb';
import { useAuth } from '../context/AuthContext';
import {
  deleteHistoryItem,
  deletePlaylist,
  fetchPlaylistItems,
} from '../services/storageService';

interface LibraryViewProps {
  history: WatchHistoryItem[];
  savedVideos: SavedVideoItem[];
  playlists: Playlist[];
  allVideos: VideoItem[];
  onRefreshLibrary: () => void;
  onCreatePlaylist: (name: string) => Promise<Playlist>;
  onWatchVideo: (video: VideoItem) => void;
  onOpenReels: (videoId: string) => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  history,
  savedVideos,
  playlists,
  allVideos,
  onRefreshLibrary,
  onCreatePlaylist,
  onWatchVideo,
  onOpenReels,
}) => {
  const { user, signInWithGoogle } = useAuth();
  const [tab, setTab] = useState<'history' | 'watch_later' | 'liked' | 'playlists'>('history');
  const [newPlName, setNewPlName] = useState('');
  const [activePlaylist, setActivePlaylist] = useState<Playlist | null>(null);
  const [playlistItems, setPlaylistItems] = useState<PlaylistItem[]>([]);

  useEffect(() => {
    if (!user || !activePlaylist) {
      setPlaylistItems([]);
      return;
    }
    fetchPlaylistItems(user.uid, activePlaylist.id).then(setPlaylistItems);
  }, [user, activePlaylist]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto py-24 px-6 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold">Your personal library</h1>
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          Sign in with Google to save Watch Later lists, keep liked videos, revisit history, and curate playlists.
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

  const openItem = (videoId: string, format: 'video' | 'reel') => {
    const found = allVideos.find((v) => v.id === videoId);
    if (!found) return;
    if (format === 'reel') onOpenReels(found.id);
    else onWatchVideo(found);
  };

  const watchLaterList = savedVideos.filter((s) => s.listType === 'watch_later');
  const likedList = savedVideos.filter((s) => s.listType === 'liked');

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="space-y-4 border-b border-neutral-200 dark:border-white/8">
        <h1 className="font-display text-3xl font-semibold tracking-tight">Library</h1>
        <div className="flex items-center gap-6 text-sm font-medium overflow-x-auto no-scrollbar">
          {([
            { id: 'history', label: `History (${history.length})` },
            { id: 'watch_later', label: `Watch Later (${watchLaterList.length})` },
            { id: 'liked', label: `Liked (${likedList.length})` },
            { id: 'playlists', label: `Playlists (${playlists.length})` },
          ] as const).map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setTab(t.id);
                setActivePlaylist(null);
              }}
              className={`relative py-3 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                tab === t.id ? 'text-[#14171D] dark:text-white' : 'text-neutral-500 hover:text-[#14171D] dark:hover:text-white'
              }`}
            >
              {t.label}
              {tab === t.id && <span className="absolute inset-x-0 bottom-0 h-[2px] bg-amber-500" />}
            </button>
          ))}
        </div>
      </div>

      {tab === 'history' && (
        history.length === 0 ? (
          <p className="py-16 text-center text-sm text-neutral-500">Videos you watch will appear in your history.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {history.map((item) => (
              <div key={item.videoId} className="group space-y-2.5">
                <button
                  onClick={() => openItem(item.videoId, item.format)}
                  className="w-full rounded-xl overflow-hidden border border-neutral-200/70 dark:border-white/8 cursor-pointer"
                >
                  <MediaThumb
                    src={item.thumbnailUrl}
                    alt={item.title}
                    format="video"
                    showDuration={formatDuration(item.durationSeconds)}
                  />
                </button>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3
                      onClick={() => openItem(item.videoId, item.format)}
                      className="text-sm font-semibold line-clamp-2 cursor-pointer group-hover:text-amber-500"
                    >
                      {item.title}
                    </h3>
                    <p className="text-xs text-neutral-500 mt-0.5">{item.channelName}</p>
                  </div>
                  <button
                    onClick={async () => {
                      await deleteHistoryItem(user.uid, item.videoId);
                      onRefreshLibrary();
                    }}
                    className="p-1.5 text-neutral-400 hover:text-rose-500 cursor-pointer shrink-0"
                    aria-label="Remove from history"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {(tab === 'watch_later' || tab === 'liked') && (() => {
        const rows = tab === 'watch_later' ? watchLaterList : likedList;
        return rows.length === 0 ? (
          <p className="py-16 text-center text-sm text-neutral-500">
            {tab === 'watch_later' ? 'No videos saved for later yet.' : 'Videos you like will collect here.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {rows.map((item) => (
              <button
                key={item.videoId}
                onClick={() => openItem(item.videoId, item.format)}
                className="group text-left space-y-2.5 cursor-pointer"
              >
                <div className="rounded-xl overflow-hidden border border-neutral-200/70 dark:border-white/8">
                  <MediaThumb
                    src={item.thumbnailUrl}
                    alt={item.title}
                    format="video"
                    showDuration={formatDuration(item.durationSeconds)}
                  />
                </div>
                <h3 className="text-sm font-semibold line-clamp-2 group-hover:text-amber-500">{item.title}</h3>
                <p className="text-xs text-neutral-500">{item.channelName}</p>
              </button>
            ))}
          </div>
        );
      })()}

      {tab === 'playlists' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row gap-2 max-w-md">
            <input
              value={newPlName}
              onChange={(e) => setNewPlName(e.target.value)}
              placeholder="Create a new playlist..."
              maxLength={80}
              className="flex-1 px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#131720] focus:outline-none focus:border-amber-500"
            />
            <button
              onClick={async () => {
                if (!newPlName.trim()) return;
                await onCreatePlaylist(newPlName.trim());
                setNewPlName('');
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-amber-500 text-[#0C0F14] hover:bg-amber-400 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              Create
            </button>
          </div>

          {activePlaylist ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <button
                    onClick={() => setActivePlaylist(null)}
                    className="text-xs text-amber-500 hover:underline cursor-pointer mb-1"
                  >
                    ← All playlists
                  </button>
                  <h2 className="font-display text-xl font-semibold">{activePlaylist.name}</h2>
                </div>
              </div>
              {playlistItems.length === 0 ? (
                <p className="py-12 text-sm text-neutral-500">This playlist is empty. Save videos from the watch page.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {playlistItems.map((it) => (
                    <button
                      key={it.videoId}
                      onClick={() => openItem(it.videoId, it.format)}
                      className="group text-left space-y-2 cursor-pointer"
                    >
                      <div className="rounded-xl overflow-hidden border border-neutral-200/70 dark:border-white/8">
                        <MediaThumb src={it.thumbnailUrl} alt={it.title} showDuration={formatDuration(it.durationSeconds)} />
                      </div>
                      <p className="text-sm font-semibold line-clamp-2 group-hover:text-amber-500">{it.title}</p>
                      <p className="text-xs text-neutral-500">{it.channelName}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {playlists.map((pl) => (
                <div
                  key={pl.id}
                  className="p-5 rounded-2xl border border-neutral-200 dark:border-white/8 bg-white dark:bg-[#12161E] flex items-center justify-between gap-4"
                >
                  <button
                    onClick={() => setActivePlaylist(pl)}
                    className="text-left min-w-0 flex-1 cursor-pointer space-y-1"
                  >
                    <p className="font-display text-base font-semibold truncate">{pl.name}</p>
                    <p className="text-xs text-neutral-500 tabular-nums">
                      {pl.videoCount} {pl.videoCount === 1 ? 'item' : 'items'}
                    </p>
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setActivePlaylist(pl)}
                      className="p-2 rounded-lg bg-amber-500/15 text-amber-500 hover:bg-amber-500/25 cursor-pointer"
                      aria-label="Open playlist"
                    >
                      <Play className="w-4 h-4 fill-current" />
                    </button>
                    <button
                      onClick={async () => {
                        await deletePlaylist(user.uid, pl.id);
                        onRefreshLibrary();
                      }}
                      className="p-2 rounded-lg text-neutral-400 hover:text-rose-500 cursor-pointer"
                      aria-label="Delete playlist"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
