import { describe, it, expect } from 'vitest';
import { parseNumericValue } from '../shr/intelligence/useAnomalyHint';
import {
  recordHistory,
  getHistory,
  resolveHistoryKey,
  computeStats,
} from '../shr/intelligence/historyStore';
import { analyzeAnomaly } from '../shr/intelligence/anomalyDetector';
import { formatWarning } from '../shr/intelligence/formatWarning';
import type { FieldHistory, HistoryStorage } from '../shr/intelligence/types';

function createMemStore(): HistoryStorage {
  const map = new Map<string, FieldHistory>();
  return {
    get: (k) => map.get(k) ?? null,
    set: (k, v) => { map.set(k, v); },
    clear: () => { map.clear(); },
  };
}

describe('Phase 1 — Intelligence Core Upgrade', () => {
  it('1A: parses Persian/Arabic digits, thousands separators, and decimals accurately', () => {
    expect(parseNumericValue('1,500,000')).toBe(1500000);
    expect(parseNumericValue('۱٬۵۰۰٬۰۰۰')).toBe(1500000);
    expect(parseNumericValue('۱۸,۵۰۰')).toBe(18500);
    expect(parseNumericValue('١٢٣٬٤٥٦')).toBe(123456);
    expect(parseNumericValue('۱٫۶۵')).toBe(1.65);
    expect(parseNumericValue('   ')).toBeNull();
    expect(parseNumericValue('-')).toBeNull();
  });

  it('1B: isolates history by itemId / species so different items never pollute each other', () => {
    const store = createMemStore();
    expect(resolveHistoryKey('feed.unitPrice', { itemId: 'corn' })).toBe('feed.unitPrice::item:corn');
    expect(resolveHistoryKey('feed.unitPrice', { itemId: 'vit' })).toBe('feed.unitPrice::item:vit');

    // Corn around 20,000
    for (let i = 0; i < 4; i++) {
      recordHistory('feed.unitPrice', 20000, { itemId: 'corn' }, { store, today: `2026-01-0${i + 1}` });
    }
    // Vitamin around 300,000
    for (let i = 0; i < 4; i++) {
      recordHistory('feed.unitPrice', 300000, { itemId: 'vit' }, { store, today: `2026-01-0${i + 1}` });
    }

    const cornHist = getHistory('feed.unitPrice', { store, today: '2026-01-10', ctx: { itemId: 'corn' } });
    const vitHist = getHistory('feed.unitPrice', { store, today: '2026-01-10', ctx: { itemId: 'vit' } });

    expect(cornHist?.stats?.mean).toBe(20000);
    expect(vitHist?.stats?.mean).toBe(300000);
  });

  it('1B: enforces 7-day time-span guard identically in getHistory', () => {
    const store = createMemStore();
    // 3 old + 3 jumped, all within 4 days (< 7 days)
    const vals = [10000, 10000, 10000, 16000, 16000, 16000];
    vals.forEach((v, i) => {
      recordHistory('feed.unitPrice', v, { itemId: 'soy' }, { store, today: `2026-02-0${i + 1}` });
    });

    const h = getHistory('feed.unitPrice', { store, today: '2026-02-06', ctx: { itemId: 'soy' } });
    expect(h?.stats?.structuralBreak).toBe(false);
  });

  it('1C: detects bidirectional structural break (+50% inflation & -40% seasonal drop) over >= 7 days', () => {
    const upStats = computeStats([10000, 10000, 10000, 15000, 15000, 15000]);
    expect(upStats?.structuralBreak).toBe(true);
    expect(upStats?.recentMean).toBe(15000);
    expect(upStats?.ewma).toBeGreaterThan(12000);

    const downStats = computeStats([10000, 10000, 10000, 6000, 6000, 6000]);
    expect(downStats?.structuralBreak).toBe(true);
    expect(downStats?.recentMean).toBe(6000);
  });

  it('1C: adapts to new inflation regime without false alarms on subsequent normal entries', () => {
    const store = createMemStore();
    const dates = ['2026-01-01', '2026-01-05', '2026-01-10', '2026-01-15', '2026-01-20', '2026-01-25'];
    const prices = [10000, 10000, 10000, 15000, 15000, 15000];
    prices.forEach((v, i) => {
      recordHistory('feed.unitPrice', v, { itemId: 'wheat' }, { store, today: dates[i] });
    });

    // Next entry at the new regime (15,200) should NOT trigger a warning
    const w = analyzeAnomaly('feed.unitPrice', 15200, { itemId: 'wheat' }, { store, today: '2026-01-28' });
    expect(w).toBeNull();
  });

  it('1C + 1D: catches 10x / 0.1x typos and formats them with centralized Persian templates', () => {
    const store = createMemStore();
    const dates = ['2026-01-01', '2026-01-05', '2026-01-10', '2026-01-15'];
    dates.forEach((d) => {
      recordHistory('feed.unitPrice', 20000, { itemId: 'barley' }, { store, today: d });
    });

    const wHigh = analyzeAnomaly('feed.unitPrice', 200000, { itemId: 'barley' }, { store, today: '2026-01-20' });
    expect(wHigh).not.toBeNull();
    expect(wHigh?.signals.some(s => s.type === 'typo_high')).toBe(true);
    expect(formatWarning(wHigh!)).toContain('صفر اضافه نیست؟');

    const wLow = analyzeAnomaly('feed.unitPrice', 2000, { itemId: 'barley' }, { store, today: '2026-01-20' });
    expect(wLow).not.toBeNull();
    expect(wLow?.signals.some(s => s.type === 'typo_low')).toBe(true);
    expect(formatWarning(wLow!)).toContain('صفر کم نیست؟');
  });
});
