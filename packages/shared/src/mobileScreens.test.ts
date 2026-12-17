import { describe, expect, it } from 'vitest';
import { getMobileScreen, mobileScreens } from './mobileScreens';

describe('mobile screen definitions', () => {
  it('covers the first mobile milestone screens', () => {
    expect(mobileScreens.map((screen) => screen.id)).toEqual([
      'map',
      'detail',
      'search',
      'regulations',
      'alerts',
      'catchLog',
      'license',
      'settings',
    ]);
  });

  it('falls back to Map when an unknown screen id is requested through a cast', () => {
    expect(getMobileScreen('unknown' as never).id).toBe('map');
  });
});
