import L, { type LatLngExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import React from 'react';
import { AttributionControl, MapContainer, Marker, Pane, Polygon, TileLayer, useMap, useMapEvents } from 'react-leaflet';

import { env } from '../../config/env';
import { useLocalization } from '../../context/LocalizationContext';
import { useCopy } from '../../i18n/copy';
import type { Bounds, Point } from '../../shared';
import { ICONS } from '../../ui/icons';
import { useTheme, type Palette } from '../../ui/theme';
import { boundsOf, getAreaLabels, getSmallPins, HOME_BOUNDS, LAND, LAND_CREDIT, placeLabels, type MapPin, type Obstacle, type ResultsMapHandle, type ResultsMapProps } from './model';
import { getGlowStrength, GLOW_SIZE, PIN } from './PinArt';

/**
 * The map in browsers, loaded by ResultsMap.web.tsx. With a tile address in mobile/env it shows streets. Without one it draws
 * Qatar's coast itself, so a new checkout has a working map and nothing to sign up for.
 */

const SMALL_TARGET = 24;

const OUTLINE = LAND.map((rings) => rings.map((ring) => ring.map(([lng, lat]) => [lat, lng] as LatLngExpression)));

function toBounds(map: L.Map): Bounds {
  const view = map.getBounds();
  return { minLat: view.getSouth(), maxLat: view.getNorth(), minLng: view.getWest(), maxLng: view.getEast() };
}

function pixelsPerDegree(zoom: number) {
  return (256 * 2 ** zoom) / 360;
}

/** Leaflet wants text, not components. The drawing is the one in PinArt.tsx. */
function pinIcon(pin: MapPin, theme: Palette, isChosen: boolean, isSmall: boolean) {
  const label = `<span class="pin-name">${escape(pin.title)}</span>`;
  if (isSmall) {
    // Looks like a pearl of 14 points, but is as large to a finger as WCAG asks.
    return L.divIcon({
      className: 'pin pin-room',
      html: `<span class="pin-small" style="background:${theme.sea}"></span>${label}`,
      iconAnchor: [SMALL_TARGET / 2, SMALL_TARGET / 2],
      iconSize: [SMALL_TARGET, SMALL_TARGET],
    });
  }
  const size = isChosen ? PIN.chosen : PIN.normal;
  const height = Math.round(size * 1.16);
  const shell = isChosen ? theme.fill : theme.sea;
  return L.divIcon({
    className: 'pin',
    html: `<svg aria-hidden="true" width="${size}" height="${height}" viewBox="0 0 50 58"><path d="M25 57l-6.5-8.5h13z" fill="${shell}"/><circle cx="25" cy="25" r="25" fill="${shell}"/><circle cx="25" cy="22.5" r="19.5" fill="#fff"/><g transform="translate(12.5 10) scale(1.04)" fill="none" stroke="${
      isChosen ? '#C2185B' : '#0F2A2E'
    }" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICONS[pin.categoryId].map((d) => `<path d="${d}"/>`).join('')}</g></svg>${label}`,
    iconAnchor: [size / 2, height],
    iconSize: [size, height],
  });
}

function escape(text: string) {
  return text.replace(/[&<>"']/g, (sign) => `&#${sign.charCodeAt(0)};`);
}

/** Pixels on a map of the whole world at this zoom. Only differences between two points matter. */
function toScreen(zoom: number) {
  return (point: Point) => L.CRS.EPSG3857.latLngToPoint(L.latLng(point.lat, point.lng), zoom);
}

function toPoint(zoom: number, { x, y }: { x: number; y: number }): LatLngExpression {
  return L.CRS.EPSG3857.pointToLatLng(L.point(x, y), zoom);
}

function DrawnQatar({ zoom, keepClear }: { zoom: number; keepClear: readonly Obstacle[] }) {
  const theme = useTheme();
  const { language } = useLocalization();
  const at = toScreen(zoom);
  const names = placeLabels(getAreaLabels(pixelsPerDegree(zoom), language), keepClear, at);
  const band = (color: string, weight: number) => ({ color, fill: false, interactive: false, weight });
  return (
    <>
      <Pane name="land" style={{ zIndex: 200 }}>
        <Polygon key="deep" positions={OUTLINE} pathOptions={band(theme.deep, 74)} />
        <Polygon key="shoal" positions={OUTLINE} pathOptions={band(theme.shoal, 44)} />
        <Polygon key="land" positions={OUTLINE} pathOptions={{ color: theme.landEdge, fillColor: theme.land, fillOpacity: 1, interactive: false, weight: 1.5 }} />
      </Pane>
      <Pane name="names" style={{ pointerEvents: 'none', zIndex: 300 }}>
        {names.map((label) => (
          <Marker
            key={`${label.id}-${language}`}
            position={toPoint(zoom, label)}
            interactive={false}
            keyboard={false}
            icon={L.divIcon({
              className: 'area-name',
              html: `<span dir="auto" style="color:${theme.ink2};font-size:${label.size}px;text-shadow:0 0 3px ${theme.land},0 0 3px ${theme.land},0 0 6px ${theme.land}">${escape(label.name)}</span>`,
              iconSize: [0, 0],
            })}
          />
        ))}
      </Pane>
    </>
  );
}

/** Reports only what the person did. The map also moves by itself, and that must not start a search. */
function WatchMoves({ onMove, onZoom, isAutomatic }: { onMove: (bounds: Bounds) => void; onZoom: (zoom: number) => void; isAutomatic: React.RefObject<boolean> }) {
  const map = useMapEvents({
    dragstart: () => {
      isAutomatic.current = false;
    },
    moveend: () => {
      if (!isAutomatic.current) {
        onMove(toBounds(map));
      }
      isAutomatic.current = false;
    },
    zoomend: () => onZoom(map.getZoom()),
  });

  React.useEffect(() => {
    onZoom(map.getZoom());
    // The frame changes size when the list beside it opens, which Leaflet cannot see by itself.
    const watch = new ResizeObserver(() => map.invalidateSize({ animate: false }));
    watch.observe(map.getContainer());
    return () => watch.disconnect();
  }, [map, onZoom]);
  return null;
}

function FitResults({ pins, padding, isAutomatic }: Pick<ResultsMapProps, 'pins' | 'padding'> & { isAutomatic: React.RefObject<boolean> }) {
  const map = useMap();
  const key = pins.map((pin) => `${pin.point.lat},${pin.point.lng}`).sort().join('|');
  React.useEffect(() => {
    const bounds = boundsOf(pins.map((pin) => pin.point)) ?? HOME_BOUNDS;
    isAutomatic.current = true;
    map.fitBounds(
      [
        [bounds.minLat, bounds.minLng],
        [bounds.maxLat, bounds.maxLng],
      ],
      {
        animate: false,
        maxZoom: env.map.tileUrl ? 15 : 12,
        paddingTopLeft: [padding.side, padding.top],
        paddingBottomRight: [padding.side, padding.bottom],
      }
    );
    // `key` stands for the pins, which are a new list every few minutes without having moved.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, map]);
  return null;
}

export const LeafletMap = React.forwardRef<ResultsMapHandle, ResultsMapProps>(function LeafletMap(
  { pins, selectedId, onSelect, origin, onMove, isFollowing, padding },
  ref
) {
  const theme = useTheme();
  const c = useCopy();
  const { direction, language } = useLocalization();
  const [map, setMap] = React.useState<L.Map | null>(null);
  const [zoom, setZoom] = React.useState(11);
  const isAutomatic = React.useRef(true);

  React.useImperativeHandle(
    ref,
    () => ({
      zoomBy: (steps) => {
        isAutomatic.current = false;
        map?.setZoom(map.getZoom() + steps);
      },
      goTo: (point: Point) => {
        isAutomatic.current = true;
        map?.setView([point.lat, point.lng], Math.max(map.getZoom(), env.map.tileUrl ? 14 : 12));
      },
    }),
    [map]
  );

  const small = React.useMemo(() => getSmallPins(pins, selectedId, toScreen(zoom)), [pins, selectedId, zoom]);

  return (
    <div role="region" aria-label={c('map.label')} dir="ltr" className="results-map" style={{ background: env.map.tileUrl ? theme.shell : theme.water, color: theme.accent, height: '100%', width: '100%' }}>
      <MapContainer
        ref={setMap}
        attributionControl={false}
        center={[25.2867, 51.5]}
        maxZoom={env.map.tileUrl ? 18 : 13.5}
        minZoom={8}
        renderer={L.svg({ padding: 0.6 })}
        style={{ background: 'transparent', height: '100%', width: '100%' }}
        zoom={11}
        zoomControl={false}
        zoomSnap={0.25}
      >
        <AttributionControl key={direction} position={direction === 'rtl' ? 'bottomright' : 'bottomleft'} prefix={false} />
        {env.map.tileUrl ? (
          <TileLayer attribution={env.map.tileAttribution} url={env.map.tileUrl} />
        ) : (
          <>
            <Credit key={direction} />
            <DrawnQatar zoom={zoom} keepClear={pins.map((pin) => ({ point: pin.point, isSmall: small.has(pin.id) }))} />
          </>
        )}
        <WatchMoves onMove={onMove} onZoom={setZoom} isAutomatic={isAutomatic} />
        {isFollowing ? <FitResults pins={pins} padding={padding} isAutomatic={isAutomatic} /> : null}
        <Pane name="glow" style={{ pointerEvents: 'none', zIndex: 400 }}>
          {pins
            .filter((pin) => pin.glow > 0)
            .map((pin) => (
              <Marker
                key={pin.id}
                position={[pin.point.lat, pin.point.lng]}
                interactive={false}
                keyboard={false}
                icon={L.divIcon({
                  className: 'pin-glow',
                  html: `<span style="opacity:${getGlowStrength(pin.glow).toFixed(2)}"></span>`,
                  iconAnchor: [GLOW_SIZE / 2, GLOW_SIZE / 2 + 26],
                  iconSize: [GLOW_SIZE, GLOW_SIZE],
                })}
              />
            ))}
        </Pane>
        {origin ? (
          <Marker
            position={[origin.lat, origin.lng]}
            interactive={false}
            keyboard={false}
            icon={L.divIcon({ className: 'pin', html: `<span class="pin-you" style="background:${theme.sea}"></span><span class="pin-name">${escape(c('map.you'))}</span>`, iconSize: [22, 22] })}
          />
        ) : null}
        {pins.map((pin) => {
          const isChosen = selectedId !== null && pin.ids.includes(selectedId);
          return (
            <Marker
              key={`${pin.id}-${language}`}
              position={[pin.point.lat, pin.point.lng]}
              icon={pinIcon(pin, theme, isChosen, small.has(pin.id))}
              zIndexOffset={isChosen ? 1000 : small.has(pin.id) ? -500 : 0}
              eventHandlers={{ click: () => onSelect(pin.id), keypress: ({ originalEvent }) => (originalEvent.key === 'Enter' ? onSelect(pin.id) : undefined) }}
            />
          );
        })}
      </MapContainer>
    </div>
  );
});

function Credit() {
  const map = useMap();
  React.useEffect(() => {
    const link = `<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">${LAND_CREDIT}</a>`;
    map.attributionControl?.addAttribution(link);
    return () => {
      map.attributionControl?.removeAttribution(link);
    };
  }, [map]);
  return null;
}
