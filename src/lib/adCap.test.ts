import assert from 'node:assert/strict';
import { test } from 'node:test';
import { localDate, mayShowFullScreenAd, MIN_SESSION_MS } from './adCap.ts';

const base = { lastShownDate: null, today: '2026-11-16', sessionStartedAt: 0, now: MIN_SESSION_MS };

test('allows an ad after the first minute when none was shown today', () => {
  assert.equal(mayShowFullScreenAd(base), true);
  assert.equal(mayShowFullScreenAd({ ...base, lastShownDate: '2026-11-15' }), true);
});

test('blocks a second ad on the same day', () => {
  assert.equal(mayShowFullScreenAd({ ...base, lastShownDate: '2026-11-16' }), false);
});

test('blocks an ad in the first minute of a session', () => {
  assert.equal(mayShowFullScreenAd({ ...base, now: MIN_SESSION_MS - 1 }), false);
});

test('localDate formats with leading zeros', () => {
  assert.equal(localDate(new Date(2026, 0, 5)), '2026-01-05');
});
