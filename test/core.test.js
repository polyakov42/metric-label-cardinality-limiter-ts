import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CardinalityLimiter } from '../src/core.js';

test('accepts groups up to the limit', () => {
  const limiter = new CardinalityLimiter(2);
  assert.equal(limiter.admit({ path: '/a' }), true);
  assert.equal(limiter.admit({ path: '/b' }), true);
  assert.equal(limiter.size, 2);
});

test('rejects new groups once the limit is reached', () => {
  const limiter = new CardinalityLimiter(1);
  assert.equal(limiter.admit({ path: '/a' }), true);
  assert.equal(limiter.admit({ path: '/b' }), false);
  assert.equal(limiter.size, 1);
});

test('repeated groups are always admitted even after the cap', () => {
  const limiter = new CardinalityLimiter(1);
  assert.equal(limiter.admit({ path: '/a' }), true);
  assert.equal(limiter.admit({ path: '/a' }), true);
  assert.equal(limiter.admit({ path: '/b' }), false);
  assert.equal(limiter.size, 1);
});

test('key order does not affect group identity', () => {
  const limiter = new CardinalityLimiter(1);
  assert.equal(limiter.admit({ a: '1', b: '2' }), true);
  assert.equal(limiter.admit({ b: '2', a: '1' }), true);
  assert.equal(limiter.size, 1);
});

test('different values are different groups', () => {
  const limiter = new CardinalityLimiter(2);
  assert.equal(limiter.admit({ path: '/a' }), true);
  assert.equal(limiter.admit({ path: '/b' }), true);
  assert.equal(limiter.admit({ path: '/c' }), false);
});

test('non-string values are coerced consistently', () => {
  const limiter = new CardinalityLimiter(1);
  assert.equal(limiter.admit({ status: 200 }), true);
  assert.equal(limiter.admit({ status: '200' }), true);
  assert.equal(limiter.size, 1);
});

test('a limit of zero rejects every group', () => {
  const limiter = new CardinalityLimiter(0);
  assert.equal(limiter.admit({ path: '/a' }), false);
  assert.equal(limiter.size, 0);
});

test('reset clears tracked groups but keeps the limit', () => {
  const limiter = new CardinalityLimiter(1);
  assert.equal(limiter.admit({ path: '/a' }), true);
  assert.equal(limiter.admit({ path: '/b' }), false);
  limiter.reset();
  assert.equal(limiter.size, 0);
  assert.equal(limiter.limit, 1);
  assert.equal(limiter.admit({ path: '/b' }), true);
});

test('rejects non-object labels', () => {
  const limiter = new CardinalityLimiter(1);
  assert.throws(() => limiter.admit(null), TypeError);
  assert.throws(() => limiter.admit([]), TypeError);
  assert.throws(() => limiter.admit('path'), TypeError);
});

test('rejects invalid limits', () => {
  assert.throws(() => new CardinalityLimiter(-1), TypeError);
  assert.throws(() => new CardinalityLimiter(1.5), TypeError);
  assert.throws(() => new CardinalityLimiter('1'), TypeError);
});

test('empty label object is a valid group', () => {
  const limiter = new CardinalityLimiter(1);
  assert.equal(limiter.admit({}), true);
  assert.equal(limiter.admit({}), true);
  assert.equal(limiter.size, 1);
});

test('groups differing only by key case are distinct', () => {
  const limiter = new CardinalityLimiter(2);
  assert.equal(limiter.admit({ Path: '/a' }), true);
  assert.equal(limiter.admit({ path: '/a' }), true);
  assert.equal(limiter.admit({ PATH: '/a' }), false);
});
