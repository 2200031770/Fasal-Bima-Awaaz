import { describe, it, expect } from 'vitest';
import {
  STORAGE_KEY,
  saveReport,
  listReports,
  getReport,
  deleteReport,
  deleteAllReports,
} from '../src/lib/storage.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

describe('storage', () => {
  it('saves, lists, gets, deletes one, and deletes all under fba.reports.v1', () => {
    const store = createMemoryStorage();
    const r1 = saveReport({ crop: 'Paddy', damageType: 'hail' }, store);
    const r2 = saveReport({ crop: 'Cotton', damageType: 'flood' }, store);

    expect(store.getItem(STORAGE_KEY)).toBeTruthy();
    expect(listReports(store)).toHaveLength(2);
    expect(getReport(r1.id, store)?.crop).toBe('Paddy');

    expect(deleteReport(r1.id, store)).toBe(true);
    expect(listReports(store)).toHaveLength(1);
    expect(getReport(r1.id, store)).toBeNull();
    expect(getReport(r2.id, store)?.crop).toBe('Cotton');

    expect(deleteAllReports(store)).toBe(true);
    expect(listReports(store)).toEqual([]);
  });

  it('does not crash when localStorage throws or contains corrupt JSON', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    expect(listReports(broken)).toEqual([]);
    expect(saveReport({ crop: 'Paddy' }, broken)).toBeNull();
    expect(deleteReport('x', broken)).toBe(false);
    expect(deleteAllReports(broken)).toBe(false);

    const corrupt = createMemoryStorage();
    corrupt.setItem(STORAGE_KEY, '{not valid json');
    expect(listReports(corrupt)).toEqual([]);
  });
});
