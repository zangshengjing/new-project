import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, 'data', 'hot-monitor.db');

let db;

export function getDb() {
  if (!db) {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initTables();
  }
  return db;
}

function initTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS keywords (
      id TEXT PRIMARY KEY,
      keyword TEXT NOT NULL UNIQUE,
      category TEXT DEFAULT '',
      enabled INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      last_checked TEXT,
      hit_count INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS hotspots (
      id TEXT PRIMARY KEY,
      keyword TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      link TEXT DEFAULT '',
      source TEXT DEFAULT '',
      pub_date TEXT,
      ai_summary TEXT DEFAULT '',
      ai_hot_score INTEGER DEFAULT 0,
      ai_is_real INTEGER DEFAULT 1,
      ai_reason TEXT DEFAULT '',
      ai_category TEXT DEFAULT '',
      discovered_at TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS alerts (
      id TEXT PRIMARY KEY,
      hotspot_id TEXT,
      keyword TEXT NOT NULL,
      title TEXT NOT NULL,
      summary TEXT DEFAULT '',
      hot_score INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}

// ==================== Keywords ====================
export function getAllKeywords() {
  return getDb().prepare('SELECT * FROM keywords ORDER BY created_at DESC').all();
}

export function getKeywordById(id) {
  return getDb().prepare('SELECT * FROM keywords WHERE id = ?').get(id);
}

export function addKeyword({ id, keyword, category = '', enabled = 1 }) {
  const now = new Date().toISOString();
  getDb().prepare(
    'INSERT INTO keywords (id, keyword, category, enabled, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(id, keyword.trim(), category, enabled ? 1 : 0, now);
  return getKeywordById(id);
}

export function updateKeyword(id, updates) {
  const fields = [];
  const values = [];
  for (const [k, v] of Object.entries(updates)) {
    if (['keyword', 'category', 'enabled', 'last_checked', 'hit_count'].includes(k)) {
      fields.push(`${k} = ?`);
      values.push(k === 'enabled' ? (v ? 1 : 0) : v);
    }
  }
  if (fields.length === 0) return null;
  values.push(id);
  getDb().prepare(`UPDATE keywords SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  return getKeywordById(id);
}

export function deleteKeyword(id) {
  return getDb().prepare('DELETE FROM keywords WHERE id = ?').run(id);
}

// ==================== Hotspots ====================
export function getHotspots({ keyword, limit = 50, unread = false } = {}) {
  let sql = 'SELECT * FROM hotspots WHERE 1=1';
  const params = [];
  if (keyword) { sql += ' AND keyword = ?'; params.push(keyword); }
  if (unread) { sql += ' AND is_read = 0'; }
  sql += ' ORDER BY discovered_at DESC LIMIT ?';
  params.push(limit);
  return getDb().prepare(sql).all(...params);
}

export function addHotspot(data) {
  const now = new Date().toISOString();
  getDb().prepare(`
    INSERT INTO hotspots (id, keyword, title, description, link, source, pub_date,
      ai_summary, ai_hot_score, ai_is_real, ai_reason, ai_category, discovered_at, is_read)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
  `).run(
    data.id, data.keyword, data.title, data.description || '', data.link || '',
    data.source || '', data.pub_date || null,
    data.ai_summary || '', data.ai_hot_score || 0, data.ai_is_real ? 1 : 0,
    data.ai_reason || '', data.ai_category || '', now
  );
  return getDb().prepare('SELECT * FROM hotspots WHERE id = ?').get(data.id);
}

export function markHotspotRead(id) {
  return getDb().prepare('UPDATE hotspots SET is_read = 1 WHERE id = ?').run(id);
}

export function markAllHotspotsRead() {
  return getDb().prepare('UPDATE hotspots SET is_read = 1').run();
}

export function hotspotExists(link) {
  if (!link) return false;
  const row = getDb().prepare('SELECT id FROM hotspots WHERE link = ?').get(link);
  return !!row;
}

// ==================== Alerts ====================
export function getAlerts({ limit = 20, unread = false } = {}) {
  let sql = 'SELECT * FROM alerts WHERE 1=1';
  const params = [];
  if (unread) { sql += ' AND is_read = 0'; params.push(); }
  sql += ' ORDER BY created_at DESC LIMIT ?';
  params.push(limit);
  return getDb().prepare(sql).all(...params);
}

export function addAlert(data) {
  const now = new Date().toISOString();
  getDb().prepare(`
    INSERT INTO alerts (id, hotspot_id, keyword, title, summary, hot_score, created_at, is_read)
    VALUES (?, ?, ?, ?, ?, ?, ?, 0)
  `).run(data.id, data.hotspot_id || '', data.keyword, data.title, data.summary || '', data.hot_score || 0, now);
}

export function markAlertRead(id) {
  return getDb().prepare('UPDATE alerts SET is_read = 1 WHERE id = ?').run(id);
}

// ==================== Settings ====================
export function getSettings() {
  const rows = getDb().prepare('SELECT key, value FROM settings').all();
  const obj = {};
  for (const r of rows) obj[r.key] = r.value;
  return obj;
}

export function saveSetting(key, value) {
  getDb().prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = ?'
  ).run(key, String(value), String(value));
}

// ==================== Stats ====================
export function getStats() {
  const totalKeywords = getDb().prepare('SELECT COUNT(*) as count FROM keywords').get().count;
  const activeKeywords = getDb().prepare('SELECT COUNT(*) as count FROM keywords WHERE enabled = 1').get().count;
  const totalHotspots = getDb().prepare('SELECT COUNT(*) as count FROM hotspots').get().count;
  const unreadHotspots = getDb().prepare('SELECT COUNT(*) as count FROM hotspots WHERE is_read = 0').get().count;
  const totalAlerts = getDb().prepare('SELECT COUNT(*) as count FROM alerts').get().count;
  const unreadAlerts = getDb().prepare('SELECT COUNT(*) as count FROM alerts WHERE is_read = 0').get().count;
  const lastUpdate = getDb().prepare('SELECT discovered_at FROM hotspots ORDER BY discovered_at DESC LIMIT 1').get();
  return { totalKeywords, activeKeywords, totalHotspots, unreadHotspots, totalAlerts, unreadAlerts, lastUpdate: lastUpdate?.discovered_at || null };
}
