import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Clock,
  Crown,
  Lock,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type { Language, UserAccountSummary } from '../types/game.ts';

interface AdminPanelModalProps {
  open: boolean;
  currentEmail: string | null;
  lang: Language;
  onClose: () => void;
  onNotify: (msg: string) => void;
  t: Translations;
  embedded?: boolean;
}

type AdminFilter =
  | 'all'
  | 'verified'
  | 'unverified'
  | 'premium'
  | 'free'
  | 'blocked'
  | 'admins';

const SUPER_ADMIN_EMAIL = 'amrosadik2024@gmail.com';

export function AdminPanelModal({
  open,
  currentEmail,
  lang,
  onClose,
  onNotify,
  t,
  embedded = false,
}: AdminPanelModalProps) {
  const [users, setUsers] = useState<UserAccountSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyEmail, setBusyEmail] = useState<string | null>(null);
  const [confirmDeleteEmail, setConfirmDeleteEmail] = useState<string | null>(
    null,
  );
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<AdminFilter>('all');

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/users', {
        credentials: 'same-origin',
      });
      const data = await res.json();
      if (res.ok && data.ok && Array.isArray(data.users)) {
        setUsers(data.users as UserAccountSummary[]);
      }
    } catch {
      onNotify(t.adminActionError);
    } finally {
      setLoading(false);
    }
  }, [onNotify, t.adminActionError]);

  useEffect(() => {
    if (open) {
      setConfirmDeleteEmail(null);
      void fetchUsers();
    }
  }, [open, fetchUsers]);

  const stats = useMemo(() => {
    let verified = 0;
    let premium = 0;
    let blocked = 0;
    for (const u of users) {
      if (u.verified) verified += 1;
      if (u.plan === 'premium') premium += 1;
      if (u.blocked) blocked += 1;
    }
    return {
      total: users.length,
      verified,
      premium,
      blocked,
    };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (q) {
        const hit =
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q);
        if (!hit) return false;
      }
      switch (filter) {
        case 'verified':
          return u.verified;
        case 'unverified':
          return !u.verified;
        case 'premium':
          return u.plan === 'premium';
        case 'free':
          return u.plan === 'free';
        case 'blocked':
          return u.blocked;
        case 'admins':
          return u.isAdmin;
        default:
          return true;
      }
    });
  }, [users, search, filter]);

  if (!open) return null;

  const formatDate = (iso: string | null) => {
    if (!iso) return '';
    try {
      return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA' : 'id-ID', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }).format(new Date(iso));
    } catch {
      return iso.slice(0, 10);
    }
  };

  const handlePlanChange = async (
    email: string,
    plan: 'free' | '1m' | '3m',
  ) => {
    setBusyEmail(email);
    try {
      const res = await fetch(
        `/api/admin/users/${encodeURIComponent(email)}/plan`,
        {
          method: 'PATCH',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'IMAJOY',
          },
          body: JSON.stringify({ plan }),
        },
      );
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onNotify(t.adminActionError);
        return;
      }
      setUsers((prev) =>
        prev.map((u) => (u.email === email ? (data.account as UserAccountSummary) : u)),
      );
      onNotify(t.adminActionSuccess);
    } catch {
      onNotify(t.adminActionError);
    } finally {
      setBusyEmail(null);
    }
  };

  const handleMakeAdmin = async (email: string) => {
    setBusyEmail(email);
    try {
      const res = await fetch(
        `/api/admin/users/${encodeURIComponent(email)}/admin`,
        {
          method: 'PATCH',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'IMAJOY',
          },
        },
      );
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onNotify(t.adminActionError);
        return;
      }
      setUsers((prev) =>
        prev.map((u) => (u.email === email ? (data.account as UserAccountSummary) : u)),
      );
      onNotify(t.adminActionSuccess);
    } catch {
      onNotify(t.adminActionError);
    } finally {
      setBusyEmail(null);
    }
  };

  const handleToggleBlock = async (email: string, nextBlocked: boolean) => {
    setBusyEmail(email);
    try {
      const res = await fetch(
        `/api/admin/users/${encodeURIComponent(email)}/block`,
        {
          method: 'PATCH',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'IMAJOY',
          },
          body: JSON.stringify({ blocked: nextBlocked }),
        },
      );
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onNotify(t.adminActionError);
        return;
      }
      setUsers((prev) =>
        prev.map((u) => (u.email === email ? (data.account as UserAccountSummary) : u)),
      );
      onNotify(t.adminActionSuccess);
    } catch {
      onNotify(t.adminActionError);
    } finally {
      setBusyEmail(null);
    }
  };

  const handleDeleteUser = async (email: string) => {
    setBusyEmail(email);
    try {
      const res = await fetch(
        `/api/admin/users/${encodeURIComponent(email)}`,
        {
          method: 'DELETE',
          credentials: 'same-origin',
          headers: {
            'X-Requested-With': 'IMAJOY',
          },
        },
      );
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onNotify(t.adminActionError);
        return;
      }
      setUsers((prev) => prev.filter((u) => u.email !== email));
      setConfirmDeleteEmail(null);
      onNotify(t.adminActionSuccess);
    } catch {
      onNotify(t.adminActionError);
    } finally {
      setBusyEmail(null);
    }
  };

  const filterOptions: Array<{ id: AdminFilter; label: string }> = [
    { id: 'all', label: t.adminFilterAll },
    { id: 'verified', label: t.adminFilterVerified },
    { id: 'unverified', label: t.adminFilterUnverified },
    { id: 'premium', label: t.adminFilterPremium },
    { id: 'free', label: t.adminFilterFree },
    { id: 'blocked', label: t.adminFilterBlocked },
    { id: 'admins', label: t.adminFilterAdmins },
  ];

  const getCurrentPlanChoice = (u: UserAccountSummary): 'free' | '1m' | '3m' => {
    if (u.plan === 'premium' && u.planDuration === '3m') return '3m';
    if (u.plan === 'premium' && u.planDuration === '1m') return '1m';
    return 'free';
  };

  return (
    <div
      className={
        embedded
          ? 'w-full bg-[#F8FAFC] border border-slate-200 rounded-2xl flex flex-col overflow-hidden shadow-sm'
          : 'fixed inset-0 z-50 w-full h-[100dvh] bg-[#F8FAFC] flex flex-col overflow-hidden'
      }
      role={embedded ? undefined : 'dialog'}
      aria-modal={embedded ? undefined : 'true'}
      aria-labelledby="admin-panel-title"
    >
      <div className={`w-full flex flex-col overflow-hidden ${embedded ? '' : 'h-full'}`}>
        <div className="px-4 sm:px-8 py-4 border-b border-slate-200 bg-white shrink-0">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700 shrink-0">
                <Shield className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2
                  id="admin-panel-title"
                  className="text-base sm:text-xl font-bold text-slate-900 truncate"
                >
                  {t.adminPanelTitle}
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 truncate">
                  {t.adminPanelSubtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void fetchUsers()}
                disabled={loading}
                aria-label="Refresh"
                className="w-10 h-10 rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer transition-colors"
              >
                <RefreshCw
                  className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
                />
              </button>
              {!embedded && (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t.close}
                  className="inline-flex items-center gap-1.5 px-3 h-10 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                  <span className="hidden sm:inline">{t.close}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className={`px-4 sm:px-8 py-5 overflow-y-auto flex-1 bg-[#F8FAFC] ${embedded ? 'max-h-[calc(100dvh-260px)]' : ''}`}>
          <div className="max-w-6xl mx-auto space-y-4">
          {/* Summary KPI cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="bg-white border border-slate-200 rounded-xl p-3">
              <div className="text-[11px] font-semibold text-slate-500">
                {t.adminStatTotal}
              </div>
              <div className="text-xl font-bold text-slate-900 font-mono-num">
                {stats.total}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-3">
              <div className="text-[11px] font-semibold text-emerald-700">
                {t.adminStatVerified}
              </div>
              <div className="text-xl font-bold text-emerald-700 font-mono-num">
                {stats.verified}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-3">
              <div className="text-[11px] font-semibold text-amber-700">
                {t.adminStatPremium}
              </div>
              <div className="text-xl font-bold text-amber-700 font-mono-num">
                {stats.premium}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-3">
              <div className="text-[11px] font-semibold text-pink-700">
                {t.adminStatBlocked}
              </div>
              <div className="text-xl font-bold text-pink-700 font-mono-num">
                {stats.blocked}
              </div>
            </div>
          </div>

          {/* Search & Filter */}
          <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.adminSearchPlaceholder}
                className="w-full ps-9 pe-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {filterOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilter(opt.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    filter === opt.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Registered Users List */}
          {filteredUsers.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
              {t.adminNoUsersFound}
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredUsers.map((u) => {
                const isProtected =
                  u.email === SUPER_ADMIN_EMAIL || u.email === currentEmail;
                const isBusy = busyEmail === u.email;
                const isDeletingConfirm = confirmDeleteEmail === u.email;

                return (
                  <div
                    key={u.email}
                    className={`bg-white border rounded-xl p-3.5 sm:p-4 space-y-3 transition-colors ${
                      u.blocked
                        ? 'border-pink-200 bg-pink-50/30'
                        : u.isAdmin
                          ? 'border-sky-200'
                          : 'border-slate-200'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-slate-900 truncate">
                            {u.name}
                          </span>
                          {u.isAdmin && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-100 text-sky-800 text-[10px] font-bold">
                              <ShieldCheck className="w-3 h-3" />
                              {u.email === SUPER_ADMIN_EMAIL
                                ? t.adminProtectedBadge
                                : t.accountAdminBadge}
                            </span>
                          )}
                          {u.verified ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                              <CheckCircle2 className="w-3 h-3" />
                              {t.accountVerifiedBadge}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold">
                              <Clock className="w-3 h-3" />
                              {t.accountUnverifiedBadge}
                            </span>
                          )}
                          {u.blocked && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-pink-100 text-pink-800 text-[10px] font-bold">
                              <Ban className="w-3 h-3" />
                              {t.accountBlockedBadge}
                            </span>
                          )}
                        </div>
                        <div
                          className="text-xs font-medium text-slate-600 truncate"
                          dir="ltr"
                        >
                          {u.email}
                        </div>
                        <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-2">
                          <span>
                            {t.accountBackupInfo(
                              u.statsBackup.matchesPlayed,
                              u.statsBackup.matchesWon,
                            )}
                          </span>
                          {u.plan === 'premium' && u.planExpiresAt && (
                            <span className="text-amber-700 font-semibold">
                              · {t.accountPremiumExpires(formatDate(u.planExpiresAt))}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Plan Badge */}
                      <div className="shrink-0">
                        {u.isAdmin ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
                            <Lock className="w-3.5 h-3.5" />
                            {t.adminPlanForeverLocked}
                          </span>
                        ) : u.plan === 'premium' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
                            <Crown className="w-3.5 h-3.5" />
                            {u.planDuration === '3m'
                              ? t.accountPremium3m
                              : t.accountPremium1m}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">
                            {t.accountFreePlan}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Controls row */}
                    <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      {/* Plan Controls */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {u.isAdmin ? (
                          <span className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1">
                            <Lock className="w-3 h-3" />
                            {t.adminPlanForeverLocked}
                          </span>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={isBusy || getCurrentPlanChoice(u) === 'free'}
                              onClick={() => void handlePlanChange(u.email, 'free')}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                                getCurrentPlanChoice(u) === 'free'
                                  ? 'bg-slate-800 text-white'
                                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                              }`}
                            >
                              {t.adminPlanFreeOption}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy || getCurrentPlanChoice(u) === '1m'}
                              onClick={() => void handlePlanChange(u.email, '1m')}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                                getCurrentPlanChoice(u) === '1m'
                                  ? 'bg-amber-500 text-white'
                                  : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                              }`}
                            >
                              {t.adminPlan1mOption}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy || getCurrentPlanChoice(u) === '3m'}
                              onClick={() => void handlePlanChange(u.email, '3m')}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                                getCurrentPlanChoice(u) === '3m'
                                  ? 'bg-amber-600 text-white'
                                  : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                              }`}
                            >
                              {t.adminPlan3mOption}
                            </button>
                          </>
                        )}
                      </div>

                      {/* Admin / Block / Delete Actions */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {!u.isAdmin && !u.blocked && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleMakeAdmin(u.email)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 hover:bg-sky-100 text-[11px] font-bold cursor-pointer transition-colors"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>{t.adminMakeAdminBtn}</span>
                          </button>
                        )}

                        {!isProtected && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void handleToggleBlock(u.email, !u.blocked)
                              }
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors border ${
                                u.blocked
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                                  : 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100'
                              }`}
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>
                                {u.blocked ? t.adminUnblockBtn : t.adminBlockBtn}
                              </span>
                            </button>

                            {isDeletingConfirm ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleDeleteUser(u.email)}
                                  className="px-2.5 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-700 text-white text-[11px] font-bold cursor-pointer"
                                >
                                  {t.adminConfirmDeleteBtn}
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setConfirmDeleteEmail(null)}
                                  className="px-2 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold cursor-pointer"
                                >
                                  {t.adminCancelActionBtn}
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteEmail(u.email)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-pink-50 border border-pink-200 text-pink-700 hover:bg-pink-100 text-[11px] font-bold cursor-pointer transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>{t.adminDeleteBtn}</span>
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          </div>
        </div>
      </div>
    </div>
  );
}
