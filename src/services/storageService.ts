import {
  Category,
  Channel,
  ChannelFinance,
  ChannelSupport,
  Currency,
  LIMITS,
  NotificationLevel,
  PayoutMethod,
  PartnerStatus,
  Playlist,
  PlaylistItem,
  SavedVideoItem,
  UserPrivateInfo,
  UserPublicProfile,
  UserSubscription,
  VideoComment,
  VideoFormat,
  VideoItem,
  Visibility,
  WatchHistoryItem,
} from '../types';
import { formatHandle, slugifyId } from '../lib/format';
import { SHOWCASE_COMMENTS } from '../data/showcaseCatalog';

// === Zero-Billing Local Storage Engine ===
type Unsubscribe = () => void;

const STORAGE_KEY = 'framestage_local_db_v1';

interface LocalDatabase {
  usersPrivate: Record<string, UserPrivateInfo>;
  usersPublic: Record<string, UserPublicProfile>;
  channels: Record<string, Channel>;
  channelFinances: Record<string, ChannelFinance>;
  channelSupports: Record<string, ChannelSupport[]>;
  subscriptions: Record<string, Record<string, UserSubscription>>; // uid -> channelId -> sub
  videos: Record<string, VideoItem>;
  reactions: Record<string, Record<string, 'like' | 'dislike'>>; // videoId -> uid -> type
  comments: Record<string, VideoComment[]>; // videoId -> comments
  history: Record<string, Record<string, WatchHistoryItem>>; // uid -> videoId -> item
  saved: Record<string, Record<string, SavedVideoItem>>; // uid -> videoId -> item
  playlists: Record<string, Record<string, Playlist>>; // uid -> playlistId -> pl
  playlistItems: Record<string, Record<string, Record<string, PlaylistItem>>>; // uid -> plId -> videoId -> item
  showcaseChannelSubDeltas: Record<string, number>;
  showcaseVideoDeltas: Record<string, { views: number; likes: number; dislikes: number; comments: number }>;
}

const listeners = new Set<() => void>();

function emitChange() {
  listeners.forEach((fn) => fn());
}

function emptyDb(): LocalDatabase {
  return {
    usersPrivate: {},
    usersPublic: {},
    channels: {},
    channelFinances: {},
    channelSupports: {},
    subscriptions: {},
    videos: {},
    reactions: {},
    comments: { ...SHOWCASE_COMMENTS },
    history: {},
    saved: {},
    playlists: {},
    playlistItems: {},
    showcaseChannelSubDeltas: {},
    showcaseVideoDeltas: {},
  };
}

function readDb(): LocalDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyDb();
    const parsed = JSON.parse(raw) as Partial<LocalDatabase>;
    return {
      ...emptyDb(),
      ...parsed,
      comments: { ...SHOWCASE_COMMENTS, ...(parsed.comments || {}) },
    };
  } catch {
    return emptyDb();
  }
}

function writeDb(db: LocalDatabase): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (err) {
    console.warn('Browser storage full or unavailable:', err);
  }
  emitChange();
}

// === Auth Profile Sync ===
export async function syncUserAccount(user: {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}): Promise<{ privateInfo: UserPrivateInfo; publicProfile: UserPublicProfile }> {
  const db = readDb();
  const now = new Date().toISOString();
  const cleanName = (user.displayName || user.email?.split('@')[0] || 'Creator').slice(0, 80);
  const cleanEmail = (user.email || '').slice(0, 254);

  if (!db.usersPrivate[user.uid]) {
    db.usersPrivate[user.uid] = {
      uid: user.uid,
      email: cleanEmail,
      displayName: cleanName,
      photoURL: user.photoURL || undefined,
      preferredCurrency: 'INR',
      createdAt: now,
      updatedAt: now,
    };
  }
  if (!db.usersPublic[user.uid]) {
    db.usersPublic[user.uid] = {
      uid: user.uid,
      displayName: cleanName,
      photoURL: user.photoURL || undefined,
      createdAt: now,
      updatedAt: now,
    };
  }
  writeDb(db);
  return {
    privateInfo: db.usersPrivate[user.uid],
    publicProfile: db.usersPublic[user.uid],
  };
}

export async function updatePreferredCurrency(uid: string, currency: Currency): Promise<void> {
  const db = readDb();
  if (db.usersPrivate[uid]) {
    db.usersPrivate[uid].preferredCurrency = currency;
    db.usersPrivate[uid].updatedAt = new Date().toISOString();
    writeDb(db);
  }
}

// === Channels ===
export async function fetchPublicChannels(): Promise<Channel[]> {
  const db = readDb();
  return Object.values(db.channels);
}

export function getShowcaseChannelSubDelta(channelId: string): number {
  return readDb().showcaseChannelSubDeltas[channelId] || 0;
}

export async function createCreatorChannel(params: {
  ownerId: string;
  name: string;
  handle: string;
  description: string;
  category: Category;
  avatarColor: string;
  bannerStyle: string;
}): Promise<Channel> {
  const db = readDb();
  const now = new Date().toISOString();
  const channelId = `ch_${slugifyId(params.handle || params.name)}_${Date.now().toString(36).slice(-5)}`;
  const channelData: Channel = {
    id: channelId,
    ownerId: params.ownerId,
    name: params.name.trim().slice(0, LIMITS.NAME_MAX),
    handle: formatHandle(params.handle || params.name).slice(0, LIMITS.HANDLE_MAX),
    description: params.description.trim().slice(0, LIMITS.CHANNEL_DESC_MAX),
    category: params.category,
    avatarColor: params.avatarColor.slice(0, 30),
    bannerStyle: params.bannerStyle.slice(0, 60),
    subscriberCount: 0,
    totalViews: 0,
    videoCount: 0,
    monetizationEnabled: false,
    createdAt: now,
    updatedAt: now,
  };

  db.channels[channelId] = channelData;
  db.channelFinances[channelId] = {
    channelId,
    ownerId: params.ownerId,
    partnerStatus: 'inactive' as PartnerStatus,
    currency: 'INR' as Currency,
    payoutMethod: 'upi' as PayoutMethod,
    payoutHandle: '',
    preRollAds: true,
    midRollAds: false,
    displayAds: true,
    membershipsEnabled: false,
    superThanksEnabled: true,
    monthlyThresholdUsd: 100,
    estimatedRevenueUsd: 0,
    updatedAt: now,
  };
  if (db.usersPublic[params.ownerId]) {
    db.usersPublic[params.ownerId].channelId = channelId;
    db.usersPublic[params.ownerId].updatedAt = now;
  }
  writeDb(db);
  return channelData;
}

export async function updateCreatorChannel(
  channelId: string,
  updates: Partial<Pick<Channel, 'name' | 'handle' | 'description' | 'category' | 'avatarColor' | 'bannerStyle' | 'monetizationEnabled'>>
): Promise<void> {
  const db = readDb();
  const cur = db.channels[channelId];
  if (!cur) return;
  db.channels[channelId] = {
    ...cur,
    ...(updates.name !== undefined ? { name: updates.name.trim().slice(0, LIMITS.NAME_MAX) } : {}),
    ...(updates.handle !== undefined ? { handle: formatHandle(updates.handle).slice(0, LIMITS.HANDLE_MAX) } : {}),
    ...(updates.description !== undefined ? { description: updates.description.trim().slice(0, LIMITS.CHANNEL_DESC_MAX) } : {}),
    ...(updates.category !== undefined ? { category: updates.category } : {}),
    ...(updates.avatarColor !== undefined ? { avatarColor: updates.avatarColor.slice(0, 30) } : {}),
    ...(updates.bannerStyle !== undefined ? { bannerStyle: updates.bannerStyle.slice(0, 60) } : {}),
    ...(updates.monetizationEnabled !== undefined ? { monetizationEnabled: Boolean(updates.monetizationEnabled) } : {}),
    updatedAt: new Date().toISOString(),
  };
  writeDb(db);
}

export async function fetchChannelFinance(channelId: string): Promise<ChannelFinance | null> {
  return readDb().channelFinances[channelId] || null;
}

export async function saveChannelFinance(
  channelId: string,
  ownerId: string,
  updates: Partial<Omit<ChannelFinance, 'channelId' | 'ownerId' | 'updatedAt'>>
): Promise<void> {
  const db = readDb();
  const now = new Date().toISOString();
  const prev = db.channelFinances[channelId] || {
    channelId,
    ownerId,
    partnerStatus: 'inactive' as PartnerStatus,
    currency: 'INR' as Currency,
    payoutMethod: 'upi' as PayoutMethod,
    payoutHandle: '',
    preRollAds: true,
    midRollAds: false,
    displayAds: true,
    membershipsEnabled: false,
    superThanksEnabled: true,
    monthlyThresholdUsd: 100,
    estimatedRevenueUsd: 0,
    updatedAt: now,
  };
  db.channelFinances[channelId] = {
    ...prev,
    ...updates,
    payoutHandle: (updates.payoutHandle ?? prev.payoutHandle).slice(0, LIMITS.PAYOUT_HANDLE_MAX),
    updatedAt: now,
  };
  if (updates.partnerStatus !== undefined && db.channels[channelId]) {
    db.channels[channelId].monetizationEnabled = updates.partnerStatus === 'enabled';
    db.channels[channelId].updatedAt = now;
  }
  writeDb(db);
}

// === Subscriptions ===
export function listenUserSubscriptions(
  uid: string,
  onData: (subs: UserSubscription[]) => void
): Unsubscribe {
  const push = () => {
    const map = readDb().subscriptions[uid] || {};
    onData(Object.values(map));
  };
  push();
  listeners.add(push);
  return () => {
    listeners.delete(push);
  };
}

export async function toggleChannelSubscription(params: {
  uid: string;
  channel: Channel;
  currentlySubscribed: boolean;
  notifications?: NotificationLevel;
}): Promise<boolean> {
  const { uid, channel, currentlySubscribed, notifications = 'all' } = params;
  const db = readDb();
  if (!db.subscriptions[uid]) db.subscriptions[uid] = {};

  if (currentlySubscribed) {
    delete db.subscriptions[uid][channel.id];
    if (channel.isShowcase) {
      db.showcaseChannelSubDeltas[channel.id] = (db.showcaseChannelSubDeltas[channel.id] || 0) - 1;
    } else if (db.channels[channel.id]) {
      db.channels[channel.id].subscriberCount = Math.max(0, db.channels[channel.id].subscriberCount - 1);
    }
    writeDb(db);
    return false;
  } else {
    db.subscriptions[uid][channel.id] = {
      channelId: channel.id,
      userId: uid,
      channelName: channel.name.slice(0, LIMITS.NAME_MAX),
      channelHandle: channel.handle.slice(0, LIMITS.HANDLE_MAX),
      channelAvatarColor: channel.avatarColor.slice(0, 30),
      notifications,
      createdAt: new Date().toISOString(),
    };
    if (channel.isShowcase) {
      db.showcaseChannelSubDeltas[channel.id] = (db.showcaseChannelSubDeltas[channel.id] || 0) + 1;
    } else if (db.channels[channel.id]) {
      db.channels[channel.id].subscriberCount += 1;
    }
    writeDb(db);
    return true;
  }
}

export async function updateSubscriptionNotifications(
  uid: string,
  channelId: string,
  _isShowcase: boolean,
  notifications: NotificationLevel
): Promise<void> {
  const db = readDb();
  if (db.subscriptions[uid]?.[channelId]) {
    db.subscriptions[uid][channelId].notifications = notifications;
    writeDb(db);
  }
}

// === Videos & Reels ===
export async function fetchPublicVideos(): Promise<VideoItem[]> {
  return Object.values(readDb().videos).filter((v) => v.visibility === 'public');
}

export async function fetchOwnerVideos(ownerId: string): Promise<VideoItem[]> {
  return Object.values(readDb().videos).filter((v) => v.ownerId === ownerId);
}

export async function publishVideo(params: {
  channel: Channel;
  ownerId: string;
  title: string;
  description: string;
  category: Category;
  format: VideoFormat;
  visibility: Visibility;
  durationSeconds: number;
  thumbnailUrl: string;
  videoUrl: string;
  monetized: boolean;
}): Promise<VideoItem> {
  const db = readDb();
  const now = new Date().toISOString();
  const videoId = `vid_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const storedUrl = params.videoUrl.startsWith('blob:') ? '' : params.videoUrl.trim().slice(0, LIMITS.URL_MAX);

  const item: VideoItem = {
    id: videoId,
    channelId: params.channel.id,
    ownerId: params.ownerId,
    channelName: params.channel.name.slice(0, LIMITS.NAME_MAX),
    channelHandle: params.channel.handle.slice(0, LIMITS.HANDLE_MAX),
    channelAvatarColor: params.channel.avatarColor.slice(0, 30),
    title: params.title.trim().slice(0, LIMITS.VIDEO_TITLE_MAX),
    description: params.description.trim().slice(0, LIMITS.VIDEO_DESC_MAX),
    category: params.category,
    format: params.format,
    visibility: params.visibility,
    durationSeconds: Math.max(1, Math.min(86400, Math.round(params.durationSeconds || (params.format === 'reel' ? 45 : 300)))),
    thumbnailUrl: params.thumbnailUrl.slice(0, LIMITS.THUMB_MAX),
    videoUrl: storedUrl,
    viewsCount: 0,
    likesCount: 0,
    dislikesCount: 0,
    commentsCount: 0,
    monetized: params.monetized,
    createdAt: now,
    updatedAt: now,
    createdLabel: 'Just now',
  };

  db.videos[videoId] = item;
  if (db.channels[params.channel.id]) {
    db.channels[params.channel.id].videoCount += 1;
    db.channels[params.channel.id].updatedAt = now;
  }
  writeDb(db);

  // Preserve session blob URL for immediate local playback preview
  return { ...item, videoUrl: params.videoUrl || storedUrl };
}

export async function updateVideoDetails(
  videoId: string,
  updates: Partial<Pick<VideoItem, 'title' | 'description' | 'category' | 'visibility' | 'thumbnailUrl' | 'videoUrl' | 'monetized'>>
): Promise<void> {
  const db = readDb();
  const cur = db.videos[videoId];
  if (!cur) return;
  db.videos[videoId] = {
    ...cur,
    ...(updates.title !== undefined ? { title: updates.title.trim().slice(0, LIMITS.VIDEO_TITLE_MAX) } : {}),
    ...(updates.description !== undefined ? { description: updates.description.trim().slice(0, LIMITS.VIDEO_DESC_MAX) } : {}),
    ...(updates.category !== undefined ? { category: updates.category } : {}),
    ...(updates.visibility !== undefined ? { visibility: updates.visibility } : {}),
    ...(updates.thumbnailUrl !== undefined ? { thumbnailUrl: updates.thumbnailUrl.slice(0, LIMITS.THUMB_MAX) } : {}),
    ...(updates.videoUrl !== undefined ? { videoUrl: updates.videoUrl.slice(0, LIMITS.URL_MAX) } : {}),
    ...(updates.monetized !== undefined ? { monetized: Boolean(updates.monetized) } : {}),
    updatedAt: new Date().toISOString(),
  };
  writeDb(db);
}

export async function deleteVideoDoc(videoId: string, channelId: string): Promise<void> {
  const db = readDb();
  delete db.videos[videoId];
  if (db.channels[channelId]) {
    db.channels[channelId].videoCount = Math.max(0, db.channels[channelId].videoCount - 1);
    db.channels[channelId].updatedAt = new Date().toISOString();
  }
  writeDb(db);
}

export async function incrementVideoView(video: VideoItem): Promise<void> {
  const db = readDb();
  if (video.isShowcase) {
    const cur = db.showcaseVideoDeltas[video.id] || { views: 0, likes: 0, dislikes: 0, comments: 0 };
    db.showcaseVideoDeltas[video.id] = { ...cur, views: cur.views + 1 };
    writeDb(db);
    return;
  }
  if (db.videos[video.id]) {
    db.videos[video.id].viewsCount += 1;
    db.videos[video.id].updatedAt = new Date().toISOString();
  }
  if (db.channels[video.channelId]) {
    db.channels[video.channelId].totalViews += 1;
  }
  writeDb(db);
}

// === Reactions (Like / Dislike) ===
export async function getUserVideoReaction(videoId: string, uid: string): Promise<'like' | 'dislike' | null> {
  return readDb().reactions[videoId]?.[uid] || null;
}

export async function setVideoReaction(params: {
  video: VideoItem;
  uid: string;
  prev: 'like' | 'dislike' | null;
  next: 'like' | 'dislike' | null;
}): Promise<void> {
  const { video, uid, prev, next } = params;
  if (prev === next) return;
  const db = readDb();

  if (!db.saved[uid]) db.saved[uid] = {};
  if (next === 'like') {
    db.saved[uid][video.id] = {
      videoId: video.id,
      userId: uid,
      listType: 'liked',
      title: video.title.slice(0, LIMITS.VIDEO_TITLE_MAX),
      channelId: video.channelId,
      channelName: video.channelName,
      thumbnailUrl: video.thumbnailUrl,
      format: video.format,
      durationSeconds: Math.max(0, Math.round(video.durationSeconds)),
      createdAt: new Date().toISOString(),
    };
  } else if (prev === 'like' && db.saved[uid][video.id]?.listType === 'liked') {
    delete db.saved[uid][video.id];
  }

  if (!db.reactions[video.id]) db.reactions[video.id] = {};
  if (next === null) delete db.reactions[video.id][uid];
  else db.reactions[video.id][uid] = next;

  let likeDelta = 0;
  let dislikeDelta = 0;
  if (prev === 'like') likeDelta -= 1;
  if (prev === 'dislike') dislikeDelta -= 1;
  if (next === 'like') likeDelta += 1;
  if (next === 'dislike') dislikeDelta += 1;

  if (video.isShowcase) {
    const cur = db.showcaseVideoDeltas[video.id] || { views: 0, likes: 0, dislikes: 0, comments: 0 };
    db.showcaseVideoDeltas[video.id] = {
      ...cur,
      likes: cur.likes + likeDelta,
      dislikes: cur.dislikes + dislikeDelta,
    };
  } else if (db.videos[video.id]) {
    db.videos[video.id].likesCount = Math.max(0, db.videos[video.id].likesCount + likeDelta);
    db.videos[video.id].dislikesCount = Math.max(0, db.videos[video.id].dislikesCount + dislikeDelta);
  }

  writeDb(db);
}

// === Comments ===
export function listenVideoComments(
  videoId: string,
  onData: (comments: VideoComment[]) => void
): Unsubscribe {
  const push = () => {
    const list = [...(readDb().comments[videoId] || [])];
    list.sort((a, b) => Number(b.pinned) - Number(a.pinned));
    onData(list);
  };
  push();
  listeners.add(push);
  return () => {
    listeners.delete(push);
  };
}

export async function addVideoComment(params: {
  video: VideoItem;
  authorId: string;
  authorName: string;
  authorPhotoURL?: string;
  text: string;
  parentId?: string;
}): Promise<VideoComment> {
  const db = readDb();
  const comment: VideoComment = {
    id: `cmt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    videoId: params.video.id,
    authorId: params.authorId,
    authorName: params.authorName.slice(0, 80),
    authorPhotoURL: params.authorPhotoURL,
    text: params.text.trim().slice(0, LIMITS.COMMENT_MAX),
    parentId: params.parentId,
    likesCount: 0,
    pinned: false,
    createdAt: new Date().toISOString(),
    createdLabel: 'Just now',
  };

  if (!db.comments[params.video.id]) db.comments[params.video.id] = [];
  db.comments[params.video.id].unshift(comment);

  if (params.video.isShowcase) {
    const cur = db.showcaseVideoDeltas[params.video.id] || { views: 0, likes: 0, dislikes: 0, comments: 0 };
    db.showcaseVideoDeltas[params.video.id] = { ...cur, comments: cur.comments + 1 };
  } else if (db.videos[params.video.id]) {
    db.videos[params.video.id].commentsCount += 1;
  }

  writeDb(db);
  return comment;
}

export async function deleteVideoComment(videoId: string, commentId: string): Promise<void> {
  const db = readDb();
  const list = db.comments[videoId] || [];
  db.comments[videoId] = list.filter((c) => c.id !== commentId);
  if (db.videos[videoId]) {
    db.videos[videoId].commentsCount = Math.max(0, db.videos[videoId].commentsCount - 1);
  }
  writeDb(db);
}

export async function togglePinComment(videoId: string, commentId: string, pinned: boolean): Promise<void> {
  const db = readDb();
  db.comments[videoId] = (db.comments[videoId] || []).map((c) =>
    c.id === commentId ? { ...c, pinned } : c
  );
  writeDb(db);
}

export async function likeVideoComment(videoId: string, commentId: string, delta: 1 | -1): Promise<void> {
  const db = readDb();
  db.comments[videoId] = (db.comments[videoId] || []).map((c) =>
    c.id === commentId ? { ...c, likesCount: Math.max(0, c.likesCount + delta) } : c
  );
  writeDb(db);
}

// === Watch History, Saved & Playlists ===
export async function recordWatchHistory(uid: string, video: VideoItem, progressSeconds = 0): Promise<void> {
  const db = readDb();
  if (!db.history[uid]) db.history[uid] = {};
  db.history[uid][video.id] = {
    videoId: video.id,
    userId: uid,
    title: video.title.slice(0, LIMITS.VIDEO_TITLE_MAX),
    channelId: video.channelId,
    channelName: video.channelName,
    thumbnailUrl: video.thumbnailUrl,
    format: video.format,
    durationSeconds: Math.max(0, Math.round(video.durationSeconds)),
    progressSeconds: Math.max(0, Math.round(progressSeconds)),
    watchedAt: new Date().toISOString(),
  };
  writeDb(db);
}

export async function fetchWatchHistory(uid: string): Promise<WatchHistoryItem[]> {
  const items = Object.values(readDb().history[uid] || {});
  items.sort((a, b) => String(b.watchedAt).localeCompare(String(a.watchedAt)));
  return items;
}

export async function deleteHistoryItem(uid: string, videoId: string): Promise<void> {
  const db = readDb();
  if (db.history[uid]) {
    delete db.history[uid][videoId];
    writeDb(db);
  }
}

export async function fetchSavedVideos(uid: string): Promise<SavedVideoItem[]> {
  return Object.values(readDb().saved[uid] || {});
}

export async function toggleWatchLater(uid: string, video: VideoItem, currentlySaved: boolean): Promise<boolean> {
  const db = readDb();
  if (!db.saved[uid]) db.saved[uid] = {};
  if (currentlySaved) {
    delete db.saved[uid][video.id];
    writeDb(db);
    return false;
  } else {
    db.saved[uid][video.id] = {
      videoId: video.id,
      userId: uid,
      listType: 'watch_later',
      title: video.title.slice(0, LIMITS.VIDEO_TITLE_MAX),
      channelId: video.channelId,
      channelName: video.channelName,
      thumbnailUrl: video.thumbnailUrl,
      format: video.format,
      durationSeconds: Math.max(0, Math.round(video.durationSeconds)),
      createdAt: new Date().toISOString(),
    };
    writeDb(db);
    return true;
  }
}

export async function fetchPlaylists(uid: string): Promise<Playlist[]> {
  return Object.values(readDb().playlists[uid] || {});
}

export async function createPlaylist(uid: string, name: string, description: string): Promise<Playlist> {
  const db = readDb();
  const now = new Date().toISOString();
  const id = `pl_${Date.now().toString(36)}`;
  const pl: Playlist = {
    id,
    userId: uid,
    name: name.trim().slice(0, LIMITS.PLAYLIST_NAME_MAX),
    description: description.trim().slice(0, LIMITS.PLAYLIST_DESC_MAX),
    videoCount: 0,
    createdAt: now,
    updatedAt: now,
  };
  if (!db.playlists[uid]) db.playlists[uid] = {};
  db.playlists[uid][id] = pl;
  writeDb(db);
  return pl;
}

export async function deletePlaylist(uid: string, playlistId: string): Promise<void> {
  const db = readDb();
  if (db.playlists[uid]) delete db.playlists[uid][playlistId];
  if (db.playlistItems[uid]) delete db.playlistItems[uid][playlistId];
  writeDb(db);
}

export async function addVideoToPlaylist(uid: string, playlistId: string, video: VideoItem): Promise<void> {
  const db = readDb();
  if (!db.playlistItems[uid]) db.playlistItems[uid] = {};
  if (!db.playlistItems[uid][playlistId]) db.playlistItems[uid][playlistId] = {};
  if (db.playlistItems[uid][playlistId][video.id]) return;

  db.playlistItems[uid][playlistId][video.id] = {
    videoId: video.id,
    playlistId,
    userId: uid,
    title: video.title.slice(0, LIMITS.VIDEO_TITLE_MAX),
    channelId: video.channelId,
    channelName: video.channelName,
    thumbnailUrl: video.thumbnailUrl,
    format: video.format,
    durationSeconds: Math.max(0, Math.round(video.durationSeconds)),
    addedAt: new Date().toISOString(),
  };
  if (db.playlists[uid]?.[playlistId]) {
    db.playlists[uid][playlistId].videoCount += 1;
    db.playlists[uid][playlistId].updatedAt = new Date().toISOString();
  }
  writeDb(db);
}

export async function fetchPlaylistItems(uid: string, playlistId: string): Promise<PlaylistItem[]> {
  return Object.values(readDb().playlistItems[uid]?.[playlistId] || {});
}

// === Channel Supports (Memberships & Super Thanks) ===
export async function sendChannelSupport(params: {
  channel: Channel;
  supporterId: string;
  supporterName: string;
  type: 'membership' | 'super_thanks';
  tier: string;
  amountUsd: number;
  message: string;
}): Promise<ChannelSupport> {
  const db = readDb();
  const support: ChannelSupport = {
    id: `sup_${Date.now().toString(36)}`,
    channelId: params.channel.id,
    supporterId: params.supporterId,
    supporterName: params.supporterName.slice(0, 80),
    type: params.type,
    tier: params.tier.slice(0, 30),
    amountUsd: Math.max(0.5, Math.min(500, params.amountUsd)),
    message: params.message.trim().slice(0, 300),
    createdAt: new Date().toISOString(),
  };
  if (!db.channelSupports[params.channel.id]) db.channelSupports[params.channel.id] = [];
  db.channelSupports[params.channel.id].unshift(support);
  writeDb(db);
  return support;
}

export async function fetchChannelSupports(channelId: string): Promise<ChannelSupport[]> {
  return readDb().channelSupports[channelId] || [];
}
