import { useMemo, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Image, Linking, PanResponder, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import marineArea9Graphic from './assets/marine-area-9.png';
import marineArea10Graphic from './assets/marine-area-10.png';
import marineArea11Graphic from './assets/marine-area-11.png';
import Svg, { Circle, Polygon, Text as SvgText } from 'react-native-svg';
import {
  getDefaultRegion,
  getBaseMapLayer,
  getVisibleTiles,
  latLonToPixel,
  marineRegions,
  mobileScreens,
  panMapCenter,
} from '@pnw-angler/shared';
import type { BaseMapLayerId, LayerId, MapCenter, MarineRegion, MobileScreenId, Tone } from '@pnw-angler/shared';
import {
  defaultBaseMapLayer,
  defaultLayer,
  defaultScreen,
  getAlerts,
  getBaseMapLayerOptions,
  getRegulationSections,
  getResolvedSelection,
  getSelectedRegion,
  searchMarineAreas,
  speciesIdFromLayer,
  speciesOptions,
} from './src/mobileViewModel';
import type { MapSelectionRules, ResolvedSpeciesRule, SpeciesId } from '@pnw-angler/regulations';

const initialMapCenter = { lat: 47.62, lon: -122.45 };
const minZoom = 8;
const maxZoom = 13;

const marineAreaGraphicSources: Record<MarineRegion['id'], ImageSourcePropType> = {
  ma9: marineArea9Graphic,
  ma10: marineArea10Graphic,
  ma11: marineArea11Graphic,
};

const toneColors: Record<Tone, string> = {
  emerald: '#059669',
  rose: '#e11d48',
  amber: '#d97706',
  sky: '#0284c7',
  slate: '#64748b',
};

export default function App() {
  const viewport = useWindowDimensions();
  const [activeScreen, setActiveScreen] = useState<MobileScreenId>(defaultScreen);
  const [selectedRegionId, setSelectedRegionId] = useState<MarineRegion['id']>(getDefaultRegion().id);
  const selectedLayer = defaultLayer;
  const [baseMapLayer, setBaseMapLayer] = useState<BaseMapLayerId>(defaultBaseMapLayer);
  const [zoom, setZoom] = useState(9);
  const [mapCenter, setMapCenter] = useState<MapCenter>(initialMapCenter);
  const [publicationQuery, setPublicationQuery] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const mapViewport = useMemo(
    () => ({
      width: Math.max(320, Math.round(viewport.width)),
      height: Math.max(560, Math.round(viewport.height)),
    }),
    [viewport.height, viewport.width],
  );
  const selectedRegion = getSelectedRegion(selectedRegionId);
  const selectedRules = getResolvedSelection(selectedRegionId);
  const selectedStatus = selectedRules.rows.find((row) => row.species.id === speciesIdFromLayer(selectedLayer));
  const tiles = useMemo(
    () => getVisibleTiles(mapCenter, zoom, mapViewport.width, mapViewport.height, baseMapLayer),
    [baseMapLayer, mapCenter, mapViewport.height, mapViewport.width, zoom],
  );

  const openRegion = (region: MarineRegion) => {
    setSelectedRegionId(region.id);
    setActiveScreen('detail');
  };

  const renderScreen = () => {
    switch (activeScreen) {
      case 'map':
        return null;
      case 'detail':
        return <RuleDetailScreen region={selectedRegion} layer={selectedLayer} />;
      case 'search':
        return <SearchScreen query={searchQuery} onChangeQuery={setSearchQuery} onSelectRegion={openRegion} />;
      case 'regulations':
        return <RegulationsScreen query={publicationQuery} onChangeQuery={setPublicationQuery} />;
      case 'alerts':
        return <AlertsScreen />;
      case 'catchLog':
        return <CatchLogScreen region={selectedRegion} />;
      case 'license':
        return <LicenseScreen />;
      case 'settings':
        return <SettingsScreen />;
      default:
        return null;
    }
  };

  if (activeScreen === 'map') {
    return (
      <SafeAreaView style={styles.screen}>
        <StatusBar style="dark" />
        <MapScreen
          selectedLayer={selectedLayer}
          selectedRegionId={selectedRegionId}
          baseMapLayer={baseMapLayer}
          mapCenter={mapCenter}
          mapSize={mapViewport}
          tiles={tiles}
          zoom={zoom}
          activeScreen={activeScreen}
          onChangeBaseMapLayer={setBaseMapLayer}
          onChangeScreen={setActiveScreen}
          onSelectRegion={setSelectedRegionId}
          onPanMap={setMapCenter}
          onZoom={(delta) => setZoom((value) => Math.max(minZoom, Math.min(maxZoom, value + delta)))}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="light" />
      <View style={styles.shell}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>PNW Angler</Text>
          <Text style={styles.title}>{mobileScreens.find((screen) => screen.id === activeScreen)?.title}</Text>
          <Text style={styles.subtitle}>
            {selectedRegion.label} · {selectedStatus?.status ?? 'unknown'} · {selectedRules.datasetVersion}
          </Text>
        </View>

        <NavigationTabs activeScreen={activeScreen} onChangeScreen={setActiveScreen} />

        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>{renderScreen()}</ScrollView>
      </View>
    </SafeAreaView>
  );
}

function NavigationTabs({
  activeScreen,
  onChangeScreen,
  floating = false,
}: {
  activeScreen: MobileScreenId;
  onChangeScreen: (screen: MobileScreenId) => void;
  floating?: boolean;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[styles.tabs, floating && styles.mapTabs]}
      contentContainerStyle={styles.tabsContent}
    >
      {mobileScreens.map((screen) => (
        <Pressable
          key={screen.id}
          accessibilityRole="button"
          accessibilityState={{ selected: activeScreen === screen.id }}
          onPress={() => onChangeScreen(screen.id)}
          style={[styles.tab, floating && styles.mapTab, activeScreen === screen.id && styles.tabActive]}
        >
          <Text style={[styles.tabText, activeScreen === screen.id && styles.tabTextActive]}>{screen.label}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

function getTouchDistance(touches: ReadonlyArray<{ pageX: number; pageY: number }>) {
  if (touches.length < 2) return null;
  const [first, second] = touches;
  return Math.hypot(first.pageX - second.pageX, first.pageY - second.pageY);
}

function MapScreen({
  selectedLayer,
  selectedRegionId,
  baseMapLayer,
  mapCenter,
  mapSize,
  tiles,
  zoom,
  activeScreen,
  onChangeBaseMapLayer,
  onChangeScreen,
  onSelectRegion,
  onPanMap,
  onZoom,
}: {
  selectedLayer: LayerId;
  selectedRegionId: MarineRegion['id'];
  baseMapLayer: BaseMapLayerId;
  mapCenter: MapCenter;
  mapSize: { width: number; height: number };
  tiles: ReturnType<typeof getVisibleTiles>;
  zoom: number;
  activeScreen: MobileScreenId;
  onChangeBaseMapLayer: (layer: BaseMapLayerId) => void;
  onChangeScreen: (screen: MobileScreenId) => void;
  onSelectRegion: (id: MarineRegion['id']) => void;
  onPanMap: (center: MapCenter) => void;
  onZoom: (delta: number) => void;
}) {
  const [isLayerPanelOpen, setIsLayerPanelOpen] = useState(false);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [selectedSpeciesId, setSelectedSpeciesId] = useState<SpeciesId>(speciesIdFromLayer(selectedLayer));
  const [pinchDistance, setPinchDistance] = useState<number | null>(null);
  const [dragStartCenter, setDragStartCenter] = useState<MapCenter>(mapCenter);
  const [showOfficialGraphic, setShowOfficialGraphic] = useState(false);
  const selectedRegion = getSelectedRegion(selectedRegionId);
  const selection = getResolvedSelection(selectedRegionId);
  const selectedRule = selection.rows.find((row) => row.species.id === selectedSpeciesId) ?? selection.rows[0];

  const openSelectionSheet = (regionId: MarineRegion['id']) => {
    onSelectRegion(regionId);
    setIsLayerPanelOpen(false);
    setSelectedSpeciesId(speciesIdFromLayer(selectedLayer));
    setShowOfficialGraphic(false);
    setIsSheetOpen(true);
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (event, gestureState) =>
          event.nativeEvent.touches.length > 1 || Math.abs(gestureState.dx) > 4 || Math.abs(gestureState.dy) > 4,
        onPanResponderGrant: (event) => {
          setDragStartCenter(mapCenter);
          setPinchDistance(getTouchDistance(event.nativeEvent.touches));
        },
        onPanResponderMove: (event, gestureState) => {
          const nextPinchDistance = getTouchDistance(event.nativeEvent.touches);
          if (nextPinchDistance && pinchDistance) {
            const ratio = nextPinchDistance / pinchDistance;
            if (ratio > 1.18) {
              onZoom(1);
              setPinchDistance(nextPinchDistance);
            }
            if (ratio < 0.82) {
              onZoom(-1);
              setPinchDistance(nextPinchDistance);
            }
            return;
          }
          onPanMap(panMapCenter(dragStartCenter, zoom, gestureState.dx, gestureState.dy));
        },
        onPanResponderRelease: () => {
          setPinchDistance(null);
        },
      }),
    [dragStartCenter, mapCenter, onPanMap, onZoom, pinchDistance, zoom],
  );

  const wheelProps = {
    onWheel: (event: { preventDefault?: () => void; deltaY: number }) => {
      event.preventDefault?.();
      onZoom(event.deltaY > 0 ? -1 : 1);
    },
  } as Record<string, unknown>;

  return (
    <View style={styles.mapScreen}>
      <View style={[styles.mapFrame, { height: mapSize.height, width: mapSize.width }]} {...panResponder.panHandlers} {...wheelProps}>
        {tiles.map((tile) => (
          <Image
            key={tile.key}
            source={{ uri: tile.url }}
            style={[styles.mapTile, { left: tile.left, top: tile.top }]}
            accessibilityIgnoresInvertColors
          />
        ))}
        <Svg width={mapSize.width} height={mapSize.height} style={styles.mapOverlay}>
          {marineRegions.map((region) => {
            const isSelected = region.id === selectedRegionId;
            const status = region.statusByLayer[selectedLayer];
            const color = toneColors[status.tone];
            const points = region.polygon
              .map(([lat, lon]) => latLonToPixel(lat, lon, mapCenter, zoom, mapSize.width, mapSize.height).join(','))
              .join(' ');
            const [x, y] = latLonToPixel(region.center[0], region.center[1], mapCenter, zoom, mapSize.width, mapSize.height);
            return (
              <Svg key={region.id}>
                <Polygon
                  points={points}
                  fill={color}
                  fillOpacity={isSelected ? 0.34 : 0.16}
                  stroke={isSelected ? '#0f172a' : color}
                  strokeWidth={isSelected ? 4 : 2}
                  onPress={() => openSelectionSheet(region.id)}
                />
                <Circle cx={x} cy={y} r={isSelected ? 10 : 8} fill="#0f172a" stroke="#ffffff" strokeWidth={3} onPress={() => openSelectionSheet(region.id)} />
                <SvgText x={x + 12} y={y + 4} fill="#0f172a" stroke="#ffffff" strokeWidth={3} fontSize={13} fontWeight="800">
                  {region.label}
                </SvgText>
                <SvgText x={x + 12} y={y + 4} fill="#0f172a" fontSize={13} fontWeight="800" onPress={() => openSelectionSheet(region.id)}>
                  {region.label}
                </SvgText>
              </Svg>
            );
          })}
        </Svg>

        <Pressable
          accessibilityLabel="Map layers"
          accessibilityRole="button"
          style={styles.layerIconButton}
          onPress={() => setIsLayerPanelOpen((value) => !value)}
        >
          <LayerIcon />
        </Pressable>

        {isLayerPanelOpen && (
          <View style={styles.layerPanel}>
            <Text style={styles.panelLabel}>Base map</Text>
            <View style={styles.layerRow}>
              {getBaseMapLayerOptions().map((layer) => (
                <Pressable
                  key={layer.id}
                  style={[styles.layerChipLight, baseMapLayer === layer.id && styles.layerChipLightActive]}
                  onPress={() => onChangeBaseMapLayer(layer.id)}
                >
                  <Text style={[styles.layerTextLight, baseMapLayer === layer.id && styles.layerTextLightActive]}>{layer.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        <View style={styles.mapBrand}>
          <Text style={styles.mapBrandEyebrow}>PNW Angler</Text>
          <Text style={styles.mapBrandTitle}>Map</Text>
        </View>

        {isSheetOpen && (
          <Pressable style={styles.mapSheetBackdrop} onPress={() => setIsSheetOpen(false)}>
            <Pressable style={styles.mapSheet} onPress={() => undefined}>
              <View style={styles.sheetHandle} />
              <View style={styles.rowBetween}>
                <View style={styles.cardTextColumn}>
                  <Text style={styles.cardKicker}>{selectedRegion.label} · Current day</Text>
                  <Text style={styles.cardTitle}>{selectedRegion.name}</Text>
                </View>
                <Text style={styles.statusPill}>{selectedRule.status}</Text>
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.speciesScroller}>
                {selection.rows.map((row) => (
                  <Pressable
                    key={row.species.id}
                    style={[styles.speciesChip, selectedSpeciesId === row.species.id && styles.speciesChipActive]}
                    onPress={() => setSelectedSpeciesId(row.species.id)}
                  >
                    <Text style={[styles.speciesChipText, selectedSpeciesId === row.species.id && styles.speciesChipTextActive]}>{row.species.commonName}</Text>
                  </Pressable>
                ))}
              </ScrollView>

              <Text style={styles.bodyText}>
                {selectedRule.species.commonName}: {selectedRule.retentionRule ?? selectedRule.releaseRule ?? selectedRule.limit ?? 'No reviewed rule is available for this date.'}
              </Text>
              {selectedRule.limit && <Text style={styles.smallText}>Limit: {selectedRule.limit}</Text>}
              {selectedRule.sizeRule && <Text style={styles.smallText}>Size: {selectedRule.sizeRule}</Text>}
              {selectedRule.gear.length > 0 && <Text style={styles.smallText}>Gear: {selectedRule.gear.map((gear) => gear.text).join(' ')}</Text>}
              <RuleMetadata rule={selectedRule} selection={selection} />

              <Pressable style={styles.secondaryButton} onPress={() => setShowOfficialGraphic((value) => !value)}>
                <Text style={styles.secondaryButtonText}>{showOfficialGraphic ? 'Hide official graphic' : 'Show official graphic'}</Text>
              </Pressable>
              {showOfficialGraphic && (
                <>
                  <Image
                    source={marineAreaGraphicSources[selectedRegion.id]}
                    style={styles.sheetGraphic}
                    resizeMode="contain"
                    accessibilityLabel={selectedRegion.officialGraphic.altText}
                    accessibilityIgnoresInvertColors
                  />
                  <Pressable style={styles.primaryButton} onPress={() => void Linking.openURL(selectedRegion.officialRegulationUrl)}>
                    <Text style={styles.primaryButtonText}>Open source page</Text>
                  </Pressable>
                </>
              )}
            </Pressable>
          </Pressable>
        )}

        <Text style={styles.mapAttribution}>{getBaseMapLayer(baseMapLayer).attribution}</Text>
        <NavigationTabs activeScreen={activeScreen} onChangeScreen={onChangeScreen} floating />
      </View>
    </View>
  );
}

function LayerIcon() {
  return (
    <View style={styles.layerGlyph}>
      <View style={[styles.layerGlyphSheet, styles.layerGlyphTop]} />
      <View style={[styles.layerGlyphSheet, styles.layerGlyphMiddle]} />
      <View style={[styles.layerGlyphSheet, styles.layerGlyphBottom]} />
    </View>
  );
}

function RuleDetailScreen({ region, layer, compact = false }: { region: MarineRegion; layer: LayerId; compact?: boolean }) {
  const selection = getResolvedSelection(region.id);
  const selectedSpeciesId = speciesIdFromLayer(layer);
  const primaryRule = selection.rows.find((row) => row.species.id === selectedSpeciesId) ?? selection.rows[0];
  return (
    <View style={styles.stack}>
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.cardKicker}>{region.label} · {region.subtitle}</Text>
            <Text style={styles.cardTitle}>{compact ? region.name : `${region.name} Rule Detail`}</Text>
          </View>
          <Text style={styles.statusPill}>{primaryRule.status}</Text>
        </View>
        <Text style={styles.bodyText}>
          {primaryRule.species.commonName}: {primaryRule.retentionRule ?? primaryRule.releaseRule ?? 'No reviewed rule is available for this date.'}
        </Text>
        <RuleMetadata rule={primaryRule} selection={selection} />
      </View>
      {!compact && <RuleRows rows={selection.rows} />}
    </View>
  );
}

function SearchField({ label, hint, query, onChangeQuery }: {
  label: string;
  hint: string;
  query: string;
  onChangeQuery: (value: string) => void;
}) {
  return (
    <View style={styles.searchBox}>
      <TextInput
        accessibilityLabel={label}
        placeholder={hint}
        placeholderTextColor="#536a77"
        value={query}
        onChangeText={onChangeQuery}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        style={styles.searchInput}
      />
      {!!query && (
        <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => onChangeQuery('')} style={styles.clearSearch}>
          <Text style={styles.clearLabel}>Clear</Text>
        </Pressable>
      )}
    </View>
  );
}

function SearchScreen({ query, onChangeQuery, onSelectRegion }: { query: string; onChangeQuery: (query: string) => void; onSelectRegion: (region: MarineRegion) => void }) {
  const quickQueries = ['', 'MA10', 'Vashon', 'Admiralty'];
  const results = searchMarineAreas(query);
  const sectionMatches = getRegulationSections(query);
  return (
    <View style={styles.stack}>
      <SearchField label="Search marine areas and sections" hint="Area number, place or topic" query={query} onChangeQuery={onChangeQuery} />
      <View style={styles.layerRow}>
        {quickQueries.map((item) => (
          <Pressable key={item || 'all'} style={[styles.layerChip, query === item && styles.layerChipActive]} onPress={() => onChangeQuery(item)}>
            <Text style={[styles.layerText, query === item && styles.layerTextActive]}>{item || 'All'}</Text>
          </Pressable>
        ))}
      </View>
      {results.length === 0 && (
        <Text accessibilityLiveRegion="polite" style={styles.bodyText}>No matching marine areas. Try 9, 10, 11 or Vashon.</Text>
      )}
      {results.map((region) => (
        <Pressable key={region.id} style={styles.listItem} onPress={() => onSelectRegion(region)}>
          <View>
            <Text style={styles.listTitle}>{region.name}</Text>
            <Text style={styles.listMeta}>{region.label} · {region.subtitle}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      ))}
      {sectionMatches.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardKicker}>Regulation sections</Text>
          <Text style={styles.bodyText}>{sectionMatches.slice(0, 3).map((section) => section.title).join(', ')}</Text>
        </View>
      )}
      <Text style={styles.smallText}>Species shortcuts: {speciesOptions.join(', ')}. Full source-backed indexing is pending.</Text>
    </View>
  );
}

function RegulationsScreen({ query, onChangeQuery }: { query: string; onChangeQuery: (query: string) => void }) {
  const quickQueries = ['', 'freshwater', 'marine', 'emergency', 'shellfish'];
  const sections = getRegulationSections(query);
  return (
    <View style={styles.stack}>
      <Notice />
      <View style={styles.card}>
        <Text style={styles.cardKicker}>Publication browser</Text>
        <Text style={styles.cardTitle}>Washington fishing regulations</Text>
        <Text style={styles.bodyText}>
          Browse the regulation publication by section. This is structured source navigation, separate from the map-based rule resolver.
        </Text>
        <Text style={styles.smallText}>Source text, tables, images, and deep links will come from the backend publication API.</Text>
      </View>

      <SearchField label="Search regulation sections" hint="Try shellfish or emergency" query={query} onChangeQuery={onChangeQuery} />
      <View style={styles.layerRow}>
        {quickQueries.map((item) => (
          <Pressable key={item || 'all-regs'} style={[styles.layerChip, query === item && styles.layerChipActive]} onPress={() => onChangeQuery(item)}>
            <Text style={[styles.layerText, query === item && styles.layerTextActive]}>{item || 'All'}</Text>
          </Pressable>
        ))}
      </View>

      {sections.length === 0 && (
        <Text accessibilityLiveRegion="polite" style={styles.bodyText}>No matching sections in this outline. Clear search to browse all sections.</Text>
      )}
      {sections.map((section) => (
        <View key={section.id} style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={styles.cardTextColumn}>
              <Text style={styles.cardKicker}>{section.category}</Text>
              <Text style={styles.cardTitle}>{section.title}</Text>
            </View>
            <Text style={styles.sectionBadge}>{section.related[0]}</Text>
          </View>
          <Text style={styles.bodyText}>{section.summary}</Text>
          <Text style={styles.smallText}>Source: {section.sourceLabel} · Dataset: wa-2025-2026-reviewed-slice-1</Text>
          <Text style={styles.smallText}>Related: {section.related.join(', ')}</Text>
        </View>
      ))}
    </View>
  );
}

function AlertsScreen() {
  const alerts = getAlerts();
  return (
    <View style={styles.stack}>
      {alerts.length === 0 && (
        <View style={styles.card}>
          <Text style={styles.cardKicker}>Emergency rules</Text>
          <Text style={styles.cardTitle}>No active fixture overrides</Text>
          <Text style={styles.bodyText}>The reviewed slice is ready for emergency-rule overrides, but no emergency fixtures are active in this local dataset.</Text>
        </View>
      )}
      {alerts.map((item) => (
        <View key={`${item.areaId}-${item.speciesName}`} style={styles.card}>
          <Text style={styles.cardKicker}>{item.areaId} · {item.speciesName}</Text>
          <Text style={styles.cardTitle}>{item.areaName}</Text>
          <Text style={styles.bodyText}>{item.summary}</Text>
          <Text style={styles.smallText}>Confidence: {item.confidence} · Dataset: {item.datasetVersion}</Text>
        </View>
      ))}
    </View>
  );
}

function CatchLogScreen({ region }: { region: MarineRegion }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardKicker}>Local placeholder</Text>
      <Text style={styles.cardTitle}>Catch Log</Text>
      <Text style={styles.bodyText}>Draft trip: {region.label}, today, no retained catch recorded. Persistence and export are future work.</Text>
      <Text style={styles.smallText}>Catch logging does not imply a regulation decision.</Text>
    </View>
  );
}

function LicenseScreen() {
  return (
    <View style={styles.card}>
      <Text style={styles.cardKicker}>Official flow placeholder</Text>
      <Text style={styles.cardTitle}>License</Text>
      <Text style={styles.bodyText}>Future builds should deep-link to official WDFW/MyWDFW flows. No license data is stored in this mock milestone.</Text>
    </View>
  );
}

function SettingsScreen() {
  const selection = getResolvedSelection(getDefaultRegion().id);
  return (
    <View style={styles.card}>
      <Text style={styles.cardKicker}>Data settings</Text>
      <Text style={styles.cardTitle}>Settings</Text>
      <Text style={styles.bodyText}>Local data is sourced from the reviewed MA9/MA10/MA11 slice of the Washington 2025-2026 pamphlet. Emergency-rule ingestion is not yet live.</Text>
      <Text style={styles.smallText}>Dataset: {selection.datasetVersion} · Last updated: {selection.lastUpdated} · Cache: {selection.cacheStatus}</Text>
    </View>
  );
}

function Notice() {
  return (
    <View style={styles.notice}>
      <Text style={styles.noticeText}>Reviewed local slice only. This is not an official WDFW app. Check current WDFW rules and emergency updates before fishing.</Text>
    </View>
  );
}

function RuleRows({ rows }: { rows: ResolvedSpeciesRule[] }) {
  return (
    <View style={styles.stack}>
      {rows.map((row) => (
        <View key={row.species.id} style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>{row.species.commonName}</Text>
            <Text style={styles.statusPill}>{row.status}</Text>
          </View>
          <Text style={styles.bodyText}>{row.limit ?? row.retentionRule ?? 'No reviewed rule for this date.'}</Text>
          {row.sizeRule && <Text style={styles.smallText}>Size: {row.sizeRule}</Text>}
          {row.releaseRule && <Text style={styles.smallText}>Release: {row.releaseRule}</Text>}
          {row.gear.length > 0 && <Text style={styles.smallText}>Gear: {row.gear.map((gear) => gear.text).join(' ')}</Text>}
          {row.catchRecordRequirement?.required && <Text style={styles.smallText}>CRC: {row.catchRecordRequirement.text}</Text>}
          {row.healthAdvisories.length > 0 && <Text style={styles.smallText}>Advisory: {row.healthAdvisories.map((advisory) => advisory.text).join(' ')}</Text>}
          <RuleMetadata rule={row} />
        </View>
      ))}
    </View>
  );
}

function RuleMetadata({ rule, selection }: { rule: ResolvedSpeciesRule; selection?: MapSelectionRules }) {
  return (
    <View style={styles.metaBox}>
      <Text style={styles.smallText}>Season: {rule.dateRangeLabel}</Text>
      <Text style={styles.smallText}>Confidence: {rule.confidence} · Sources: {rule.sourceLocations.length}</Text>
      <Text style={styles.smallText}>Updated: {rule.lastUpdated} · Dataset: {rule.datasetVersion}{selection ? ` · Cache: ${selection.cacheStatus}` : ''}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  shell: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 18,
  },
  eyebrow: {
    color: '#67e8f9',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  title: {
    color: '#f8fafc',
    fontSize: 28,
    fontWeight: '800',
    marginTop: 4,
  },
  subtitle: {
    color: '#cbd5e1',
    fontSize: 14,
    marginTop: 6,
  },
  tabs: {
    flexGrow: 0,
    marginTop: 14,
  },
  mapTabs: {
    bottom: 14,
    left: 0,
    marginTop: 0,
    position: 'absolute',
    right: 0,
  },
  tabsContent: {
    gap: 8,
    paddingHorizontal: 20,
  },
  tab: {
    borderColor: '#334155',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  tabActive: {
    backgroundColor: '#f8fafc',
    borderColor: '#f8fafc',
  },
  mapTab: {
    backgroundColor: 'rgba(15,23,42,0.78)',
    borderColor: 'rgba(248,250,252,0.28)',
  },
  tabText: {
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: '800',
  },
  tabTextActive: {
    color: '#0f172a',
  },
  content: {
    gap: 14,
    padding: 20,
    paddingBottom: 36,
  },
  stack: {
    gap: 14,
  },
  notice: {
    backgroundColor: '#fef3c7',
    borderRadius: 8,
    padding: 12,
  },
  noticeText: {
    color: '#92400e',
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
  card: {
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    gap: 10,
    padding: 16,
  },
  rowBetween: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  cardTextColumn: {
    flex: 1,
  },
  cardKicker: {
    color: '#0f766e',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  cardTitle: {
    color: '#0f172a',
    fontSize: 20,
    fontWeight: '800',
    marginTop: 2,
  },
  bodyText: {
    color: '#334155',
    fontSize: 15,
    lineHeight: 21,
  },
  statusPill: {
    backgroundColor: '#ccfbf1',
    borderRadius: 999,
    color: '#115e59',
    fontSize: 12,
    fontWeight: '800',
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  sectionBadge: {
    backgroundColor: '#e0f2fe',
    borderRadius: 999,
    color: '#075985',
    fontSize: 11,
    fontWeight: '800',
    maxWidth: 92,
    overflow: 'hidden',
    paddingHorizontal: 9,
    paddingVertical: 5,
    textAlign: 'center',
  },
  primaryButton: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#0f766e',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  secondaryButton: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#e2e8f0',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  secondaryButtonText: {
    color: '#0f172a',
    fontSize: 13,
    fontWeight: '800',
  },
  officialGraphic: {
    alignSelf: 'stretch',
    backgroundColor: '#e2e8f0',
    borderColor: '#cbd5e1',
    borderRadius: 8,
    borderWidth: 1,
    height: 420,
    width: '100%',
  },
  metaBox: {
    borderTopColor: '#e2e8f0',
    borderTopWidth: 1,
    gap: 4,
    paddingTop: 10,
  },
  smallText: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17,
  },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff',
    borderRadius: 14, borderWidth: 1, borderColor: '#93aeba',
  },
  searchInput: { flex: 1, minHeight: 48, paddingHorizontal: 14, fontSize: 16, color: '#123449' },
  clearLabel: { color: '#075985', fontWeight: '700' },
  clearSearch: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14 },
  layerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  controlGroup: {
    gap: 8,
  },
  controlLabel: {
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  layerChip: {
    backgroundColor: '#1e293b',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  layerChipActive: {
    backgroundColor: '#f8fafc',
  },
  layerText: {
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: '800',
  },
  layerTextActive: {
    color: '#0f172a',
  },
  layerChipLight: {
    backgroundColor: '#e2e8f0',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  layerChipLightActive: {
    backgroundColor: '#0f766e',
  },
  layerTextLight: {
    color: '#334155',
    fontSize: 11,
    fontWeight: '800',
  },
  layerTextLightActive: {
    color: '#ffffff',
  },
  mapScreen: {
    backgroundColor: '#cbd5e1',
    flex: 1,
  },
  mapFrame: {
    alignSelf: 'center',
    backgroundColor: '#cbd5e1',
    overflow: 'hidden',
    position: 'relative',
  },
  mapTile: {
    height: 256,
    position: 'absolute',
    width: 256,
  },
  mapOverlay: {
    left: 0,
    position: 'absolute',
    top: 0,
  },
  layerIconButton: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#cbd5e1',
    borderRadius: 12,
    borderWidth: 1,
    height: 44,
    justifyContent: 'center',
    position: 'absolute',
    right: 14,
    top: 14,
    width: 44,
  },
  layerGlyph: {
    height: 24,
    position: 'relative',
    width: 26,
  },
  layerGlyphSheet: {
    backgroundColor: '#0f766e',
    borderColor: '#0f172a',
    borderRadius: 4,
    borderWidth: 1.5,
    height: 13,
    left: 3,
    position: 'absolute',
    transform: [{ rotate: '-24deg' }],
    width: 20,
  },
  layerGlyphTop: {
    top: 1,
  },
  layerGlyphMiddle: {
    opacity: 0.82,
    top: 6,
  },
  layerGlyphBottom: {
    opacity: 0.64,
    top: 11,
  },
  layerPanel: {
    backgroundColor: 'rgba(248,250,252,0.96)',
    borderRadius: 8,
    gap: 8,
    padding: 10,
    position: 'absolute',
    right: 14,
    top: 66,
    width: 220,
  },
  panelLabel: {
    color: '#0f172a',
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  mapSheetBackdrop: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  mapSheet: {
    backgroundColor: '#f8fafc',
    borderBottomLeftRadius: 8,
    borderTopLeftRadius: 8,
    bottom: 82,
    gap: 10,
    padding: 14,
    position: 'absolute',
    left: 42,
    right: 0,
    top: 92,
  },
  sheetHandle: {
    alignSelf: 'center',
    backgroundColor: '#cbd5e1',
    borderRadius: 999,
    height: 4,
    width: 44,
  },
  speciesScroller: {
    gap: 8,
    paddingRight: 8,
  },
  speciesChip: {
    backgroundColor: '#e2e8f0',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  speciesChipActive: {
    backgroundColor: '#0f766e',
  },
  speciesChipText: {
    color: '#334155',
    fontSize: 11,
    fontWeight: '800',
  },
  speciesChipTextActive: {
    color: '#ffffff',
  },
  sheetGraphic: {
    alignSelf: 'stretch',
    backgroundColor: '#e2e8f0',
    borderColor: '#cbd5e1',
    borderRadius: 8,
    borderWidth: 1,
    height: 112,
    width: '100%',
  },
  mapBrand: {
    backgroundColor: 'rgba(248,250,252,0.94)',
    borderRadius: 10,
    left: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
    position: 'absolute',
    top: 14,
  },
  mapBrandEyebrow: {
    color: '#0f766e',
    fontSize: 10,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  mapBrandTitle: {
    color: '#0f172a',
    fontSize: 18,
    fontWeight: '900',
  },
  mapButtons: {
    gap: 8,
    position: 'absolute',
    right: 10,
    top: 10,
  },
  mapButton: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 8,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  mapButtonText: {
    color: '#0f172a',
    fontSize: 20,
    fontWeight: '900',
  },
  gpsButton: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 7,
  },
  gpsText: {
    color: '#0f172a',
    fontSize: 11,
    fontWeight: '800',
  },
  mapAttribution: {
    backgroundColor: 'rgba(255,255,255,0.86)',
    borderRadius: 6,
    bottom: 70,
    color: '#334155',
    fontSize: 10,
    fontWeight: '700',
    left: 8,
    overflow: 'hidden',
    paddingHorizontal: 7,
    paddingVertical: 4,
    position: 'absolute',
  },
  metricRow: {
    flexDirection: 'row',
    gap: 8,
  },
  metric: {
    alignItems: 'center',
    borderRadius: 8,
    flex: 1,
    padding: 10,
  },
  metricValue: {
    fontSize: 18,
    fontWeight: '900',
  },
  metricLabel: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '700',
  },
  listItem: {
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 14,
  },
  listTitle: {
    color: '#0f172a',
    fontSize: 16,
    fontWeight: '800',
  },
  listMeta: {
    color: '#64748b',
    fontSize: 13,
    marginTop: 2,
  },
  chevron: {
    color: '#0f766e',
    fontSize: 28,
    fontWeight: '300',
  },
});
