/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopNav } from './components/TopNav';
import {
  CreateChannelModal,
  SavePlaylistModal,
  SupportModal,
  UploadModal,
} from './components/Modals';
import { DiscoverView } from './views/DiscoverView';
import { WatchView } from './views/WatchView';
import { ReelsView } from './views/ReelsView';
import { ChannelView } from './views/ChannelView';
import { FollowingView } from './views/FollowingView';
import { LibraryView } from './views/LibraryView';
import { StudioView } from './views/StudioView';
import {
  AppRoute,
  Channel,
  NotificationLevel,
  Playlist,
  SavedVideoItem,
  UserSubscription,
  VideoItem,
  WatchHistoryItem,
} from './types';
import { SHOWCASE_CHANNELS, SHOWCASE_VIDEOS } from './data/showcaseCatalog';
import {
  addVideoToPlaylist,
  createCreatorChannel,
  createPlaylist,
  fetchOwnerVideos,
  fetchPlaylists,
  fetchPublicChannels,
  fetchPublicVideos,
  fetchSavedVideos,
  fetchWatchHistory,
  getShowcaseChannelSubDelta,
  listenUserSubscriptions,
  publishVideo,
  sendChannelSupport,
  toggleChannelSubscription,
  toggleWatchLater,
  updateSubscriptionNotifications,
} from './services/storageService';

const FrameStageApp: React.FC = () => {
  const { user, authReady, currency, setCurrency, signInWithGoogle, refreshProfile, authError } = useAuth();

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('framestage_theme');
      return saved ? saved === 'dark' : true;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('framestage_theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage restrictions
    }
  }, [darkMode]);

  const [route, setRoute] = useState<AppRoute>('discover');
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const [selectedReelId, setSelectedReelId] = useState<string | undefined>(undefined);
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null);

  // Cloud + Showcase merged data
  const [cloudChannels, setCloudChannels] = useState<Channel[]>([]);
  const [cloudVideos, setCloudVideos] = useState<VideoItem[]>([]);
  const [ownerVideos, setOwnerVideos] = useState<VideoItem[]>([]);
  const [sessionVideos, setSessionVideos] = useState<VideoItem[]>([]);
  const [subscriptions, setSubscriptions] = useState<UserSubscription[]>([]);
  const [history, setHistory] = useState<WatchHistoryItem[]>([]);
  const [savedVideos, setSavedVideos] = useState<SavedVideoItem[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);

  // Local optimistic count tweaks
  const [countOffsets, setCountOffsets] = useState<
    Record<string, { views?: number; likes?: number; dislikes?: number; comments?: number }>
  >({});

  // Modals & Toast
  const [createChannelOpen, setCreateChannelOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [supportChannel, setSupportChannel] = useState<Channel | null>(null);
  const [playlistVideo, setPlaylistVideo] = useState<VideoItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  useEffect(() => {
    if (authError) notify(authError);
  }, [authError, notify]);

  const loadPublicCatalog = useCallback(async () => {
    try {
      const [chs, vids] = await Promise.all([fetchPublicChannels(), fetchPublicVideos()]);
      setCloudChannels(chs);
      setCloudVideos(vids);
    } catch (err) {
      console.warn('Public catalog sync paused:', err);
    }
  }, []);

  const loadUserLibrary = useCallback(async () => {
    if (!user) {
      setHistory([]);
      setSavedVideos([]);
      setPlaylists([]);
      setOwnerVideos([]);
      return;
    }
    try {
      const [h, s, p, own] = await Promise.all([
        fetchWatchHistory(user.uid),
        fetchSavedVideos(user.uid),
        fetchPlaylists(user.uid),
        fetchOwnerVideos(user.uid),
      ]);
      setHistory(h);
      setSavedVideos(s);
      setPlaylists(p);
      setOwnerVideos(own);
    } catch (err) {
      console.warn('User library load paused:', err);
    }
  }, [user]);

  useEffect(() => {
    loadPublicCatalog();
  }, [loadPublicCatalog]);

  useEffect(() => {
    if (!authReady) return;
    loadUserLibrary();
    if (!user) {
      setSubscriptions([]);
      return;
    }
    const unsub = listenUserSubscriptions(user.uid, setSubscriptions);
    return unsub;
  }, [authReady, user, loadUserLibrary]);

  const refreshAll = useCallback(async () => {
    await Promise.all([loadPublicCatalog(), loadUserLibrary(), refreshProfile()]);
  }, [loadPublicCatalog, loadUserLibrary, refreshProfile]);

  // Merged catalog with session blob preview restoration
  const allChannels = useMemo(() => {
    const map = new Map<string, Channel>();
    for (const c of SHOWCASE_CHANNELS) {
      const delta = getShowcaseChannelSubDelta(c.id);
      map.set(c.id, { ...c, subscriberCount: Math.max(0, c.subscriberCount + delta) });
    }
    for (const c of cloudChannels) map.set(c.id, c);
    return Array.from(map.values());
  }, [cloudChannels, subscriptions]);

  const userChannel = useMemo(
    () => (user ? cloudChannels.find((c) => c.ownerId === user.uid) || null : null),
    [cloudChannels, user]
  );

  const allVideos = useMemo(() => {
    const sessionUrlMap = new Map(sessionVideos.map((v) => [v.id, v.videoUrl]));
    const map = new Map<string, VideoItem>();
    for (const v of SHOWCASE_VIDEOS) map.set(v.id, v);
    for (const v of cloudVideos) {
      map.set(v.id, { ...v, videoUrl: sessionUrlMap.get(v.id) || v.videoUrl });
    }
    for (const v of ownerVideos) {
      map.set(v.id, { ...v, videoUrl: sessionUrlMap.get(v.id) || v.videoUrl });
    }
    return Array.from(map.values()).map((v) => {
      const off = countOffsets[v.id];
      if (!off) return v;
      return {
        ...v,
        viewsCount: Math.max(0, v.viewsCount + (off.views || 0)),
        likesCount: Math.max(0, v.likesCount + (off.likes || 0)),
        dislikesCount: Math.max(0, v.dislikesCount + (off.dislikes || 0)),
        commentsCount: Math.max(0, v.commentsCount + (off.comments || 0)),
      };
    });
  }, [cloudVideos, ownerVideos, sessionVideos, countOffsets]);

  const subscribedIds = useMemo(() => new Set(subscriptions.map((s) => s.channelId)), [subscriptions]);
  const savedIds = useMemo(() => new Set(savedVideos.filter((s) => s.listType === 'watch_later').map((s) => s.videoId)), [savedVideos]);

  const handleVideoCountsChange = useCallback(
    (videoId: string, delta: { views?: number; likes?: number; dislikes?: number; comments?: number }) => {
      setCountOffsets((prev) => {
        const cur = prev[videoId] || {};
        return {
          ...prev,
          [videoId]: {
            views: (cur.views || 0) + (delta.views || 0),
            likes: (cur.likes || 0) + (delta.likes || 0),
            dislikes: (cur.dislikes || 0) + (delta.dislikes || 0),
            comments: (cur.comments || 0) + (delta.comments || 0),
          },
        };
      });
    },
    []
  );

  const handleToggleSubscribe = useCallback(
    async (channel: Channel) => {
      if (!user) {
        await signInWithGoogle();
        return;
      }
      const currently = subscribedIds.has(channel.id);
      const next = await toggleChannelSubscription({
        uid: user.uid,
        channel,
        currentlySubscribed: currently,
      });
      if (!channel.isShowcase) {
        setCloudChannels((prev) =>
          prev.map((c) =>
            c.id === channel.id ? { ...c, subscriberCount: Math.max(0, c.subscriberCount + (next ? 1 : -1)) } : c
          )
        );
      }
      notify(next ? `Subscribed to ${channel.name}` : `Unsubscribed from ${channel.name}`);
    },
    [user, signInWithGoogle, subscribedIds, notify]
  );

  const handleChangeNotifications = useCallback(
    async (channel: Channel, level: NotificationLevel) => {
      if (!user) return;
      await updateSubscriptionNotifications(user.uid, channel.id, Boolean(channel.isShowcase), level);
      notify(`Notifications set to ${level}`);
    },
    [user, notify]
  );

  const handleToggleWatchLater = useCallback(
    async (video: VideoItem) => {
      if (!user) {
        await signInWithGoogle();
        return;
      }
      const currently = savedIds.has(video.id);
      const next = await toggleWatchLater(user.uid, video, currently);
      await loadUserLibrary();
      notify(next ? 'Saved to Watch Later' : 'Removed from Watch Later');
    },
    [user, signInWithGoogle, savedIds, loadUserLibrary, notify]
  );

  const openWatchVideo = (video: VideoItem) => {
    setSelectedVideoId(video.id);
    setRoute('watch');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openReels = (startId?: string) => {
    setSelectedReelId(startId);
    setRoute('reels');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openChannel = (channelId: string) => {
    setSelectedChannelId(channelId);
    setRoute('channel');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenUploadGate = async () => {
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (!userChannel) {
      setCreateChannelOpen(true);
      return;
    }
    setUploadOpen(true);
  };

  const selectedVideo = useMemo(
    () => allVideos.find((v) => v.id === selectedVideoId) || null,
    [allVideos, selectedVideoId]
  );

  const selectedChannel = useMemo(
    () => allChannels.find((c) => c.id === selectedChannelId) || null,
    [allChannels, selectedChannelId]
  );

  const reelsList = useMemo(
    () => allVideos.filter((v) => v.format === 'reel' && v.visibility === 'public'),
    [allVideos]
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F5F2] text-[#14171D] dark:bg-[#0C0F14] dark:text-[#F2F1ED] transition-colors duration-200">
      <TopNav
        route={route}
        onNavigate={(r) => {
          setRoute(r);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        userChannel={userChannel}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((d) => !d)}
        onOpenUpload={handleOpenUploadGate}
        onOpenCreateChannel={() => (user ? setCreateChannelOpen(true) : signInWithGoogle())}
        onOpenChannel={openChannel}
      />

      <main className="flex-1">
        {route === 'discover' && (
          <DiscoverView
            videos={allVideos}
            channels={allChannels}
            subscribedIds={subscribedIds}
            onWatchVideo={openWatchVideo}
            onOpenReels={openReels}
            onOpenChannel={openChannel}
            onToggleSubscribe={handleToggleSubscribe}
            onOpenUpload={handleOpenUploadGate}
          />
        )}

        {route === 'watch' && selectedVideo && (
          <WatchView
            video={selectedVideo}
            channel={allChannels.find((c) => c.id === selectedVideo.channelId) || null}
            upNext={allVideos.filter((v) => v.id !== selectedVideo.id && v.format === 'video' && v.visibility === 'public').slice(0, 8)}
            isSubscribed={subscribedIds.has(selectedVideo.channelId)}
            notificationLevel={
              subscriptions.find((s) => s.channelId === selectedVideo.channelId)?.notifications || 'all'
            }
            isSaved={savedIds.has(selectedVideo.id)}
            currency={currency}
            onBack={() => setRoute('discover')}
            onWatchVideo={openWatchVideo}
            onOpenChannel={openChannel}
            onToggleSubscribe={handleToggleSubscribe}
            onChangeNotifications={handleChangeNotifications}
            onToggleWatchLater={handleToggleWatchLater}
            onOpenPlaylistModal={(v) => (user ? setPlaylistVideo(v) : signInWithGoogle())}
            onOpenSupportModal={(ch) => (user ? setSupportChannel(ch) : signInWithGoogle())}
            onVideoCountsChange={handleVideoCountsChange}
            onNotify={notify}
          />
        )}

        {route === 'reels' && (
          <ReelsView
            reels={reelsList}
            channels={allChannels}
            initialVideoId={selectedReelId}
            subscribedIds={subscribedIds}
            savedIds={savedIds}
            onToggleSubscribe={handleToggleSubscribe}
            onToggleWatchLater={handleToggleWatchLater}
            onOpenChannel={openChannel}
            onVideoCountsChange={handleVideoCountsChange}
            onNotify={notify}
          />
        )}

        {route === 'following' && (
          <FollowingView
            subscriptions={subscriptions}
            channels={allChannels}
            videos={allVideos}
            onWatchVideo={openWatchVideo}
            onOpenReels={openReels}
            onOpenChannel={openChannel}
            onUnsubscribe={handleToggleSubscribe}
            onChangeNotifications={handleChangeNotifications}
            onExploreDiscover={() => setRoute('discover')}
          />
        )}

        {route === 'library' && (
          <LibraryView
            history={history}
            savedVideos={savedVideos}
            playlists={playlists}
            allVideos={allVideos}
            onRefreshLibrary={loadUserLibrary}
            onCreatePlaylist={async (name) => {
              const pl = await createPlaylist(user!.uid, name, '');
              await loadUserLibrary();
              notify(`Created playlist "${name}"`);
              return pl;
            }}
            onWatchVideo={openWatchVideo}
            onOpenReels={openReels}
          />
        )}

        {route === 'studio' && (
          <StudioView
            channel={userChannel}
            ownerVideos={ownerVideos}
            currency={currency}
            onCurrencyChange={setCurrency}
            onOpenCreateChannel={() => setCreateChannelOpen(true)}
            onOpenUpload={handleOpenUploadGate}
            onRefreshData={refreshAll}
            onWatchVideo={openWatchVideo}
            onNotify={notify}
          />
        )}

        {route === 'channel' && selectedChannel && (
          <ChannelView
            channel={selectedChannel}
            videos={allVideos}
            isSubscribed={subscribedIds.has(selectedChannel.id)}
            onBack={() => setRoute('discover')}
            onToggleSubscribe={handleToggleSubscribe}
            onOpenSupportModal={(ch) => (user ? setSupportChannel(ch) : signInWithGoogle())}
            onOpenUpload={handleOpenUploadGate}
            onWatchVideo={openWatchVideo}
            onOpenReels={openReels}
          />
        )}
      </main>

      <footer className="border-t border-neutral-200/70 dark:border-white/6 mt-12">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-neutral-500">
          <span className="font-display font-semibold text-sm text-[#14171D] dark:text-[#F2F1ED]">FrameStage</span>
          <span>Independent video &amp; vertical reels studio · Gmail Sign-in · Creator Monetization</span>
        </div>
      </footer>

      {/* Modals */}
      <CreateChannelModal
        open={createChannelOpen}
        onClose={() => setCreateChannelOpen(false)}
        onCreate={async (data) => {
          if (!user) return;
          const ch = await createCreatorChannel({ ownerId: user.uid, ...data });
          await refreshAll();
          notify(`Channel "${ch.name}" created!`);
          setRoute('studio');
        }}
      />

      <UploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        channel={userChannel}
        onUpload={async (data) => {
          if (!user || !userChannel) return;
          const created = await publishVideo({
            channel: userChannel,
            ownerId: user.uid,
            ...data,
          });
          setSessionVideos((prev) => [created, ...prev]);
          await refreshAll();
          notify(`${data.format === 'reel' ? 'Reel' : 'Video'} published successfully!`);
        }}
      />

      <SupportModal
        open={Boolean(supportChannel)}
        onClose={() => setSupportChannel(null)}
        channel={supportChannel}
        currency={currency}
        onSubmit={async (data) => {
          if (!user || !supportChannel) return;
          await sendChannelSupport({
            channel: supportChannel,
            supporterId: user.uid,
            supporterName: user.displayName || user.email?.split('@')[0] || 'Supporter',
            ...data,
          });
          notify(`${data.type === 'membership' ? 'Joined' : 'Sent Super Thanks to'} ${supportChannel.name}`);
        }}
      />

      <SavePlaylistModal
        open={Boolean(playlistVideo)}
        onClose={() => setPlaylistVideo(null)}
        video={playlistVideo}
        playlists={playlists}
        onCreatePlaylist={async (name) => {
          const pl = await createPlaylist(user!.uid, name, '');
          await loadUserLibrary();
          return pl;
        }}
        onAddToPlaylist={async (playlistId) => {
          if (!user || !playlistVideo) return;
          await addVideoToPlaylist(user.uid, playlistId, playlistVideo);
          await loadUserLibrary();
          notify('Added to playlist');
        }}
      />

      {/* Quiet Toast Feedback */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-[#14171D] text-white dark:bg-amber-500 dark:text-[#0C0F14] text-xs font-semibold shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <FrameStageApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}
