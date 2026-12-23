import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getFunctions } from 'firebase/functions';

import { env } from '../config/env';
import { connectEmulators } from './emulators';

const app = getApps().length > 0 ? getApp() : initializeApp(env.firebase);

function createAuth() {
  try {
    return initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch {
    return getAuth(app);
  }
}

export const auth = createAuth();
export const db = getFirestore(app);
export const functions = getFunctions(app, env.functionsRegion);
// Firebase asks `new URL` whether the region is an address. In browsers it is not. React Native's own URL takes any
// word for one, and then every call goes to a place that does not exist. So both answers are given here.
functions.region = env.functionsRegion;
functions.customDomain = null;

// The Android emulator reaches the computer it runs on through this fixed address.
const isAndroidLoopback = Platform.OS === 'android' && env.emulatorHost === '127.0.0.1';
export const emulatorHost = isAndroidLoopback ? '10.0.2.2' : env.emulatorHost;
connectEmulators({ auth, db, functions }, emulatorHost);
