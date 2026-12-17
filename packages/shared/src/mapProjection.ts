export type MapCenter = {
  lat: number;
  lon: number;
};

export type VisibleTile = {
  key: string;
  url: string;
  left: number;
  top: number;
};

export type BaseMapLayerId = 'standard' | 'topographic' | 'satellite' | 'nautical';

export type BaseMapLayer = {
  id: BaseMapLayerId;
  label: string;
  attribution: string;
  urlForTile: (zoom: number, x: number, y: number) => string;
};

export const TILE_SIZE = 256;

export const baseMapLayers: BaseMapLayer[] = [
  {
    id: 'standard',
    label: 'Map',
    attribution: 'OpenStreetMap',
    urlForTile: (zoom, x, y) => `https://tile.openstreetmap.org/${zoom}/${x}/${y}.png`,
  },
  {
    id: 'topographic',
    label: 'Topo',
    attribution: 'OpenTopoMap',
    urlForTile: (zoom, x, y) => `https://a.tile.opentopomap.org/${zoom}/${x}/${y}.png`,
  },
  {
    id: 'satellite',
    label: 'Satellite',
    attribution: 'Esri World Imagery',
    urlForTile: (zoom, x, y) =>
      `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${zoom}/${y}/${x}`,
  },
  {
    id: 'nautical',
    label: 'Nautical',
    attribution: 'OpenSeaMap overlay',
    urlForTile: (zoom, x, y) => `https://tiles.openseamap.org/seamark/${zoom}/${x}/${y}.png`,
  },
];

export function getBaseMapLayer(id: BaseMapLayerId): BaseMapLayer {
  return baseMapLayers.find((layer) => layer.id === id) ?? baseMapLayers[0];
}

export function lonToWorldX(lon: number, zoom: number): number {
  return ((lon + 180) / 360) * TILE_SIZE * 2 ** zoom;
}

export function latToWorldY(lat: number, zoom: number): number {
  const latRad = (lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * TILE_SIZE * 2 ** zoom;
}

export function worldXToLon(x: number, zoom: number): number {
  return (x / (TILE_SIZE * 2 ** zoom)) * 360 - 180;
}

export function worldYToLat(y: number, zoom: number): number {
  const n = Math.PI - (2 * Math.PI * y) / (TILE_SIZE * 2 ** zoom);
  return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
}

export function latLonToPixel(
  lat: number,
  lon: number,
  center: MapCenter,
  zoom: number,
  width = 390,
  height = 540,
): [number, number] {
  const centerX = lonToWorldX(center.lon, zoom);
  const centerY = latToWorldY(center.lat, zoom);

  return [
    lonToWorldX(lon, zoom) - centerX + width / 2,
    latToWorldY(lat, zoom) - centerY + height / 2,
  ];
}

export function panMapCenter(center: MapCenter, zoom: number, deltaX: number, deltaY: number): MapCenter {
  const nextX = lonToWorldX(center.lon, zoom) - deltaX;
  const nextY = latToWorldY(center.lat, zoom) - deltaY;
  return {
    lat: worldYToLat(nextY, zoom),
    lon: worldXToLon(nextX, zoom),
  };
}

export function getVisibleTiles(center: MapCenter, zoom: number, width = 390, height = 540, layerId: BaseMapLayerId = 'standard'): VisibleTile[] {
  const centerX = lonToWorldX(center.lon, zoom);
  const centerY = latToWorldY(center.lat, zoom);
  const startX = Math.floor((centerX - width / 2) / TILE_SIZE);
  const endX = Math.floor((centerX + width / 2) / TILE_SIZE);
  const startY = Math.floor((centerY - height / 2) / TILE_SIZE);
  const endY = Math.floor((centerY + height / 2) / TILE_SIZE);
  const maxTile = 2 ** zoom;
  const layer = getBaseMapLayer(layerId);
  const tiles: VisibleTile[] = [];

  for (let x = startX; x <= endX; x += 1) {
    for (let y = startY; y <= endY; y += 1) {
      if (y < 0 || y >= maxTile) continue;
      const wrappedX = ((x % maxTile) + maxTile) % maxTile;
      tiles.push({
        key: `${layer.id}-${zoom}-${x}-${y}`,
        url: layer.urlForTile(zoom, wrappedX, y),
        left: x * TILE_SIZE - (centerX - width / 2),
        top: y * TILE_SIZE - (centerY - height / 2),
      });
    }
  }

  return tiles;
}
