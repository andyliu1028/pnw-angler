import { describe, expect, it } from 'vitest';
import {
  baseMapLayers,
  getBaseMapLayer,
  getVisibleTiles,
  latLonToPixel,
  latToWorldY,
  lonToWorldX,
  panMapCenter,
  worldXToLon,
  worldYToLat,
} from './mapProjection';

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

  it('supports selectable base map layers', () => {
    expect(baseMapLayers.map((layer) => layer.id)).toEqual(['standard', 'topographic', 'satellite', 'nautical']);
    expect(getBaseMapLayer('satellite').label).toBe('Satellite');
    expect(getVisibleTiles({ lat: 47.62, lon: -122.45 }, 9, 390, 540, 'satellite')[0].url).toContain('World_Imagery');
    expect(getVisibleTiles({ lat: 47.62, lon: -122.45 }, 9, 390, 540, 'nautical')[0].url).toContain('openseamap');
  });

  it('moves the map center when a user drags the map', () => {
    const center = { lat: 47.62, lon: -122.45 };
    const draggedRight = panMapCenter(center, 9, 80, 0);
    const draggedDown = panMapCenter(center, 9, 0, 80);

    expect(draggedRight.lon).toBeLessThan(center.lon);
    expect(draggedDown.lat).toBeGreaterThan(center.lat);
  });
});
