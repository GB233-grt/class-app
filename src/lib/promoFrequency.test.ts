import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PromoPublicItem } from '../types';

function createStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  };
}

describe('once_per_launch promo frequency', () => {
  afterEach(() => {
    vi.resetModules();
    vi.unstubAllGlobals();
  });

  it('stays marked after the page module reloads in the same tab session', async () => {
    const sessionStorage = createStorage();
    vi.stubGlobal('window', {
      localStorage: createStorage(),
      sessionStorage,
    });

    const promo: PromoPublicItem = {
      id: 'notice-1',
      title: '公告',
      body: '公告正文',
      image_url: null,
      link_url: null,
      link_label: null,
      frequency: 'once_per_launch',
    };

    const firstLoad = await import('./promoFrequency');
    expect(firstLoad.shouldShowPromo(promo, 'user-1')).toBe(true);
    firstLoad.markPromoShown(promo, 'user-1');

    vi.resetModules();
    const refreshedPage = await import('./promoFrequency');
    expect(refreshedPage.shouldShowPromo(promo, 'user-1')).toBe(false);
  });
});
