import { describe, expect, it } from 'vitest';
import { getVisibleTiles, latLonToPixel, latToWorldY, lonToWorldX, worldXToLon, worldYToLat } from './mapProjection';

describe('mapProjection', () => {
  it('round-trips longitude through world x', () => {
    const zoom = 9;
    const lon = -122.45;
    expect(worldXToLon(lonToWorldX(lon, zoom), zoom)).toBeCloseTo(lon, 6);
  });

  it('round-trips latitude through world y', () => {
    const zoom = 9;
    const lat = 47.62;
    expect(worldYToLat(latToWorldY(lat, zoom), zoom)).toBeCloseTo(lat, 6);
  });

  it('projects the map center to the viewport center', () => {
    const center = { lat: 47.62, lon: -122.45 };
    const [x, y] = latLonToPixel(center.lat, center.lon, center, 9, 390, 540);
    expect(x).toBeCloseTo(195, 6);
    expect(y).toBeCloseTo(270, 6);
  });

  it('returns visible OpenStreetMap tile URLs for a viewport', () => {
    const tiles = getVisibleTiles({ lat: 47.62, lon: -122.45 }, 9, 390, 540);
    expect(tiles.length).toBeGreaterThan(0);
    expect(tiles[0].url).toMatch(/^https:\/\/tile\.openstreetmap\.org\/9\//);
  });
});
