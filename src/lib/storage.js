/**
 * On-device report storage in localStorage under key "fba.reports.v1".
 * Wrapped in try/catch so restricted environments never crash.
 */

export const STORAGE_KEY = 'fba.reports.v1';
export const LANGUAGE_STORAGE_KEY = 'fba.language.v1';

function resolveStorage(customStorage) {
  if (customStorage) return customStorage;
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function readAll(storage) {
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAll(storage, items) {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

export function listReports(customStorage) {
  const storage = resolveStorage(customStorage);
  return readAll(storage);
}

export function getReport(id, customStorage) {
  if (!id) return null;
  const items = listReports(customStorage);
  return items.find((item) => item && item.id === id) || null;
}

export function saveReport(report, customStorage) {
  const storage = resolveStorage(customStorage);
  const items = readAll(storage);
  const nowIso = new Date().toISOString();
  const id =
    (report && report.id) ||
    `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const record = {
    ...report,
    id,
    createdAt: (report && report.createdAt) || nowIso,
  };

  const next = [record, ...items.filter((item) => item && item.id !== id)];
  const saved = writeAll(storage, next);
  return saved ? record : null;
}

export function deleteReport(id, customStorage) {
  const storage = resolveStorage(customStorage);
  const items = readAll(storage);
  const next = items.filter((item) => item && item.id !== id);
  writeAll(storage, next);
  return next.length !== items.length;
}

export function deleteAllReports(customStorage) {
  const storage = resolveStorage(customStorage);
  if (!storage) return false;
  try {
    storage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function loadSavedLanguage(customStorage) {
  const storage = resolveStorage(customStorage);
  if (!storage) return null;
  try {
    return storage.getItem(LANGUAGE_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

export function saveLanguagePreference(code, customStorage) {
  const storage = resolveStorage(customStorage);
  if (!storage || !code) return false;
  try {
    storage.setItem(LANGUAGE_STORAGE_KEY, code);
    return true;
  } catch {
    return false;
  }
}

// Aliases matching concise names in spec
export const save = saveReport;
export const list = listReports;
export const get = getReport;
export const del = deleteReport;
export const deleteAll = deleteAllReports;
