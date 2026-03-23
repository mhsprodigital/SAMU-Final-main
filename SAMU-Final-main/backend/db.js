import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, '..', 'database.sqlite');
export const db = new Database(dbPath);

// Criar tabelas para armazenar as entidades como JSON
db.exec(`
  CREATE TABLE IF NOT EXISTS store (
    key TEXT PRIMARY KEY,
    value TEXT
  );
`);

/**
 * Retorna o valor (parseado como JSON) de uma chave, ou o fallback
 */
export function getFromStore(key, fallback = null) {
  const row = db.prepare('SELECT value FROM store WHERE key = ?').get(key);
  if (row && row.value) {
    try {
      return JSON.parse(row.value);
    } catch (e) {
      console.error(`Erro ao parsear JSON no store para a chave ${key}`, e);
      return fallback;
    }
  }
  return fallback;
}

/**
 * Salva um valor (como JSON) em uma chave
 */
export function saveToStore(key, value) {
  const jsonValue = JSON.stringify(value);
  db.prepare(`
    INSERT INTO store (key, value)
    VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).run(key, jsonValue);
}
