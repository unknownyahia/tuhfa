import Geolocation from 'react-native-geolocation-service';
import { PermissionsAndroid, Platform } from 'react-native';

type LocationPermissionResult = {
  status: 'granted' | 'denied';
};

type Coordinates = {
  latitude: number;
  longitude: number;
};

export async function requestForegroundLocationPermission(): Promise<LocationPermissionResult> {
  if (Platform.OS === 'ios') {
    const status = await Geolocation.requestAuthorization('whenInUse');

    return {
      status: status === 'granted' ? 'granted' : 'denied',
    };
  }

  if (Platform.OS !== 'android') {
    return { status: 'granted' };
  }

  // Android wants to be asked for both at once, and people may give only the approximate one. It is enough here.
  const { ACCESS_COARSE_LOCATION, ACCESS_FINE_LOCATION } = PermissionsAndroid.PERMISSIONS;
  const answers = await PermissionsAndroid.requestMultiple([ACCESS_FINE_LOCATION, ACCESS_COARSE_LOCATION]);

  return {
    status: Object.values(answers).includes(PermissionsAndroid.RESULTS.GRANTED) ? 'granted' : 'denied',
  };
}

export async function getCurrentCoordinates(): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    Geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (error) => {
        reject(new Error(error?.message || 'Unable to fetch your location.'));
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 10000,
        forceRequestLocation: true,
        showLocationDialog: true,
      }
    );
  });
}

