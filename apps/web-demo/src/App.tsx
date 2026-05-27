import { useEffect, useRef, useState } from 'react';
import { Anchor, Bell, Compass, Fish, LocateFixed, MapPin, Waves } from 'lucide-react';
import { getVisibleTiles, latLonToPixel, latToWorldY, lonToWorldX, worldXToLon, worldYToLat } from './mapProjection';
import type { MapCenter } from './mapProjection';

type LayerId = 'salmon' | 'bottomfish' | 'crab' | 'alerts';
type Tone = 'emerald' | 'rose' | 'amber' | 'sky' | 'slate';

type LayerStatus = {
  tone: Tone;
  status: string;
  open: number | string;
  closed: number | string;
  alert: number | string;
  summary: string;
};

type MarineRegion = {
  id: string;
  label: string;
  name: string;
  subtitle: string;
  center: [number, number];
  polygon: Array<[number, number]>;
  statusByLayer: Record<LayerId, LayerStatus>;
};

const toneClasses: Record<Tone, string> = {
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rose: 'bg-rose-50 text-rose-700 border-rose-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  sky: 'bg-sky-50 text-sky-700 border-sky-200',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
};

const colorByTone: Record<Exclude<Tone, 'slate'>, string> = {
  emerald: '#059669',
  rose: '#e11d48',
  amber: '#d97706',
  sky: '#0284c7',
};

const marineRegions: MarineRegion[] = [
  {
    id: 'ma9',
    label: 'MA9',
    name: 'Marine Area 9',
    subtitle: 'Admiralty Inlet',
    center: [47.91, -122.55],
    polygon: [
      [48.18, -122.82],
      [48.14, -122.36],
      [47.96, -122.18],
      [47.78, -122.28],
      [47.74, -122.58],
      [47.88, -122.82],
    ],
    statusByLayer: {
      salmon: { tone: 'emerald', status: 'Open', open: 3, closed: 0, alert: 0, summary: 'Coho and hatchery Chinook open today.' },
      bottomfish: { tone: 'emerald', status: 'Open', open: 4, closed: 0, alert: 0, summary: 'Most bottomfish rules open with depth restrictions.' },
      crab: { tone: 'amber', status: 'Limited', open: 1, closed: 1, alert: 1, summary: 'Crab open on selected days only.' },
      alerts: { tone: 'emerald', status: 'No alerts', open: 0, closed: 0, alert: 0, summary: 'No emergency rule changes detected.' },
    },
  },
  {
    id: 'ma10',
    label: 'MA10',
    name: 'Marine Area 10',
    subtitle: 'Seattle / Bremerton',
    center: [47.62, -122.43],
    polygon: [
      [47.79, -122.58],
      [47.78, -122.22],
      [47.66, -122.19],
      [47.48, -122.28],
      [47.45, -122.55],
      [47.58, -122.70],
    ],
    statusByLayer: {
      salmon: { tone: 'sky', status: 'Mixed', open: 2, closed: 1, alert: 1, summary: 'Coho retainable. Chinook retention closed by emergency rule.' },
      bottomfish: { tone: 'emerald', status: 'Open', open: 3, closed: 0, alert: 1, summary: 'Lingcod open; descending device required onboard.' },
      crab: { tone: 'rose', status: 'Closed', open: 0, closed: 2, alert: 1, summary: 'Crab retention closed today in this area.' },
      alerts: { tone: 'amber', status: '1 alert', open: 0, closed: 1, alert: 1, summary: 'Emergency salmon rule changes active today.' },
    },
  },
  {
    id: 'ma11',
    label: 'MA11',
    name: 'Marine Area 11',
    subtitle: 'Tacoma / Vashon',
    center: [47.36, -122.47],
    polygon: [
      [47.49, -122.62],
      [47.50, -122.30],
      [47.34, -122.24],
      [47.20, -122.33],
      [47.18, -122.58],
      [47.34, -122.70],
    ],
    statusByLayer: {
      salmon: { tone: 'amber', status: 'Limited', open: 1, closed: 2, alert: 1, summary: 'Selective salmon retention only; check hatchery marking.' },
      bottomfish: { tone: 'emerald', status: 'Open', open: 3, closed: 0, alert: 0, summary: 'Bottomfish open with normal gear restrictions.' },
      crab: { tone: 'emerald', status: 'Open', open: 2, closed: 0, alert: 0, summary: 'Crab open today with daily limits.' },
      alerts: { tone: 'amber', status: '1 alert', open: 0, closed: 0, alert: 1, summary: 'One seasonal notice applies near Tacoma/Vashon.' },
    },
  },
];

const layerConfig: Record<LayerId, { label: string; icon: typeof Fish }> = {
  salmon: { label: 'Salmon', icon: Fish },
  bottomfish: { label: 'Bottomfish', icon: Anchor },
  crab: { label: 'Crab', icon: Waves },
  alerts: { label: 'Alerts', icon: Bell },
};

function StatusBadge({ tone = 'slate', children }: { tone?: Tone; children: React.ReactNode }) {
  return <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${toneClasses[tone]}`}>{children}</span>;
}

export default function App() {
  const [selectedAreaId, setSelectedAreaId] = useState<string | null>(null);
  const [selectedLayer, setSelectedLayer] = useState<LayerId | null>(null);
  const [showGps, setShowGps] = useState(true);
  const [zoom, setZoom] = useState(9);
  const [center, setCenter] = useState<MapCenter>({ lat: 47.62, lon: -122.45 });
  const [mapSize, setMapSize] = useState({ width: 390, height: 540 });
  const mapRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef({ isDragging: false, startX: 0, startY: 0, startCenter: null as MapCenter | null, moved: false });

  useEffect(() => {
    if (!mapRef.current) return;

    const updateSize = () => {
      const rect = mapRef.current?.getBoundingClientRect();
      setMapSize({ width: rect?.width || 390, height: rect?.height || 540 });
    };

    updateSize();
    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(mapRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  const selectedArea = marineRegions.find((region) => region.id === selectedAreaId) || null;
  const selectedStatus: LayerStatus | null = selectedArea
    ? selectedLayer
      ? selectedArea.statusByLayer[selectedLayer]
      : { tone: 'slate', status: 'Area selected', open: '—', closed: '—', alert: '—', summary: 'Select a fishery overlay to see today’s open/closed status for this area.' }
    : null;

  const tiles = getVisibleTiles(center, zoom, mapSize.width, mapSize.height);

  const clearSelection = () => setSelectedAreaId(null);

  const focusArea = (region: MarineRegion) => {
    setSelectedAreaId(region.id);
    setCenter({ lat: region.center[0], lon: region.center[1] });
  };

  const zoomBy = (delta: number) => {
    setZoom((value) => Math.max(8, Math.min(13, value + delta)));
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest?.('[data-map-control="true"]')) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    dragRef.current = {
      isDragging: true,
      startX: event.clientX,
      startY: event.clientY,
      startCenter: center,
      moved: false,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.isDragging || !drag.startCenter) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (Math.abs(dx) + Math.abs(dy) > 6) {
      drag.moved = true;
    }

    const startCenterX = lonToWorldX(drag.startCenter.lon, zoom);
    const startCenterY = latToWorldY(drag.startCenter.lat, zoom);
    const nextCenterX = startCenterX - dx;
    const nextCenterY = startCenterY - dy;

    setCenter({
      lat: worldYToLat(nextCenterY, zoom),
      lon: worldXToLon(nextCenterX, zoom),
    });
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest?.('[data-map-control="true"]')) return;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    const wasDragging = dragRef.current.moved;
    dragRef.current.isDragging = false;
    if (!wasDragging && event.target === event.currentTarget) {
      clearSelection();
    }
  };

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    zoomBy(event.deltaY < 0 ? 1 : -1);
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-100 via-sky-50 to-cyan-50 p-4 text-slate-900">
      <section className="mx-auto max-w-5xl">
        <div className="mb-6 text-center">
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white/80 px-4 py-2 text-sm font-medium text-sky-700 shadow-sm">
            <Waves size={16} /> PNW Angler web demo
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Interactive marine-area map POC</h1>
          <p className="mx-auto mt-2 max-w-2xl text-slate-600">
            Drag, zoom, select marine areas, and toggle fishery overlays. Boundary data is approximate mock data until official WDFW/NOAA GeoJSON is imported.
          </p>
        </div>

        <div className="mx-auto w-full max-w-[430px] rounded-[2.2rem] border border-slate-200 bg-slate-950 p-2 shadow-2xl">
          <div className="relative min-h-[780px] overflow-hidden rounded-[1.8rem] bg-slate-50">
            <div className="bg-gradient-to-br from-cyan-700 via-sky-700 to-blue-800 px-5 pb-6 pt-5 text-white">
              <div className="flex items-center justify-between gap-3">
                <div className="flex-1">
                  <p className="text-xs uppercase tracking-[0.2em] text-cyan-100">PNW Angler</p>
                  <h2 className="text-2xl font-bold leading-tight">Explore Areas</h2>
                  <p className="mt-1 text-sm text-cyan-100">Interactive marine-area boundaries</p>
                </div>
                <button onClick={() => setShowGps(!showGps)} className="rounded-full bg-white/15 p-2" aria-label="Toggle GPS marker">
                  <LocateFixed size={18} />
                </button>
              </div>
            </div>

            <div className="-mt-4 rounded-t-[2rem] bg-slate-50 px-5 pb-8 pt-5">
              <div className="mb-3 flex gap-2 overflow-x-auto pb-1 text-sm font-semibold">
                {Object.entries(layerConfig).map(([id, config]) => {
                  const layerId = id as LayerId;
                  const Icon = config.icon;
                  return (
                    <button
                      key={id}
                      onClick={() => setSelectedLayer(selectedLayer === layerId ? null : layerId)}
                      className={`flex items-center gap-1 rounded-full px-4 py-2 ${selectedLayer === layerId ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}
                    >
                      <Icon size={14} /> {config.label}
                    </button>
                  );
                })}
              </div>

              <div className="rounded-[2rem] border border-slate-200 bg-white p-3 shadow-sm">
                <div
                  ref={mapRef}
                  className="relative h-[540px] cursor-grab touch-none overflow-hidden rounded-[1.7rem] bg-slate-200 active:cursor-grabbing"
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  onWheel={handleWheel}
                  aria-label="Interactive marine area map"
                >
                  {tiles.map((tile) => (
                    <img
                      key={tile.key}
                      src={tile.url}
                      alt=""
                      className="absolute h-[256px] w-[256px] select-none"
                      style={{ left: tile.left, top: tile.top }}
                      draggable={false}
                    />
                  ))}

                  <svg viewBox={`0 0 ${mapSize.width} ${mapSize.height}`} className="absolute inset-0 h-full w-full">
                    {marineRegions.map((region) => {
                      const status = selectedLayer ? region.statusByLayer[selectedLayer] : { tone: 'sky' as const };
                      const isSelected = region.id === selectedAreaId;
                      const color = selectedLayer ? colorByTone[status.tone] : '#64748b';
                      const points = region.polygon
                        .map(([lat, lon]) => latLonToPixel(lat, lon, center, zoom, mapSize.width, mapSize.height).join(','))
                        .join(' ');

                      return (
                        <polygon
                          key={region.id}
                          points={points}
                          fill={color}
                          fillOpacity={isSelected ? 0.34 : selectedLayer ? 0.10 : 0.025}
                          stroke={isSelected ? '#0f172a' : color}
                          strokeWidth={isSelected ? 4 : 1.5}
                          className="cursor-pointer transition-all"
                          onPointerDown={(event) => event.stopPropagation()}
                          onPointerUp={(event) => {
                            event.stopPropagation();
                            focusArea(region);
                          }}
                        />
                      );
                    })}

                    {marineRegions.map((region) => {
                      const [x, y] = latLonToPixel(region.center[0], region.center[1], center, zoom, mapSize.width, mapSize.height);
                      return (
                        <g
                          key={`${region.id}-marker`}
                          onPointerDown={(event) => event.stopPropagation()}
                          onPointerUp={(event) => {
                            event.stopPropagation();
                            focusArea(region);
                          }}
                          className="cursor-pointer"
                        >
                          <circle cx={x} cy={y} r={region.id === selectedAreaId ? 10 : 8} fill="#0f172a" stroke="white" strokeWidth="3" />
                          <text x={x + 13} y={y + 4} fill="#0f172a" fontSize="13" fontWeight="800" stroke="white" strokeWidth="3" paintOrder="stroke">
                            {region.label}
                          </text>
                        </g>
                      );
                    })}

                    {showGps && (() => {
                      const [x, y] = latLonToPixel(47.62, -122.40, center, zoom, mapSize.width, mapSize.height);
                      return (
                        <g>
                          <circle cx={x} cy={y} r="18" fill="rgba(14,165,233,0.22)" />
                          <circle cx={x} cy={y} r="8" fill="#0284c7" stroke="white" strokeWidth="3" />
                        </g>
                      );
                    })()}
                  </svg>

                  <div
                    data-map-control="true"
                    className="absolute right-4 top-4 z-20 space-y-2"
                    onPointerDown={(event) => event.stopPropagation()}
                    onPointerUp={(event) => event.stopPropagation()}
                    onClick={(event) => event.stopPropagation()}
                  >
                    <button onClick={() => zoomBy(1)} className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/95 font-bold text-slate-700 shadow-lg" aria-label="Zoom in">+</button>
                    <button onClick={() => zoomBy(-1)} className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/95 font-bold text-slate-700 shadow-lg" aria-label="Zoom out">−</button>
                  </div>

                  {selectedArea && selectedStatus && (
                    <div className="absolute bottom-4 left-4 right-4 z-20 rounded-[1.7rem] bg-white/95 p-4 shadow-2xl backdrop-blur" onClick={(event) => event.stopPropagation()}>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                            <Compass size={13} /> SELECTED REGION
                          </div>
                          <h3 className="mt-1 text-xl font-bold">{selectedArea.name}</h3>
                          <p className="text-sm text-slate-500">{selectedArea.subtitle}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge tone={selectedStatus.tone}>{selectedStatus.status}</StatusBadge>
                          <button onClick={clearSelection} className="rounded-full bg-slate-100 px-2 py-1 text-xs font-bold text-slate-500" aria-label="Close selected area details">×</button>
                        </div>
                      </div>

                      <p className="mt-3 rounded-2xl bg-slate-50 p-3 text-sm text-slate-600">{selectedStatus.summary}</p>

                      {selectedLayer && (
                        <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                          <div className="rounded-2xl bg-emerald-50 p-3"><div className="text-lg font-bold text-emerald-700">{selectedStatus.open}</div><div className="text-slate-500">Open</div></div>
                          <div className="rounded-2xl bg-rose-50 p-3"><div className="text-lg font-bold text-rose-700">{selectedStatus.closed}</div><div className="text-slate-500">Closed</div></div>
                          <div className="rounded-2xl bg-amber-50 p-3"><div className="text-lg font-bold text-amber-700">{selectedStatus.alert}</div><div className="text-slate-500">Alert</div></div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 rounded-3xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                Demo note: drag the map with mouse/finger, use +/- or mouse wheel to zoom, tap a marine area to select it, and tap empty map space to dismiss details. MA9/MA10/MA11 borders are approximate demo polygons.
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
