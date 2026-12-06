import { describe, expect, it } from 'vitest';

describe('Phase 1 smoke test', () => {
  it('runs vitest with jsdom and fake-indexeddb', () => {
    expect(typeof indexedDB).toBe('object');
  });
});
