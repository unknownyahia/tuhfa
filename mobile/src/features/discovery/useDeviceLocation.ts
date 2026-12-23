import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';

import { getCurrentCoordinates, requestForegroundLocationPermission } from '../../services/locationService';
import { isInsideMarket, type Point } from '../../shared';

const OPT_IN_KEY = 'app.locationOptIn';

export type LocationStatus = 'off' | 'asking' | 'on' | 'denied' | 'unavailable' | 'outside';

type State = { origin: Point | null; status: LocationStatus };

/** One position for the whole app, held in memory for ranking on this device and never sent anywhere. */
let state: State = { origin: null, status: 'off' };
const listeners = new Set<() => void>();

function change(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

async function locate(): Promise<LocationStatus> {
  change({ status: 'asking' });
  try {
    const permission = await requestForegroundLocationPermission();
    if (permission.status !== 'granted') {
      change({ status: 'denied' });
      return 'denied';
    }
    const { latitude, longitude } = await getCurrentCoordinates();
    const point = { lat: latitude, lng: longitude };
    if (!isInsideMarket(point)) {
      change({ status: 'outside' });
      return 'outside';
    }
    change({ origin: point, status: 'on' });
    await AsyncStorage.setItem(OPT_IN_KEY, 'yes').catch(() => undefined);
    return 'on';
  } catch {
    change({ status: 'unavailable' });
    return 'unavailable';
  }
}

/** Nothing is asked for until the person taps "Use my location". After that it loads by itself. */
let hasResumed = false;
function resume() {
  if (hasResumed) {
    return;
  }
  hasResumed = true;
  AsyncStorage.getItem(OPT_IN_KEY)
    .then((value) => (value === 'yes' ? locate() : undefined))
    .catch(() => undefined);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useDeviceLocation() {
  const { origin, status } = React.useSyncExternalStore(subscribe, () => state, () => state);
  React.useEffect(resume, []);
  return { origin, status, locate };
}
