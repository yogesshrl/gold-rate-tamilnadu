import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, EMPTY_STREAK, parseStreak, recordVisit, streakBand, weeklyProgress } from './streak.ts';

test('first visit starts a streak of 1', () => {
  assert.deepEqual(recordVisit(EMPTY_STREAK, '2026-11-17'), {
    streak: { count: 1, lastDate: '2026-11-17' },
    isNewDay: true,
  });
});

test('visiting the next day grows the streak', () => {
  const result = recordVisit({ count: 4, lastDate: '2026-11-16' }, '2026-11-17');
  assert.deepEqual(result.streak, { count: 5, lastDate: '2026-11-17' });
});

test('a second visit on the same day changes nothing', () => {
  const streak = { count: 5, lastDate: '2026-11-17' };
  assert.deepEqual(recordVisit(streak, '2026-11-17'), { streak, isNewDay: false });
});

test('missing a day resets to 1', () => {
  assert.equal(recordVisit({ count: 9, lastDate: '2026-11-14' }, '2026-11-17').streak.count, 1);
});

test('works across month and year ends', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(recordVisit({ count: 2, lastDate: '2026-02-28' }, '2026-03-01').streak.count, 3);
});

test('parseStreak rejects bad saved data', () => {
  assert.deepEqual(parseStreak(null), EMPTY_STREAK);
  assert.deepEqual(parseStreak('not json'), EMPTY_STREAK);
  assert.deepEqual(parseStreak('{"count":-1,"lastDate":null}'), EMPTY_STREAK);
  assert.deepEqual(parseStreak('{"count":3,"lastDate":"2026-11-17"}'), { count: 3, lastDate: '2026-11-17' });
});

test('weekly ring fills one seventh per day and restarts after a full week', () => {
  assert.equal(weeklyProgress(0), 0);
  assert.equal(weeklyProgress(1), 1 / 7);
  assert.equal(weeklyProgress(7), 1);
  assert.equal(weeklyProgress(8), 1 / 7);
  assert.equal(weeklyProgress(14), 1);
});

test('streakBand groups streak lengths', () => {
  assert.deepEqual([1, 2, 3, 4, 6, 7, 13, 14, 40].map(streakBand), ['1', '2-3', '2-3', '4-6', '4-6', '7-13', '7-13', '14+', '14+']);
});
