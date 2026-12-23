import generated from './env.generated.json';

export type AppEnvironment = {
  name: string;
  /** The version and the commit, such as 1.0.0+ab12cd3. Written by `npm run env`. */
  release: string;
  firebase: {
    apiKey: string;
    authDomain: string;
    projectId: string;
    storageBucket: string;
    messagingSenderId: string;
    appId: string;
  };
  functionsRegion: string;
  /** Set for the local emulators, null for a real project. */
  emulatorHost: string | null;
  /** Where shared links point. */
  webOrigin: string;
  /** The page in the App Store, known once the app is registered there. Google Play needs no address. */
  appStoreUrl: string | null;
  /** Shown in Settings and on the legal pages. Both stores ask for a working contact. */
  supportEmail: string;
  map: {
    /** Tile address for the website, including its key. Null draws Qatar's coast without a provider. */
    tileUrl: string | null;
    tileAttribution: string;
    /** Google Maps key for Android, also read by android/app/build.gradle. Null uses the same drawing. */
    androidKey: string | null;
  };
  /** reCAPTCHA Enterprise key that lets the website prove itself to App Check. Null leaves it out. */
  appCheckSiteKey: string | null;
};

/** Written by `npm run env -- <name>` from mobile/env/<name>.json. Not committed. */
export const env: AppEnvironment = generated;

export const EMULATOR_PORTS = { auth: 9099, firestore: 8080, functions: 5001, storage: 9199 } as const;
