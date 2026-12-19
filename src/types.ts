export type Category =
  | 'Cinema'
  | 'Tech'
  | 'Music'
  | 'Cooking'
  | 'Travel'
  | 'Gaming'
  | 'Education'
  | 'Craft'
  | 'Lifestyle';

export type VideoFormat = 'video' | 'reel';
export type Visibility = 'public' | 'unlisted' | 'private';
export type Currency = 'INR' | 'USD';
export type NotificationLevel = 'all' | 'personalized' | 'none';
export type PartnerStatus = 'inactive' | 'reviewing' | 'enabled';
export type PayoutMethod = 'upi' | 'bank' | 'paypal';
export type AppRoute =
  | 'discover'
  | 'reels'
  | 'following'
  | 'library'
  | 'studio'
  | 'watch'
  | 'channel';

export const CATEGORIES: Category[] = [
  'Cinema',
  'Tech',
  'Music',
  'Cooking',
  'Travel',
  'Gaming',
  'Education',
  'Craft',
  'Lifestyle',
];

// Blueprint-synced validation bounds
export const LIMITS = {
  ID_MAX: 128,
  NAME_MAX: 60,
  HANDLE_MAX: 40,
  CHANNEL_DESC_MAX: 600,
  VIDEO_TITLE_MAX: 120,
  VIDEO_DESC_MAX: 2000,
  COMMENT_MAX: 800,
  PLAYLIST_NAME_MAX: 80,
  PLAYLIST_DESC_MAX: 300,
  PAYOUT_HANDLE_MAX: 120,
  URL_MAX: 800,
  THUMB_MAX: 120000,
} as const;

export const ID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const HANDLE_REGEX = /^@[a-zA-Z0-9_.]+$/;

export interface UserPrivateInfo {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  preferredCurrency: Currency;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface UserPublicProfile {
  uid: string;
  displayName: string;
  photoURL?: string;
  channelId?: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface Channel {
  id: string;
  ownerId: string;
  name: string;
  handle: string;
  description: string;
  category: Category;
  avatarColor: string;
  avatarUrl?: string;
  bannerStyle: string;
  subscriberCount: number;
  totalViews: number;
  videoCount: number;
  monetizationEnabled: boolean;
  createdAt: unknown;
  updatedAt: unknown;
  isShowcase?: boolean;
}

export interface ChannelFinance {
  channelId: string;
  ownerId: string;
  partnerStatus: PartnerStatus;
  currency: Currency;
  payoutMethod: PayoutMethod;
  payoutHandle: string;
  preRollAds: boolean;
  midRollAds: boolean;
  displayAds: boolean;
  membershipsEnabled: boolean;
  superThanksEnabled: boolean;
  monthlyThresholdUsd: number;
  estimatedRevenueUsd: number;
  updatedAt: unknown;
}

export interface UserSubscription {
  channelId: string;
  userId: string;
  channelName: string;
  channelHandle: string;
  channelAvatarColor: string;
  notifications: NotificationLevel;
  createdAt: unknown;
}

export interface VideoItem {
  id: string;
  channelId: string;
  ownerId: string;
  channelName: string;
  channelHandle: string;
  channelAvatarColor: string;
  title: string;
  description: string;
  category: Category;
  format: VideoFormat;
  visibility: Visibility;
  durationSeconds: number;
  thumbnailUrl: string;
  videoUrl: string;
  viewsCount: number;
  likesCount: number;
  dislikesCount: number;
  commentsCount: number;
  monetized: boolean;
  createdAt: unknown;
  updatedAt: unknown;
  isShowcase?: boolean;
  createdLabel?: string;
  visualAccent?: string;
}

export interface VideoComment {
  id: string;
  videoId: string;
  authorId: string;
  authorName: string;
  authorPhotoURL?: string;
  text: string;
  parentId?: string;
  likesCount: number;
  pinned: boolean;
  createdAt: unknown;
  createdLabel?: string;
}

export interface WatchHistoryItem {
  videoId: string;
  userId: string;
  title: string;
  channelId: string;
  channelName: string;
  thumbnailUrl: string;
  format: VideoFormat;
  durationSeconds: number;
  progressSeconds: number;
  watchedAt: unknown;
}

export interface SavedVideoItem {
  videoId: string;
  userId: string;
  listType: 'watch_later' | 'liked';
  title: string;
  channelId: string;
  channelName: string;
  thumbnailUrl: string;
  format: VideoFormat;
  durationSeconds: number;
  createdAt: unknown;
}

export interface Playlist {
  id: string;
  userId: string;
  name: string;
  description: string;
  videoCount: number;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface PlaylistItem {
  videoId: string;
  playlistId: string;
  userId: string;
  title: string;
  channelId: string;
  channelName: string;
  thumbnailUrl: string;
  format: VideoFormat;
  durationSeconds: number;
  addedAt: unknown;
}

export interface ChannelSupport {
  id: string;
  channelId: string;
  supporterId: string;
  supporterName: string;
  type: 'membership' | 'super_thanks';
  tier: string;
  amountUsd: number;
  message: string;
  createdAt: unknown;
}
