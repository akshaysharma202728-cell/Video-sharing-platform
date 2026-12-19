import React, { useEffect, useMemo, useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  Upload,
  Trash2,
  Eye,
  EyeOff,
  CheckCircle2,
  Wallet,
  Save,
  TrendingUp,
} from 'lucide-react';
import {
  CATEGORIES,
  Category,
  Channel,
  ChannelFinance,
  ChannelSupport,
  Currency,
  PayoutMethod,
  VideoItem,
  Visibility,
} from '../types';
import {
  AVATAR_PALETTE,
  BANNER_STYLES,
  INR_PER_USD,
  formatCount,
  formatDuration,
  formatMoney,
} from '../lib/format';
import { useAuth } from '../context/AuthContext';
import {
  deleteVideoDoc,
  fetchChannelFinance,
  fetchChannelSupports,
  saveChannelFinance,
  updateCreatorChannel,
  updateVideoDetails,
} from '../services/storageService';

interface StudioViewProps {
  channel: Channel | null;
  ownerVideos: VideoItem[];
  currency: Currency;
  onCurrencyChange: (currency: Currency) => void;
  onOpenCreateChannel: () => void;
  onOpenUpload: () => void;
  onRefreshData: () => Promise<void>;
  onWatchVideo: (video: VideoItem) => void;
  onNotify: (msg: string) => void;
}

const DEFAULT_FINANCE = (channelId: string, ownerId: string, currency: Currency): ChannelFinance => ({
  channelId,
  ownerId,
  partnerStatus: 'inactive',
  currency,
  payoutMethod: 'upi',
  payoutHandle: '',
  preRollAds: true,
  midRollAds: false,
  displayAds: true,
  membershipsEnabled: false,
  superThanksEnabled: true,
  monthlyThresholdUsd: 100,
  estimatedRevenueUsd: 0,
  updatedAt: new Date().toISOString(),
});

export const StudioView: React.FC<StudioViewProps> = ({
  channel,
  ownerVideos,
  currency,
  onCurrencyChange,
  onOpenCreateChannel,
  onOpenUpload,
  onRefreshData,
  onWatchVideo,
  onNotify,
}) => {
  const { user, signInWithGoogle } = useAuth();
  const [tab, setTab] = useState<'overview' | 'content' | 'monetization' | 'customize'>('overview');
  const [range, setRange] = useState<'7d' | '28d' | '90d'>('28d');
  const [finance, setFinance] = useState<ChannelFinance | null>(null);
  const [supports, setSupports] = useState<ChannelSupport[]>([]);
  const [savingFinance, setSavingFinance] = useState(false);

  // Customization form
  const [editName, setEditName] = useState('');
  const [editHandle, setEditHandle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editCategory, setEditCategory] = useState<Category>('Cinema');
  const [editColor, setEditColor] = useState(AVATAR_PALETTE[0]);
  const [editBanner, setEditBanner] = useState('amber_dusk');
  const [savingChannel, setSavingChannel] = useState(false);

  useEffect(() => {
    if (!channel || !user) return;
    setEditName(channel.name);
    setEditHandle(channel.handle);
    setEditDesc(channel.description);
    setEditCategory(channel.category);
    setEditColor(channel.avatarColor);
    setEditBanner(channel.bannerStyle);

    fetchChannelFinance(channel.id).then((f) => {
      setFinance(f || DEFAULT_FINANCE(channel.id, user.uid, currency));
    });
    fetchChannelSupports(channel.id).then(setSupports);
  }, [channel, user, currency]);

  const totalViews = useMemo(
    () => ownerVideos.reduce((acc, v) => acc + v.viewsCount, 0) + (channel?.totalViews ? 0 : 0),
    [ownerVideos, channel]
  );
  const watchHours = useMemo(() => {
    const secs = ownerVideos.reduce((acc, v) => acc + v.viewsCount * Math.min(v.durationSeconds, 420) * 0.45, 0);
    return Math.round(secs / 3600);
  }, [ownerVideos]);
  const supportRevenueUsd = useMemo(
    () => supports.reduce((acc, s) => acc + (s.amountUsd || 0), 0),
    [supports]
  );
  // Estimated RPM: $2.40 per 1,000 views on monetized uploads
  const adRevenueUsd = useMemo(() => {
    const monetizedViews = ownerVideos.filter((v) => v.monetized).reduce((a, b) => a + b.viewsCount, 0);
    return (monetizedViews / 1000) * 2.4;
  }, [ownerVideos]);
  const totalRevenueUsd = adRevenueUsd + supportRevenueUsd + (finance?.estimatedRevenueUsd || 0);

  const chartData = useMemo(() => {
    const days = range === '7d' ? 7 : range === '28d' ? 14 : 12;
    const baseViews = Math.max(40, Math.round(totalViews / days));
    return Array.from({ length: days }, (_, idx) => {
      const wave = 0.65 + ((idx * 37) % 10) / 14;
      const views = Math.round(baseViews * wave + idx * (totalViews > 0 ? 12 : 4));
      const revUsd = Number(((views / 1000) * 2.4).toFixed(2));
      return {
        label: range === '90d' ? `W${idx + 1}` : `D${idx + 1}`,
        views,
        revenue: currency === 'INR' ? Math.round(revUsd * INR_PER_USD) : revUsd,
      };
    });
  }, [range, totalViews, currency]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto py-24 px-6 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold">Creator Studio</h1>
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          Sign in with your Gmail account to create a channel, upload videos and reels, track analytics, and configure monetization.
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

  if (!channel) {
    return (
      <div className="max-w-xl mx-auto py-24 px-6 text-center space-y-5">
        <h1 className="font-display text-3xl font-semibold">Launch your channel</h1>
        <p className="text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
          Every FrameStage account can build a full creator channel with video &amp; vertical reel uploads, subscriber analytics, Memberships, Super Thanks, and ad revenue settings.
        </p>
        <button
          onClick={onOpenCreateChannel}
          className="px-6 py-3 text-sm font-semibold rounded-lg bg-amber-500 text-[#0C0F14] hover:bg-amber-400 cursor-pointer"
        >
          Create Your Channel
        </button>
      </div>
    );
  }

  const handleSaveFinance = async (patch?: Partial<ChannelFinance>) => {
    if (!finance) return;
    setSavingFinance(true);
    const next = { ...finance, ...patch };
    setFinance(next);
    try {
      await saveChannelFinance(channel.id, user.uid, {
        partnerStatus: next.partnerStatus,
        currency: next.currency,
        payoutMethod: next.payoutMethod,
        payoutHandle: next.payoutHandle,
        preRollAds: next.preRollAds,
        midRollAds: next.midRollAds,
        displayAds: next.displayAds,
        membershipsEnabled: next.membershipsEnabled,
        superThanksEnabled: next.superThanksEnabled,
        monthlyThresholdUsd: next.monthlyThresholdUsd,
        estimatedRevenueUsd: next.estimatedRevenueUsd,
      });
      await onRefreshData();
      onNotify('Monetization settings saved');
    } finally {
      setSavingFinance(false);
    }
  };

  const handleSaveCustomization = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingChannel(true);
    try {
      await updateCreatorChannel(channel.id, {
        name: editName,
        handle: editHandle,
        description: editDesc,
        category: editCategory,
        avatarColor: editColor,
        bannerStyle: editBanner,
      });
      await onRefreshData();
      onNotify('Channel profile updated');
    } finally {
      setSavingChannel(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Studio Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-200 dark:border-white/8 pb-6">
        <div className="flex items-center gap-4">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-display font-bold text-xl shrink-0"
            style={{ backgroundColor: channel.avatarColor }}
          >
            {channel.name.charAt(0)}
          </div>
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight">
              Creator Studio · {channel.name}
            </h1>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
              {channel.handle} · {formatCount(channel.subscriberCount)} subscribers · Partner status:{' '}
              <span className={finance?.partnerStatus === 'enabled' ? 'text-emerald-500 font-medium' : 'text-amber-500 font-medium'}>
                {finance?.partnerStatus === 'enabled' ? 'Monetization Active' : finance?.partnerStatus === 'reviewing' ? 'In Review' : 'Eligible to Enable'}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-neutral-200/70 dark:bg-white/[0.06]">
            {(['INR', 'USD'] as Currency[]).map((c) => (
              <button
                key={c}
                onClick={() => onCurrencyChange(c)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  currency === c ? 'bg-white dark:bg-[#1E2532] shadow-sm' : 'text-neutral-500'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <button
            onClick={onOpenUpload}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-amber-500 text-[#0C0F14] hover:bg-amber-400 cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            Upload
          </button>
        </div>
      </div>

      {/* Studio Navigation Tabs */}
      <div className="flex items-center gap-6 text-sm font-medium border-b border-neutral-200 dark:border-white/8 overflow-x-auto no-scrollbar">
        {([
          { id: 'overview', label: 'Overview & Analytics' },
          { id: 'content', label: `Content (${ownerVideos.length})` },
          { id: 'monetization', label: 'Monetization & Payouts' },
          { id: 'customize', label: 'Channel Customization' },
        ] as const).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`relative py-3 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              tab === t.id ? 'text-[#14171D] dark:text-white' : 'text-neutral-500 hover:text-[#14171D] dark:hover:text-white'
            }`}
          >
            {t.label}
            {tab === t.id && <span className="absolute inset-x-0 bottom-0 h-[2px] bg-amber-500" />}
          </button>
        ))}
      </div>

      {/* === TAB 1: Overview & Analytics === */}
      {tab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Views', value: formatCount(totalViews), sub: `${ownerVideos.length} published uploads` },
              { label: 'Subscribers', value: formatCount(channel.subscriberCount), sub: 'Active community' },
              { label: 'Est. Watch Time', value: `${watchHours.toLocaleString()} hrs`, sub: 'Public watch hours' },
              {
                label: 'Estimated Revenue',
                value: formatMoney(totalRevenueUsd, currency),
                sub: finance?.partnerStatus === 'enabled' ? 'Ads + Super Thanks' : 'Enable monetization to collect',
              },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="p-5 rounded-xl border border-neutral-200 dark:border-white/8 bg-white dark:bg-[#12161E] space-y-1.5"
              >
                <p className="text-xs text-neutral-500 dark:text-neutral-400">{kpi.label}</p>
                <p className="font-mono tabular-nums text-2xl font-semibold tracking-tight">{kpi.value}</p>
                <p className="text-[11px] text-neutral-500">{kpi.sub}</p>
              </div>
            ))}
          </div>

          <div className="p-6 rounded-2xl border border-neutral-200 dark:border-white/8 bg-white dark:bg-[#12161E] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-amber-500" />
                  Channel Views Performance
                </h2>
                <p className="text-xs text-neutral-500">Projected reach curve scaled to your live upload metrics</p>
              </div>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-neutral-100 dark:bg-white/[0.06] self-start">
                {(['7d', '28d', '90d'] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => setRange(r)}
                    className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                      range === r ? 'bg-white dark:bg-[#1E2532] shadow-sm' : 'text-neutral-500'
                    }`}
                  >
                    {r.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="amberFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#F59E0B" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#141820',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: 10,
                      fontSize: 12,
                      color: '#F2F1ED',
                    }}
                  />
                  <Area type="monotone" dataKey="views" stroke="#F59E0B" strokeWidth={2} fill="url(#amberFill)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* === TAB 2: Content Manager === */}
      {tab === 'content' && (
        <div className="rounded-2xl border border-neutral-200 dark:border-white/8 bg-white dark:bg-[#12161E] overflow-x-auto">
          {ownerVideos.length === 0 ? (
            <div className="p-16 text-center space-y-3">
              <p className="font-display text-lg font-medium">No uploads yet</p>
              <p className="text-sm text-neutral-500">Publish your first landscape video or vertical reel to manage it here.</p>
              <button
                onClick={onOpenUpload}
                className="px-4 py-2 text-sm font-semibold rounded-lg bg-amber-500 text-[#0C0F14] cursor-pointer"
              >
                Upload First Video
              </button>
            </div>
          ) : (
            <table className="w-full text-left text-sm min-w-[760px]">
              <thead className="border-b border-neutral-200 dark:border-white/8 text-xs text-neutral-500">
                <tr>
                  <th className="py-3 px-4 font-medium">Title</th>
                  <th className="py-3 px-4 font-medium">Format</th>
                  <th className="py-3 px-4 font-medium">Visibility</th>
                  <th className="py-3 px-4 font-medium">Monetization</th>
                  <th className="py-3 px-4 font-medium text-right">Views</th>
                  <th className="py-3 px-4 font-medium text-right">Likes</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-white/6">
                {ownerVideos.map((v) => (
                  <tr key={v.id} className="hover:bg-neutral-50/70 dark:hover:bg-white/[0.02]">
                    <td className="py-3 px-4">
                      <button
                        onClick={() => onWatchVideo(v)}
                        className="flex items-center gap-3 text-left cursor-pointer group"
                      >
                        <div className="w-20 aspect-video rounded-md overflow-hidden bg-neutral-900 shrink-0">
                          {v.thumbnailUrl && (
                            <img src={v.thumbnailUrl} alt={v.title} className="w-full h-full object-cover" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium truncate max-w-[260px] group-hover:text-amber-500">{v.title}</p>
                          <p className="text-[11px] text-neutral-500 font-mono tabular-nums">
                            {formatDuration(v.durationSeconds)} · {v.category}
                          </p>
                        </div>
                      </button>
                    </td>
                    <td className="py-3 px-4 text-xs capitalize text-neutral-500">{v.format}</td>
                    <td className="py-3 px-4">
                      <select
                        value={v.visibility}
                        onChange={async (e) => {
                          await updateVideoDetails(v.id, { visibility: e.target.value as Visibility });
                          await onRefreshData();
                          onNotify('Visibility updated');
                        }}
                        className="text-xs px-2 py-1 rounded-md border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191F2B] cursor-pointer"
                      >
                        <option value="public">Public</option>
                        <option value="unlisted">Unlisted</option>
                        <option value="private">Private</option>
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={async () => {
                          await updateVideoDetails(v.id, { monetized: !v.monetized });
                          await onRefreshData();
                          onNotify(v.monetized ? 'Monetization paused on video' : 'Monetization enabled on video');
                        }}
                        className={`inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer ${
                          v.monetized ? 'text-emerald-500' : 'text-neutral-400'
                        }`}
                      >
                        {v.monetized ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        {v.monetized ? 'On' : 'Off'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs">{formatCount(v.viewsCount)}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs">{formatCount(v.likesCount)}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={async () => {
                          await deleteVideoDoc(v.id, channel.id);
                          await onRefreshData();
                          onNotify('Upload deleted');
                        }}
                        className="p-1.5 text-neutral-400 hover:text-rose-500 cursor-pointer"
                        aria-label="Delete video"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* === TAB 3: Monetization & Payouts === */}
      {tab === 'monetization' && finance && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            {/* Partner Program Card */}
            <div className="p-6 rounded-2xl border border-neutral-200 dark:border-white/8 bg-white dark:bg-[#12161E] space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-semibold">FrameStage Partner Program</h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                    Earn from pre-roll ads, mid-roll placements, Memberships, and Super Thanks pledges.
                  </p>
                </div>
                {finance.partnerStatus === 'enabled' && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-500 shrink-0">
                    <CheckCircle2 className="w-4 h-4" /> Active
                  </span>
                )}
              </div>

              {/* Eligibility Meters */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs tabular-nums">
                    <span className="text-neutral-500">Subscribers</span>
                    <span className="font-mono font-medium">{channel.subscriberCount} / 1,000</span>
                  </div>
                  <div className="h-2 rounded-full bg-neutral-200 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-amber-500"
                      style={{ width: `${Math.min(100, (channel.subscriberCount / 1000) * 100)}%` }}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs tabular-nums">
                    <span className="text-neutral-500">Public Watch Hours</span>
                    <span className="font-mono font-medium">{watchHours} / 4,000 hrs</span>
                  </div>
                  <div className="h-2 rounded-full bg-neutral-200 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-amber-500"
                      style={{ width: `${Math.min(100, (watchHours / 4000) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                {finance.partnerStatus !== 'enabled' ? (
                  <button
                    disabled={savingFinance}
                    onClick={() => handleSaveFinance({ partnerStatus: 'enabled' })}
                    className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-amber-500 text-[#0C0F14] hover:bg-amber-400 cursor-pointer"
                  >
                    Enable Partner Monetization Now
                  </button>
                ) : (
                  <button
                    disabled={savingFinance}
                    onClick={() => handleSaveFinance({ partnerStatus: 'inactive' })}
                    className="px-4 py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-white/15 hover:text-rose-500 cursor-pointer"
                  >
                    Pause Partner Program
                  </button>
                )}
              </div>
            </div>

            {/* Ad Formats & Revenue Streams */}
            <div className="p-6 rounded-2xl border border-neutral-200 dark:border-white/8 bg-white dark:bg-[#12161E] space-y-4">
              <h3 className="font-display text-lg font-semibold">Revenue Formats</h3>
              <div className="divide-y divide-neutral-100 dark:divide-white/6">
                {([
                  { key: 'preRollAds', title: 'Pre-roll Video Ads', desc: 'Skippable 5-second sponsor slot before videos.' },
                  { key: 'midRollAds', title: 'Mid-roll Breaks', desc: 'Optional breaks for uploads longer than 8 minutes.' },
                  { key: 'displayAds', title: 'Display Overlays', desc: 'Non-intrusive companion banners below the player.' },
                  { key: 'membershipsEnabled', title: 'Channel Memberships', desc: 'Monthly Backer, Patron & Executive tiers.' },
                  { key: 'superThanksEnabled', title: 'Super Thanks Tipping', desc: 'One-time viewer appreciation pledges on videos.' },
                ] as const).map((row) => (
                  <label key={row.key} className="py-3.5 flex items-center justify-between gap-4 cursor-pointer">
                    <div>
                      <p className="text-sm font-medium">{row.title}</p>
                      <p className="text-xs text-neutral-500">{row.desc}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={finance[row.key]}
                      onChange={(e) => setFinance({ ...finance, [row.key]: e.target.checked })}
                      className="w-4 h-4 accent-amber-500 cursor-pointer"
                    />
                  </label>
                ))}
              </div>
              <button
                onClick={() => handleSaveFinance()}
                disabled={savingFinance}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-amber-500 text-[#0C0F14] hover:bg-amber-400 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                Save Format Settings
              </button>
            </div>
          </div>

          {/* Right: Payout Settings & Supporters Ledger */}
          <div className="lg:col-span-5 space-y-6">
            <div className="p-6 rounded-2xl border border-neutral-200 dark:border-white/8 bg-white dark:bg-[#12161E] space-y-4">
              <h3 className="font-display text-lg font-semibold flex items-center gap-2">
                <Wallet className="w-4 h-4 text-amber-500" />
                Payout Details
              </h3>
              <p className="text-xs text-neutral-500">
                Private to your account — isolated from public channel documents.
              </p>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-neutral-500">Payout Method</span>
                <select
                  value={finance.payoutMethod}
                  onChange={(e) => setFinance({ ...finance, payoutMethod: e.target.value as PayoutMethod })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191F2B]"
                >
                  <option value="upi">UPI (India Instant)</option>
                  <option value="bank">Bank Wire / NEFT / SWIFT</option>
                  <option value="paypal">PayPal</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-neutral-500">
                  {finance.payoutMethod === 'upi' ? 'UPI ID' : finance.payoutMethod === 'paypal' ? 'PayPal Email' : 'Bank Account / IFSC'}
                </span>
                <input
                  value={finance.payoutHandle}
                  onChange={(e) => setFinance({ ...finance, payoutHandle: e.target.value })}
                  placeholder={finance.payoutMethod === 'upi' ? 'name@upi' : 'Account reference'}
                  maxLength={120}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/[0.04] focus:outline-none focus:border-amber-500"
                />
              </label>

              <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-white/[0.03] border border-neutral-200/70 dark:border-white/8 flex items-center justify-between text-xs tabular-nums">
                <span className="text-neutral-500">Estimated Balance</span>
                <span className="font-mono font-semibold text-base">{formatMoney(totalRevenueUsd, currency)}</span>
              </div>

              <button
                onClick={() => handleSaveFinance()}
                disabled={savingFinance}
                className="w-full py-2.5 text-sm font-semibold rounded-lg bg-[#14171D] text-white dark:bg-white dark:text-[#0C0F14] hover:opacity-90 cursor-pointer"
              >
                {savingFinance ? 'Saving...' : 'Save Payout Preferences'}
              </button>
            </div>

            <div className="p-6 rounded-2xl border border-neutral-200 dark:border-white/8 bg-white dark:bg-[#12161E] space-y-4">
              <h3 className="font-display text-base font-semibold">Recent Memberships & Super Thanks</h3>
              {supports.length === 0 ? (
                <p className="text-xs text-neutral-500">Support pledges from viewers on your videos will appear here.</p>
              ) : (
                <div className="divide-y divide-neutral-100 dark:divide-white/6 text-xs">
                  {supports.map((s) => (
                    <div key={s.id} className="py-2.5 flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium">{s.supporterName} · {s.tier}</p>
                        {s.message && <p className="text-neutral-500 mt-0.5">{s.message}</p>}
                      </div>
                      <span className="font-mono tabular-nums font-medium text-emerald-500 shrink-0">
                        +{formatMoney(s.amountUsd, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* === TAB 4: Customization === */}
      {tab === 'customize' && (
        <form
          onSubmit={handleSaveCustomization}
          className="max-w-2xl p-6 rounded-2xl border border-neutral-200 dark:border-white/8 bg-white dark:bg-[#12161E] space-y-5"
        >
          <h2 className="font-display text-lg font-semibold">Customize Channel Identity</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-neutral-500">Channel Name</span>
              <input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                maxLength={60}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/[0.04]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-neutral-500">Handle</span>
              <input
                value={editHandle}
                onChange={(e) => setEditHandle(e.target.value)}
                maxLength={40}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/[0.04]"
              />
            </label>
          </div>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-neutral-500">Category</span>
            <select
              value={editCategory}
              onChange={(e) => setEditCategory(e.target.value as Category)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191F2B]"
            >
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-neutral-500">Description</span>
            <textarea
              rows={4}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              maxLength={600}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/[0.04] resize-none"
            />
          </label>
          <div className="space-y-2">
            <span className="text-xs font-medium text-neutral-500">Avatar Accent</span>
            <div className="flex gap-2">
              {AVATAR_PALETTE.map((hex) => (
                <button
                  type="button"
                  key={hex}
                  onClick={() => setEditColor(hex)}
                  className={`w-7 h-7 rounded-full cursor-pointer ${editColor === hex ? 'ring-2 ring-offset-2 ring-amber-500 dark:ring-offset-[#12161E]' : ''}`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <span className="text-xs font-medium text-neutral-500">Banner Tone</span>
            <div className="grid grid-cols-5 gap-2">
              {Object.entries(BANNER_STYLES).map(([k, g]) => (
                <button
                  type="button"
                  key={k}
                  onClick={() => setEditBanner(k)}
                  className={`h-9 rounded-lg bg-gradient-to-r ${g} border-2 cursor-pointer ${editBanner === k ? 'border-amber-500' : 'border-transparent'}`}
                />
              ))}
            </div>
          </div>
          <button
            type="submit"
            disabled={savingChannel}
            className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-amber-500 text-[#0C0F14] hover:bg-amber-400 cursor-pointer"
          >
            {savingChannel ? 'Saving...' : 'Save Channel Changes'}
          </button>
        </form>
      )}
    </div>
  );
};
