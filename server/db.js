import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, 'data', 'galeri.sqlite');
const db = new Database(dbPath);

// Performans ve veri güvenliği için WAL modu
db.pragma('journal_mode = WAL');

// Tabloları oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS contents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    slug TEXT UNIQUE,
    summary TEXT,
    body TEXT,
    image_url TEXT,
    category TEXT,
    status INTEGER DEFAULT 1,
    tags TEXT,
    created_at TEXT,
    year INTEGER,
    mileage INTEGER,
    price REAL,
    down_payment REAL,
    monthly_rate REAL,
    interest_rate REAL,
    term_months INTEGER,
    min_term_months INTEGER DEFAULT 12,
    max_term_months INTEGER DEFAULT 72,
    phone TEXT,
    features TEXT,
    images TEXT,
    sort_order INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS offers (
    id TEXT PRIMARY KEY,
    customer_name TEXT,
    customer_email TEXT,
    customer_phone TEXT,
    car_id INTEGER,
    car_title TEXT,
    price REAL,
    down_payment REAL,
    term_months INTEGER,
    monthly_rate REAL,
    created_at TEXT
  );

  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    password_hash TEXT,
    created_at TEXT
  );

  CREATE TABLE IF NOT EXISTS translations_cache (
    source_hash TEXT NOT NULL,
    target_lang TEXT NOT NULL,
    source_text TEXT NOT NULL,
    translated_text TEXT NOT NULL,
    created_at TEXT,
    PRIMARY KEY (source_hash, target_lang)
  );
`);

// Mevcut veritabanı için güvenli sütun göçü (min/max taksit sayısı)
try {
  const columns = db.prepare('PRAGMA table_info(contents)').all().map(c => c.name);
  if (!columns.includes('min_term_months')) {
    db.exec('ALTER TABLE contents ADD COLUMN min_term_months INTEGER DEFAULT 12;');
  }
  if (!columns.includes('max_term_months')) {
    db.exec('ALTER TABLE contents ADD COLUMN max_term_months INTEGER DEFAULT 72;');
  }
  // DSGVO: teklif için verilen onayın zamanı ve müşterinin dili
  const offerColumns = db.prepare('PRAGMA table_info(offers)').all().map(c => c.name);
  if (!offerColumns.includes('consent_at')) {
    db.exec('ALTER TABLE offers ADD COLUMN consent_at TEXT;');
  }
  if (!offerColumns.includes('language')) {
    db.exec('ALTER TABLE offers ADD COLUMN language TEXT;');
  }
} catch (err) {
  console.warn('Migration warning:', err.message);
}

export default db;
