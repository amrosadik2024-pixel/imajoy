import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import type {
  AccountPlan,
  AccountPlanDuration,
  AccountStatsBackup,
  MatchHistoryEntry,
  UserAccountSummary,
} from '../types/game.ts';

export const SUPER_ADMIN_EMAIL = 'amrosadik2024@gmail.com';
export const SESSION_COOKIE_NAME = 'imajoy_session';
const VERIFY_TOKEN_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

interface StoredAccountRecord {
  email: string;
  name: string;
  pendingName: string | null;
  verified: boolean;
  verifyTokenHash: string | null;
  verifyTokenExpiresAt: number | null;
  isAdmin: boolean;
  plan: AccountPlan;
  planDuration: AccountPlanDuration;
  planExpiresAt: string | null;
  blocked: boolean;
  createdAt: string;
  updatedAt: string;
  lastBackupAt: string | null;
  statsBackup: AccountStatsBackup;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase().slice(0, 160);
}

export function isValidEmail(raw: string): boolean {
  const email = normalizeEmail(raw);
  return email.length >= 5 && email.length <= 160 && EMAIL_REGEX.test(email);
}

export function sanitizeName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, 28);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function addCalendarMonths(baseDate: Date, months: number): string {
  const d = new Date(baseDate.getTime());
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString();
}

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export class AccountStore {
  private accountsFile: string;
  private dataDir: string;
  private accounts = new Map<string, StoredAccountRecord>();
  private sessionSecret: string;

  constructor(dataDir: string) {
    this.dataDir = dataDir;
    this.accountsFile = path.join(dataDir, 'accounts.json');
    this.sessionSecret = this.resolveSessionSecret(dataDir);
    this.loadFromDisk();
  }

  private resolveSessionSecret(dataDir: string): string {
    const envSecret = process.env.SESSION_SECRET?.trim();
    if (envSecret) return envSecret;

    const secretFile = path.join(dataDir, '.session_secret');
    try {
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      if (fs.existsSync(secretFile)) {
        const stored = fs.readFileSync(secretFile, 'utf8').trim();
        if (stored.length >= 32) {
          return stored;
        }
      }
      const stableFallback = 'imajoy_persisted_session_secret_b9521844_a30c_48cb_a751_ce5742174ac4';
      fs.writeFileSync(secretFile, stableFallback, { encoding: 'utf8', mode: 0o600 });
      return stableFallback;
    } catch {
      return 'imajoy_persisted_session_secret_b9521844_a30c_48cb_a751_ce5742174ac4';
    }
  }

  private loadFromDisk(): void {
    try {
      if (!fs.existsSync(this.dataDir)) {
        fs.mkdirSync(this.dataDir, { recursive: true });
      }
      if (!fs.existsSync(this.accountsFile)) {
        fs.writeFileSync(this.accountsFile, JSON.stringify([], null, 2), 'utf8');
        return;
      }
      const raw = fs.readFileSync(this.accountsFile, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item && typeof item.email === 'string') {
            const email = normalizeEmail(item.email);
            const record: StoredAccountRecord = {
              email,
              name: sanitizeName(String(item.name || 'Pemain')) || 'Pemain',
              pendingName:
                typeof item.pendingName === 'string'
                  ? sanitizeName(item.pendingName)
                  : null,
              verified: Boolean(item.verified),
              verifyTokenHash:
                typeof item.verifyTokenHash === 'string'
                  ? item.verifyTokenHash
                  : null,
              verifyTokenExpiresAt:
                typeof item.verifyTokenExpiresAt === 'number'
                  ? item.verifyTokenExpiresAt
                  : null,
              isAdmin: Boolean(item.isAdmin),
              plan: item.plan === 'premium' ? 'premium' : 'free',
              planDuration:
                item.planDuration === '1m' ||
                item.planDuration === '3m' ||
                item.planDuration === 'forever'
                  ? item.planDuration
                  : 'none',
              planExpiresAt:
                typeof item.planExpiresAt === 'string'
                  ? item.planExpiresAt
                  : null,
              blocked: Boolean(item.blocked),
              createdAt:
                typeof item.createdAt === 'string'
                  ? item.createdAt
                  : new Date().toISOString(),
              updatedAt:
                typeof item.updatedAt === 'string'
                  ? item.updatedAt
                  : new Date().toISOString(),
              lastBackupAt:
                typeof item.lastBackupAt === 'string'
                  ? item.lastBackupAt
                  : null,
              statsBackup: {
                matchesPlayed: Number(item.statsBackup?.matchesPlayed) || 0,
                matchesWon: Number(item.statsBackup?.matchesWon) || 0,
                roundsWon: Number(item.statsBackup?.roundsWon) || 0,
                lastGameName:
                  typeof item.statsBackup?.lastGameName === 'string'
                    ? item.statsBackup.lastGameName
                    : null,
                lastPlayedAt:
                  typeof item.statsBackup?.lastPlayedAt === 'string'
                    ? item.statsBackup.lastPlayedAt
                    : null,
              },
            };
            this.normalizeRecord(record);
            this.accounts.set(email, record);
          }
        }
      }
    } catch (err) {
      console.error('Failed to load accounts store:', err);
    }
  }

  private saveToDisk(): void {
    try {
      if (!fs.existsSync(this.dataDir)) {
        fs.mkdirSync(this.dataDir, { recursive: true });
      }
      const list = Array.from(this.accounts.values());
      const tmpPath = `${this.accountsFile}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(list, null, 2), 'utf8');
      fs.renameSync(tmpPath, this.accountsFile);
    } catch (err) {
      console.error('Failed to save accounts store:', err);
    }
  }

  private normalizeRecord(record: StoredAccountRecord): boolean {
    let changed = false;
    if (record.email === SUPER_ADMIN_EMAIL && record.verified) {
      if (!record.isAdmin) {
        record.isAdmin = true;
        changed = true;
      }
      if (record.blocked) {
        record.blocked = false;
        changed = true;
      }
    }

    if (record.isAdmin) {
      if (
        record.plan !== 'premium' ||
        record.planDuration !== 'forever' ||
        record.planExpiresAt !== null
      ) {
        record.plan = 'premium';
        record.planDuration = 'forever';
        record.planExpiresAt = null;
        changed = true;
      }
    } else if (record.plan === 'premium' && record.planExpiresAt) {
      const expMs = new Date(record.planExpiresAt).getTime();
      if (!Number.isFinite(expMs) || Date.now() > expMs) {
        record.plan = 'free';
        record.planDuration = 'none';
        record.planExpiresAt = null;
        changed = true;
      }
    }
    return changed;
  }

  public serializeSummary(record: StoredAccountRecord): UserAccountSummary {
    if (this.normalizeRecord(record)) {
      this.saveToDisk();
    }
    return {
      email: record.email,
      name: record.name,
      verified: record.verified,
      isAdmin: record.isAdmin,
      plan: record.plan,
      planDuration: record.planDuration,
      planExpiresAt: record.planExpiresAt,
      blocked: record.blocked,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
      lastBackupAt: record.lastBackupAt,
      statsBackup: { ...record.statsBackup },
    };
  }

  public createSessionToken(email: string): string {
    const payloadObj = {
      email: normalizeEmail(email),
      exp: Date.now() + SESSION_TTL_MS,
      nonce: crypto.randomBytes(8).toString('hex'),
    };
    const payload = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString(
      'base64url',
    );
    const sig = crypto
      .createHmac('sha256', this.sessionSecret)
      .update(payload)
      .digest('base64url');
    return `${payload}.${sig}`;
  }

  public verifySessionToken(token: string | undefined | null): string | null {
    if (!token || typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payload, sig] = parts;
    if (!payload || !sig) return null;

    const expectedSig = crypto
      .createHmac('sha256', this.sessionSecret)
      .update(payload)
      .digest('base64url');

    const sigBuf = Buffer.from(sig, 'utf8');
    const expBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

    try {
      const parsed = JSON.parse(
        Buffer.from(payload, 'base64url').toString('utf8'),
      ) as { email?: string; exp?: number };
      if (!parsed.email || typeof parsed.exp !== 'number') return null;
      if (Date.now() > parsed.exp) return null;
      return normalizeEmail(parsed.email);
    } catch {
      return null;
    }
  }

  public getAccount(email: string): UserAccountSummary | null {
    const rec = this.accounts.get(normalizeEmail(email));
    if (!rec) return null;
    return this.serializeSummary(rec);
  }

  public getVerifiedAccount(email: string): UserAccountSummary | null {
    const rec = this.accounts.get(normalizeEmail(email));
    if (!rec || !rec.verified) return null;
    return this.serializeSummary(rec);
  }

  public isEmailBlocked(email: string): boolean {
    const rec = this.accounts.get(normalizeEmail(email));
    return Boolean(rec?.blocked);
  }

  public registerEmail(
    rawName: string,
    rawEmail: string,
    history: MatchHistoryEntry[],
  ):
    | { ok: true; rawToken: string; account: UserAccountSummary }
    | { ok: false; code: 'INVALID_NAME' | 'INVALID_EMAIL' | 'BLOCKED' } {
    const name = sanitizeName(rawName);
    const email = normalizeEmail(rawEmail);

    if (!name) return { ok: false, code: 'INVALID_NAME' };
    if (!isValidEmail(email)) return { ok: false, code: 'INVALID_EMAIL' };

    const existing = this.accounts.get(email);
    if (existing?.blocked) {
      return { ok: false, code: 'BLOCKED' };
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(rawToken);
    const expiresAt = Date.now() + VERIFY_TOKEN_TTL_MS;
    const nowIso = new Date().toISOString();

    if (existing) {
      if (!existing.verified) {
        existing.name = name;
        existing.pendingName = null;
      } else {
        // Cross-device login or re-registration: keep verified profile & name until link verified
        existing.pendingName = name;
      }
      existing.verifyTokenHash = tokenHash;
      existing.verifyTokenExpiresAt = expiresAt;
      existing.updatedAt = nowIso;
      this.saveToDisk();
      return {
        ok: true,
        rawToken,
        account: this.serializeSummary(existing),
      };
    }

    const initialBackup = computeHistoryBackupForName(name, history);

    const created: StoredAccountRecord = {
      email,
      name,
      pendingName: null,
      verified: false,
      verifyTokenHash: tokenHash,
      verifyTokenExpiresAt: expiresAt,
      isAdmin: false,
      plan: 'free',
      planDuration: 'none',
      planExpiresAt: null,
      blocked: false,
      createdAt: nowIso,
      updatedAt: nowIso,
      lastBackupAt: nowIso,
      statsBackup: initialBackup,
    };

    this.accounts.set(email, created);
    this.saveToDisk();
    return {
      ok: true,
      rawToken,
      account: this.serializeSummary(created),
    };
  }

  public verifyToken(
    rawToken: string,
    history: MatchHistoryEntry[],
  ):
    | { ok: true; account: UserAccountSummary; restoredBackup: boolean }
    | { ok: false; code: 'INVALID_OR_EXPIRED' | 'BLOCKED' } {
    if (!rawToken || typeof rawToken !== 'string') {
      return { ok: false, code: 'INVALID_OR_EXPIRED' };
    }

    const tokenHash = hashToken(rawToken.trim());
    let matched: StoredAccountRecord | null = null;
    for (const rec of this.accounts.values()) {
      if (rec.verifyTokenHash && rec.verifyTokenHash === tokenHash) {
        matched = rec;
        break;
      }
    }

    if (!matched) {
      return { ok: false, code: 'INVALID_OR_EXPIRED' };
    }
    if (
      !matched.verifyTokenExpiresAt ||
      Date.now() > matched.verifyTokenExpiresAt
    ) {
      return { ok: false, code: 'INVALID_OR_EXPIRED' };
    }
    if (matched.blocked) {
      return { ok: false, code: 'BLOCKED' };
    }

    const wasAlreadyVerified = matched.verified;
    const nowIso = new Date().toISOString();

    matched.verified = true;
    matched.verifyTokenHash = null;
    matched.verifyTokenExpiresAt = null;

    if (!wasAlreadyVerified && matched.pendingName) {
      matched.name = matched.pendingName;
    }
    matched.pendingName = null;

    // Auto-grant admin & forever premium to amrosadik2024@gmail.com upon verification
    if (matched.email === SUPER_ADMIN_EMAIL) {
      matched.isAdmin = true;
      matched.plan = 'premium';
      matched.planDuration = 'forever';
      matched.planExpiresAt = null;
    }

    // Refresh backup stats from history while never losing higher accumulated counts
    const historyStats = computeHistoryBackupForName(matched.name, history);
    matched.statsBackup = {
      matchesPlayed: Math.max(
        matched.statsBackup.matchesPlayed,
        historyStats.matchesPlayed,
      ),
      matchesWon: Math.max(
        matched.statsBackup.matchesWon,
        historyStats.matchesWon,
      ),
      roundsWon: Math.max(
        matched.statsBackup.roundsWon,
        historyStats.roundsWon,
      ),
      lastGameName:
        matched.statsBackup.lastGameName || historyStats.lastGameName || null,
      lastPlayedAt:
        matched.statsBackup.lastPlayedAt || historyStats.lastPlayedAt || null,
    };

    matched.lastBackupAt = nowIso;
    matched.updatedAt = nowIso;
    this.normalizeRecord(matched);
    this.saveToDisk();

    return {
      ok: true,
      account: this.serializeSummary(matched),
      restoredBackup: wasAlreadyVerified,
    };
  }

  public verifyGoogleAccount(
    rawEmail: string,
    rawName: string,
    history: MatchHistoryEntry[],
  ):
    | { ok: true; account: UserAccountSummary; restoredBackup: boolean }
    | { ok: false; code: 'INVALID_EMAIL' | 'BLOCKED' } {
    const email = normalizeEmail(rawEmail);
    if (!isValidEmail(email)) {
      return { ok: false, code: 'INVALID_EMAIL' };
    }

    const cleanName = sanitizeName(rawName) || email.split('@')[0] || 'Pemain';
    const existing = this.accounts.get(email);
    if (existing?.blocked) {
      return { ok: false, code: 'BLOCKED' };
    }

    const nowIso = new Date().toISOString();

    if (existing) {
      const wasAlreadyVerified = existing.verified;
      existing.verified = true;
      existing.verifyTokenHash = null;
      existing.verifyTokenExpiresAt = null;
      existing.pendingName = null;
      if (!wasAlreadyVerified && cleanName) {
        existing.name = cleanName;
      }
      if (existing.email === SUPER_ADMIN_EMAIL) {
        existing.isAdmin = true;
        existing.plan = 'premium';
        existing.planDuration = 'forever';
        existing.planExpiresAt = null;
      }

      const historyStats = computeHistoryBackupForName(existing.name, history);
      existing.statsBackup = {
        matchesPlayed: Math.max(
          existing.statsBackup.matchesPlayed,
          historyStats.matchesPlayed,
        ),
        matchesWon: Math.max(
          existing.statsBackup.matchesWon,
          historyStats.matchesWon,
        ),
        roundsWon: Math.max(
          existing.statsBackup.roundsWon,
          historyStats.roundsWon,
        ),
        lastGameName:
          existing.statsBackup.lastGameName ||
          historyStats.lastGameName ||
          null,
        lastPlayedAt:
          existing.statsBackup.lastPlayedAt ||
          historyStats.lastPlayedAt ||
          null,
      };
      existing.lastBackupAt = nowIso;
      existing.updatedAt = nowIso;
      this.normalizeRecord(existing);
      this.saveToDisk();

      return {
        ok: true,
        account: this.serializeSummary(existing),
        restoredBackup: wasAlreadyVerified,
      };
    }

    const isSuperAdmin = email === SUPER_ADMIN_EMAIL;
    const created: StoredAccountRecord = {
      email,
      name: cleanName,
      pendingName: null,
      verified: true,
      verifyTokenHash: null,
      verifyTokenExpiresAt: null,
      isAdmin: isSuperAdmin,
      plan: isSuperAdmin ? 'premium' : 'free',
      planDuration: isSuperAdmin ? 'forever' : 'none',
      planExpiresAt: null,
      blocked: false,
      createdAt: nowIso,
      updatedAt: nowIso,
      lastBackupAt: nowIso,
      statsBackup: computeHistoryBackupForName(cleanName, history),
    };

    this.normalizeRecord(created);
    this.accounts.set(email, created);
    this.saveToDisk();

    return {
      ok: true,
      account: this.serializeSummary(created),
      restoredBackup: false,
    };
  }

  public loginRegisteredGoogleAccount(
    rawEmail: string,
    history: MatchHistoryEntry[],
  ):
    | { ok: true; account: UserAccountSummary; restoredBackup: boolean }
    | { ok: false; code: 'INVALID_EMAIL' | 'NOT_REGISTERED' | 'BLOCKED' } {
    const email = normalizeEmail(rawEmail);
    if (!isValidEmail(email)) {
      return { ok: false, code: 'INVALID_EMAIL' };
    }

    const existing = this.accounts.get(email);
    if (!existing || !existing.verified) {
      return { ok: false, code: 'NOT_REGISTERED' };
    }
    if (existing.blocked) {
      return { ok: false, code: 'BLOCKED' };
    }

    const nowIso = new Date().toISOString();
    if (existing.email === SUPER_ADMIN_EMAIL) {
      existing.isAdmin = true;
      existing.plan = 'premium';
      existing.planDuration = 'forever';
      existing.planExpiresAt = null;
    }

    const historyStats = computeHistoryBackupForName(existing.name, history);
    existing.statsBackup = {
      matchesPlayed: Math.max(
        existing.statsBackup.matchesPlayed,
        historyStats.matchesPlayed,
      ),
      matchesWon: Math.max(
        existing.statsBackup.matchesWon,
        historyStats.matchesWon,
      ),
      roundsWon: Math.max(
        existing.statsBackup.roundsWon,
        historyStats.roundsWon,
      ),
      lastGameName:
        existing.statsBackup.lastGameName ||
        historyStats.lastGameName ||
        null,
      lastPlayedAt:
        existing.statsBackup.lastPlayedAt ||
        historyStats.lastPlayedAt ||
        null,
    };
    existing.lastBackupAt = nowIso;
    existing.updatedAt = nowIso;
    this.normalizeRecord(existing);
    this.saveToDisk();

    return {
      ok: true,
      account: this.serializeSummary(existing),
      restoredBackup: true,
    };
  }

  public renameAccount(
    rawEmail: string,
    rawNewName: string,
  ):
    | { ok: true; account: UserAccountSummary }
    | { ok: false; code: 'INVALID_NAME' | 'NOT_FOUND' | 'BLOCKED' } {
    const email = normalizeEmail(rawEmail);
    const name = sanitizeName(rawNewName);
    if (!name) return { ok: false, code: 'INVALID_NAME' };

    const rec = this.accounts.get(email);
    if (!rec) return { ok: false, code: 'NOT_FOUND' };
    if (rec.blocked) return { ok: false, code: 'BLOCKED' };

    rec.name = name;
    rec.updatedAt = new Date().toISOString();
    this.saveToDisk();
    return { ok: true, account: this.serializeSummary(rec) };
  }

  public listAccounts(): UserAccountSummary[] {
    let anyChanged = false;
    const list: UserAccountSummary[] = [];
    for (const rec of this.accounts.values()) {
      if (this.normalizeRecord(rec)) {
        anyChanged = true;
      }
      list.push(this.serializeSummary(rec));
    }
    if (anyChanged) {
      this.saveToDisk();
    }
    return list.sort((a, b) => {
      if (a.isAdmin !== b.isAdmin) return a.isAdmin ? -1 : 1;
      if (a.verified !== b.verified) return a.verified ? -1 : 1;
      return (
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    });
  }

  public setUserPlan(
    targetEmailRaw: string,
    choice: 'free' | '1m' | '3m',
  ):
    | { ok: true; account: UserAccountSummary }
    | { ok: false; code: 'NOT_FOUND' | 'ADMIN_PLAN_LOCKED' } {
    const email = normalizeEmail(targetEmailRaw);
    const rec = this.accounts.get(email);
    if (!rec) return { ok: false, code: 'NOT_FOUND' };
    if (rec.isAdmin) return { ok: false, code: 'ADMIN_PLAN_LOCKED' };

    const now = new Date();
    if (choice === 'free') {
      rec.plan = 'free';
      rec.planDuration = 'none';
      rec.planExpiresAt = null;
    } else if (choice === '1m') {
      rec.plan = 'premium';
      rec.planDuration = '1m';
      rec.planExpiresAt = addCalendarMonths(now, 1);
    } else {
      rec.plan = 'premium';
      rec.planDuration = '3m';
      rec.planExpiresAt = addCalendarMonths(now, 3);
    }
    rec.updatedAt = now.toISOString();
    rec.lastBackupAt = now.toISOString();
    this.saveToDisk();
    return { ok: true, account: this.serializeSummary(rec) };
  }

  public makeUserAdmin(
    targetEmailRaw: string,
  ):
    | { ok: true; account: UserAccountSummary }
    | { ok: false; code: 'NOT_FOUND' | 'BLOCKED' } {
    const email = normalizeEmail(targetEmailRaw);
    const rec = this.accounts.get(email);
    if (!rec) return { ok: false, code: 'NOT_FOUND' };
    if (rec.blocked) return { ok: false, code: 'BLOCKED' };

    const nowIso = new Date().toISOString();
    rec.isAdmin = true;
    rec.plan = 'premium';
    rec.planDuration = 'forever';
    rec.planExpiresAt = null;
    rec.updatedAt = nowIso;
    rec.lastBackupAt = nowIso;
    this.saveToDisk();
    return { ok: true, account: this.serializeSummary(rec) };
  }

  public setUserBlocked(
    targetEmailRaw: string,
    blocked: boolean,
    actorEmailRaw: string,
  ):
    | { ok: true; account: UserAccountSummary }
    | { ok: false; code: 'NOT_FOUND' | 'PROTECTED' } {
    const targetEmail = normalizeEmail(targetEmailRaw);
    const actorEmail = normalizeEmail(actorEmailRaw);
    if (targetEmail === SUPER_ADMIN_EMAIL || targetEmail === actorEmail) {
      return { ok: false, code: 'PROTECTED' };
    }
    const rec = this.accounts.get(targetEmail);
    if (!rec) return { ok: false, code: 'NOT_FOUND' };

    const nowIso = new Date().toISOString();
    rec.blocked = blocked;
    rec.updatedAt = nowIso;
    this.saveToDisk();
    return { ok: true, account: this.serializeSummary(rec) };
  }

  public deleteUser(
    targetEmailRaw: string,
    actorEmailRaw: string,
  ): { ok: true } | { ok: false; code: 'NOT_FOUND' | 'PROTECTED' } {
    const targetEmail = normalizeEmail(targetEmailRaw);
    const actorEmail = normalizeEmail(actorEmailRaw);
    if (targetEmail === SUPER_ADMIN_EMAIL || targetEmail === actorEmail) {
      return { ok: false, code: 'PROTECTED' };
    }
    if (!this.accounts.has(targetEmail)) {
      return { ok: false, code: 'NOT_FOUND' };
    }
    this.accounts.delete(targetEmail);
    this.saveToDisk();
    return { ok: true };
  }

  public backupMatchForAccounts(
    entry: MatchHistoryEntry,
    connectedEmailsByName: Map<string, string>,
  ): void {
    const nowIso = new Date().toISOString();
    let changed = false;

    const participants: Array<{ name: string; score: number }> =
      entry.playersSummary && entry.playersSummary.length > 0
        ? entry.playersSummary
            .filter((p) => !p.isBot)
            .map((p) => ({ name: p.name, score: p.score }))
        : [
            { name: entry.player1Name, score: entry.player1Score },
            { name: entry.player2Name, score: entry.player2Score },
          ];

    const kingLower = entry.kingName.trim().toLowerCase();

    for (const p of participants) {
      const pNameLower = p.name.trim().toLowerCase();
      const emailHint = connectedEmailsByName.get(pNameLower);

      for (const rec of this.accounts.values()) {
        if (!rec.verified || rec.blocked) continue;
        const matchesAccount =
          (emailHint && rec.email === emailHint) ||
          rec.name.trim().toLowerCase() === pNameLower;

        if (matchesAccount) {
          rec.statsBackup.matchesPlayed += 1;
          rec.statsBackup.roundsWon += p.score;
          if (kingLower === pNameLower) {
            rec.statsBackup.matchesWon += 1;
          }
          rec.statsBackup.lastGameName = entry.gameName;
          rec.statsBackup.lastPlayedAt = entry.playedAt;
          rec.lastBackupAt = nowIso;
          rec.updatedAt = nowIso;
          changed = true;
        }
      }
    }

    if (changed) {
      this.saveToDisk();
    }
  }
}

function computeHistoryBackupForName(
  playerName: string,
  history: MatchHistoryEntry[],
): AccountStatsBackup {
  const target = playerName.trim().toLowerCase();
  let matchesPlayed = 0;
  let matchesWon = 0;
  let roundsWon = 0;
  let lastGameName: string | null = null;
  let lastPlayedAt: string | null = null;

  for (const h of history) {
    const kingLower = h.kingName.trim().toLowerCase();
    if (h.playersSummary && h.playersSummary.length > 0) {
      const found = h.playersSummary.find(
        (ps) => ps.name.trim().toLowerCase() === target,
      );
      if (found) {
        matchesPlayed += 1;
        roundsWon += found.score;
        if (kingLower === target) matchesWon += 1;
        if (!lastPlayedAt) {
          lastPlayedAt = h.playedAt;
          lastGameName = h.gameName;
        }
      }
    } else if (h.player1Name.trim().toLowerCase() === target) {
      matchesPlayed += 1;
      roundsWon += h.player1Score;
      if (kingLower === target) matchesWon += 1;
      if (!lastPlayedAt) {
        lastPlayedAt = h.playedAt;
        lastGameName = h.gameName;
      }
    } else if (h.player2Name.trim().toLowerCase() === target) {
      matchesPlayed += 1;
      roundsWon += h.player2Score;
      if (kingLower === target) matchesWon += 1;
      if (!lastPlayedAt) {
        lastPlayedAt = h.playedAt;
        lastGameName = h.gameName;
      }
    }
  }

  return {
    matchesPlayed,
    matchesWon,
    roundsWon,
    lastGameName,
    lastPlayedAt,
  };
}

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim(),
  );
}

export async function sendVerificationEmail(
  toEmail: string,
  playerName: string,
  verifyUrl: string,
): Promise<{ sent: boolean; error?: string }> {
  if (!isSmtpConfigured()) {
    return { sent: false };
  }

  const host = process.env.SMTP_HOST!.trim();
  const port = Number(process.env.SMTP_PORT) || 587;
  const user = process.env.SMTP_USER!.trim();
  const pass = process.env.SMTP_PASS!.trim();
  const from = process.env.SMTP_FROM?.trim() || `IMAJOY <${user}>`;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  const safeName = escapeHtml(playerName);
  const safeUrl = escapeHtml(verifyUrl);

  const subject = 'IMAJOY - Verifikasi Email / تأكيد البريد الإلكتروني';
  const text = [
    `Halo ${playerName},`,
    '',
    'Klik tautan berikut untuk memverifikasi email akun IMAJOY kamu:',
    verifyUrl,
    '',
    `مرحباً ${playerName}،`,
    'اضغط على الرابط التالي لتأكيد بريدك الإلكتروني في IMAJOY:',
    verifyUrl,
  ].join('\n');

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; background: #f8fafc; border-radius: 16px; border: 1px solid #e2e8f0;">
      <h2 style="margin: 0 0 12px; color: #0f172a; font-size: 22px;">IMAJOY</h2>
      <p style="margin: 0 0 12px; color: #334155; font-size: 14px; line-height: 1.6;">
        Halo <strong>${safeName}</strong>, klik tombol di bawah untuk memverifikasi alamat email kamu dan mengaktifkan cadangan akun serta paket Plus.
      </p>
      <p style="margin: 0 0 20px; color: #334155; font-size: 14px; line-height: 1.6; direction: rtl; text-align: right;">
        مرحباً <strong>${safeName}</strong>، اضغط على الزر أدناه لتأكيد بريدك الإلكتروني وحفظ بياناتك في IMAJOY.
      </p>
      <div style="text-align: center; margin: 24px 0;">
        <a href="${safeUrl}" style="display: inline-block; padding: 12px 24px; background: #059669; color: #ffffff; text-decoration: none; font-weight: 700; border-radius: 12px; font-size: 14px;">
          Verifikasi Email / تأكيد البريد
        </a>
      </div>
      <p style="margin: 16px 0 0; color: #64748b; font-size: 12px; word-break: break-all;">
        ${safeUrl}
      </p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from,
      to: toEmail,
      subject,
      text,
      html,
    });
    return { sent: true };
  } catch (err) {
    console.error('Failed to send verification email:', err);
    return {
      sent: false,
      error: err instanceof Error ? err.message : 'SMTP error',
    };
  }
}
