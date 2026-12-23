import React from 'react';
import { Dimensions, Platform, StyleSheet } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, type Region } from 'react-native-maps';

import { env } from '../../config/env';
import { useCopy } from '../../i18n/copy';
import type { Bounds } from '../../shared';
import { useTheme } from '../../ui/theme';
import { DrawnMap } from './DrawnMap';
import { boundsOf, getSmallPins, HOME_BOUNDS, type MapPin, type ResultsMapHandle, type ResultsMapProps } from './model';
import { PinArt, PinGlow } from './PinArt';
import { YouAreHere } from './YouAreHere';

/**
 * The map on phones: Apple's on iOS, Google's on Android. Google's needs a key and crashes without
 * one, so until mobile/env/<name>.json has a `map.androidKey`, Android gets our own drawing.
 * Browsers use ResultsMap.web.tsx.
 */
const HAS_VENDOR_MAP = Platform.OS === 'ios' || env.map.androidKey !== null;

export const ResultsMap = React.forwardRef<ResultsMapHandle, ResultsMapProps>(function ResultsMap(props, ref) {
  return HAS_VENDOR_MAP ? <VendorMap {...props} ref={ref} /> : <DrawnMap {...props} ref={ref} />;
});

/** Never closer than this when the results sit on one corner. */
const CLOSEST = 0.03;
const TIP = { x: 0.5, y: 1 };
const MIDDLE = { x: 0.5, y: 0.5 };

function toRegion(bounds: Bounds): Region {
  return {
    latitude: (bounds.minLat + bounds.maxLat) / 2,
    longitude: (bounds.minLng + bounds.maxLng) / 2,
    latitudeDelta: Math.max(bounds.maxLat - bounds.minLat, CLOSEST),
    longitudeDelta: Math.max(bounds.maxLng - bounds.minLng, CLOSEST),
  };
}

function toBounds({ latitude, longitude, latitudeDelta, longitudeDelta }: Region): Bounds {
  return {
    minLat: latitude - latitudeDelta / 2,
    maxLat: latitude + latitudeDelta / 2,
    minLng: longitude - longitudeDelta / 2,
    maxLng: longitude + longitudeDelta / 2,
  };
}

/** The region that leaves `padding` free around the results. */
function fit(bounds: Bounds, padding: ResultsMapProps['padding']): Region {
  const { height, width } = Dimensions.get('window');
  const region = toRegion(bounds);
  const tall = region.latitudeDelta * (height / Math.max(1, height - padding.top - padding.bottom));
  const wide = region.longitudeDelta * (width / Math.max(1, width - padding.side * 2));
  return {
    ...region,
    latitude: region.latitude + ((padding.top - padding.bottom) / 2 / height) * tall,
    latitudeDelta: tall,
    longitudeDelta: wide,
  };
}

const VendorMap = React.forwardRef<ResultsMapHandle, ResultsMapProps>(function VendorMap(
  { pins, selectedId, onSelect, origin, onMove, isFollowing, padding },
  ref
) {
  const theme = useTheme();
  const c = useCopy();
  const map = React.useRef<MapView | null>(null);
  const [region, setRegion] = React.useState<Region>(() => toRegion(HOME_BOUNDS));
  const hasTouched = React.useRef(false);

  const show = React.useCallback((next: Region) => map.current?.animateToRegion(next, 320), []);

  React.useImperativeHandle(
    ref,
    () => ({
      zoomBy: (steps) => {
        hasTouched.current = true;
        const factor = steps > 0 ? 0.5 : 2;
        show({ ...region, latitudeDelta: region.latitudeDelta * factor, longitudeDelta: region.longitudeDelta * factor });
      },
      goTo: (point) => show({ latitude: point.lat, longitude: point.lng, latitudeDelta: 0.06, longitudeDelta: 0.06 }),
    }),
    [region, show]
  );

  const key = pins.map((pin) => pin.id).sort().join('|');
  React.useEffect(() => {
    if (isFollowing) {
      show(fit(boundsOf(pins.map((pin) => pin.point)) ?? HOME_BOUNDS, padding));
    }
    // `key` stands for the pins, which are a new list every few minutes without having moved.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFollowing, key, show]);

  const { height, width } = Dimensions.get('window');
  const small = getSmallPins(pins, selectedId, (point) => ({
    x: ((point.lng - region.longitude) / region.longitudeDelta) * width,
    y: ((region.latitude - point.lat) / region.latitudeDelta) * height,
  }));

  return (
    <MapView
      ref={map}
      provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
      style={StyleSheet.absoluteFill}
      accessibilityLabel={c('map.label')}
      initialRegion={region}
      mapType={Platform.OS === 'ios' ? 'mutedStandard' : 'standard'}
      userInterfaceStyle={theme.isNight ? 'dark' : 'light'}
      onTouchStart={() => {
        hasTouched.current = true;
      }}
      onRegionChangeComplete={(next) => {
        setRegion(next);
        if (hasTouched.current) {
          hasTouched.current = false;
          onMove(toBounds(next));
        }
      }}
      onPress={(event) => {
        if (event.nativeEvent.action !== 'marker-press') {
          onSelect(null);
        }
      }}
      pitchEnabled={false}
      rotateEnabled={false}
      showsCompass={false}
      showsPointsOfInterest={false}
      toolbarEnabled={false}
    >
      {origin ? (
        <Marker coordinate={{ latitude: origin.lat, longitude: origin.lng }} anchor={MIDDLE} title={c('map.you')} zIndex={5}>
          <YouAreHere />
        </Marker>
      ) : null}
      {pins
        .filter((pin) => pin.glow > 0)
        .map((pin) => (
          <Marker
            key={`glow-${pin.id}-${pin.glow.toFixed(1)}-${theme.isNight}`}
            coordinate={{ latitude: pin.point.lat, longitude: pin.point.lng }}
            anchor={MIDDLE}
            tappable={false}
            tracksViewChanges={false}
            zIndex={1}
          >
            <PinGlow glow={pin.glow} />
          </Marker>
        ))}
      {pins.map((pin) => {
        const isChosen = selectedId !== null && pin.ids.includes(selectedId);
        const isSmall = small.has(pin.id);
        return <PinOnMap key={`${pin.id}-${isChosen}-${isSmall}-${theme.isNight}`} pin={pin} isChosen={isChosen} isSmall={isSmall} onSelect={onSelect} />;
      })}
    </MapView>
  );
});

type PinOnMapProps = { pin: MapPin; isChosen: boolean; isSmall: boolean; onSelect: (id: string) => void };

/** The map takes a photo of each pin. Once it has it, it may stop looking: that keeps moving smooth. */
function PinOnMap({ pin, isChosen, isSmall, onSelect }: PinOnMapProps) {
  const [isDrawing, setIsDrawing] = React.useState(true);
  React.useEffect(() => {
    const timer = setTimeout(() => setIsDrawing(false), 600);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Marker
      coordinate={{ latitude: pin.point.lat, longitude: pin.point.lng }}
      accessibilityLabel={pin.title}
      anchor={isSmall ? MIDDLE : TIP}
      centerOffset={isSmall ? undefined : { x: 0, y: isChosen ? -33 : -23 }}
      onPress={() => onSelect(pin.id)}
      tracksViewChanges={isDrawing}
      zIndex={isChosen ? 30 : isSmall ? 10 : 20}
    >
      <PinArt categoryId={pin.categoryId} isChosen={isChosen} isSmall={isSmall} />
    </Marker>
  );
}
