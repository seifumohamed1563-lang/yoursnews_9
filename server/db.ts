import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DEFAULT_DB_PATH =
  process.env.DB_PATH || path.join(os.tmpdir(), 'yoursnwews.sqlite');

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  const dir = path.dirname(DEFAULT_DB_PATH);
  fs.mkdirSync(dir, { recursive: true });

  const db = new DatabaseSync(DEFAULT_DB_PATH);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');

  const migrationPath = path.resolve(
    process.cwd(),
    'migrations/0001_init.sql'
  );
  if (fs.existsSync(migrationPath)) {
    const sql = fs.readFileSync(migrationPath, 'utf-8');
    db.exec(sql);
  }

  dbInstance = db;
  return db;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, expectedHex] = stored.split(':');
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export interface DbUser {
  id: string;
  email: string;
  displayName: string;
  role: string;
  createdAt: string;
}

export function createUser(params: {
  email: string;
  displayName: string;
  password: string;
}): { user?: DbUser; error?: string } {
  const db = getDb();
  const normalizedEmail = params.email.trim().toLowerCase();
  const existing = db
    .prepare('SELECT id FROM users WHERE email = ?')
    .get(normalizedEmail) as { id: string } | undefined;

  if (existing) {
    return { error: 'An account with this email already exists.' };
  }

  const id = `usr_${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const pwHash = hashPassword(params.password);

  db.prepare(
    'INSERT INTO users (id, email, display_name, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(id, normalizedEmail, params.displayName.trim(), pwHash, 'member', now);

  db.prepare(
    'INSERT INTO user_preferences (user_id, updated_at) VALUES (?, ?)'
  ).run(id, now);

  return {
    user: {
      id,
      email: normalizedEmail,
      displayName: params.displayName.trim(),
      role: 'member',
      createdAt: now,
    },
  };
}

export function authenticateUser(params: {
  email: string;
  password: string;
}): DbUser | null {
  const db = getDb();
  const normalizedEmail = params.email.trim().toLowerCase();
  const row = db
    .prepare(
      'SELECT id, email, display_name, password_hash, role, created_at FROM users WHERE email = ?'
    )
    .get(normalizedEmail) as
    | {
        id: string;
        email: string;
        display_name: string;
        password_hash: string;
        role: string;
        created_at: string;
      }
    | undefined;

  if (!row || !verifyPassword(params.password, row.password_hash)) {
    return null;
  }

  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    role: row.role,
    createdAt: row.created_at,
  };
}

export function createSession(userId: string): {
  token: string;
  expiresAt: string;
} {
  const db = getDb();
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSessionToken(token);
  const id = `ses_${crypto.randomUUID()}`;
  const now = new Date();
  const expires = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

  db.prepare(
    'INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(id, userId, tokenHash, expires.toISOString(), now.toISOString());

  return { token, expiresAt: expires.toISOString() };
}

export function getUserBySessionToken(token: string): DbUser | null {
  if (!token) return null;
  const db = getDb();
  const tokenHash = hashSessionToken(token);
  const row = db
    .prepare(
      `SELECT u.id, u.email, u.display_name, u.role, u.created_at, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as
    | {
        id: string;
        email: string;
        display_name: string;
        role: string;
        created_at: string;
        expires_at: string;
      }
    | undefined;

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }

  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    role: row.role,
    createdAt: row.created_at,
  };
}

export function deleteSession(token: string): void {
  if (!token) return;
  const db = getDb();
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(
    hashSessionToken(token)
  );
}
