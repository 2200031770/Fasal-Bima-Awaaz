import { describe, it, expect } from 'vitest';
import { eventTime, getCountdown, formatLeft } from '../src/lib/countdown.js';

describe('countdown', () => {
  it('defaults to 6 AM and clamps to now if 6 AM would be in the future', () => {
    const earlyMorningNow = new Date(2026, 10, 28, 4, 30, 0); // 4:30 AM today
    const evt = eventTime({ dayOffset: 0, hour: null }, earlyMorningNow);
    expect(evt.getTime()).toBe(earlyMorningNow.getTime());

    const afternoonNow = new Date(2026, 10, 28, 15, 0, 0);
    const yesterdayEvt = eventTime({ dayOffset: 1, hour: null }, afternoonNow);
    expect(yesterdayEvt.getHours()).toBe(6);
    expect(yesterdayEvt.getDate()).toBe(27);
  });

  it('handles 71 h 59 min, exactly 72 h, 12 h urgent boundary, and past 72 h', () => {
    const now = new Date(2026, 10, 28, 12, 0, 0);

    // Exactly 72 h left
    const justNowInfo = getCountdown(now, now);
    expect(formatLeft(justNowInfo)).toBe('72 h 0 min');
    expect(justNowInfo.status).toBe('ok');

    // 71 h 59 min left (1 min ago)
    const oneMinAgo = new Date(now.getTime() - 60 * 1000);
    const oneMinInfo = getCountdown(oneMinAgo, now);
    expect(formatLeft(oneMinInfo)).toBe('71 h 59 min');
    expect(oneMinInfo.status).toBe('ok');

    // Exactly 12 h left -> urgent
    const sixtyHoursAgo = new Date(now.getTime() - 60 * 3600 * 1000);
    const urgentInfo = getCountdown(sixtyHoursAgo, now);
    expect(formatLeft(urgentInfo)).toBe('12 h 0 min');
    expect(urgentInfo.status).toBe('urgent');

    // Exactly 72 h elapsed -> expired, 0 h 0 min
    const seventyTwoHoursAgo = new Date(now.getTime() - 72 * 3600 * 1000);
    const exactEndInfo = getCountdown(seventyTwoHoursAgo, now);
    expect(formatLeft(exactEndInfo)).toBe('0 h 0 min');
    expect(exactEndInfo.status).toBe('expired');

    // Past 72 h -> never negative
    const eightyHoursAgo = new Date(now.getTime() - 80 * 3600 * 1000);
    const expiredInfo = getCountdown(eightyHoursAgo, now);
    expect(formatLeft(expiredInfo)).toBe('0 h 0 min');
    expect(expiredInfo.remainingMs).toBe(0);
    expect(expiredInfo.status).toBe('expired');
  });
});
