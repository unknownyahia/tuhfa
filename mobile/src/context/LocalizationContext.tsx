import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import { Platform } from 'react-native';

import { getDeviceLanguage, getDirection, isLanguage, LANGUAGE_KEY, setCurrentLanguage, type Direction } from '../i18n';
import { subscribeToProfileById } from '../repositories/profileRepository';
import { useAuth } from './AuthContext';
import type { AppLanguage } from '../types/profile';

type LocalizationContextValue = {
  language: AppLanguage;
  direction: Direction;
  setLanguagePreference: (language: AppLanguage) => Promise<void>;
};

const LocalizationContext = React.createContext<LocalizationContextValue | undefined>(
  undefined
);

export function LocalizationProvider({
  children,
}: React.PropsWithChildren) {
  const { user } = useAuth();
  const [language, setLanguage] = React.useState<AppLanguage>(getDeviceLanguage);
  const [hasStoredPreference, setHasStoredPreference] = React.useState(false);
  const [isStorageHydrated, setIsStorageHydrated] = React.useState(false);

  React.useEffect(() => {
    let isMounted = true;

    AsyncStorage.getItem(LANGUAGE_KEY)
      .then(storedLanguage => {
        if (!isMounted) {
          return;
        }

        if (isLanguage(storedLanguage)) {
          setHasStoredPreference(true);
          setLanguage(storedLanguage);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (isMounted) {
          setIsStorageHydrated(true);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  React.useEffect(() => {
    setCurrentLanguage(language);
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      // Screen readers choose their voice, and browsers their hyphenation and layout, from these.
      document.documentElement.lang = language;
      document.documentElement.dir = getDirection(language);
    }
    if (isStorageHydrated && hasStoredPreference) {
      AsyncStorage.setItem(LANGUAGE_KEY, language).catch(() => undefined);
    }
  }, [hasStoredPreference, isStorageHydrated, language]);

  React.useEffect(() => {
    if (!isStorageHydrated || !user?.id) {
      return undefined;
    }

    return subscribeToProfileById(
      user.id,
      profile => {
        if (profile && !hasStoredPreference) {
          setLanguage(profile.language);
        }
      },
      () => undefined
    );
  }, [hasStoredPreference, isStorageHydrated, user?.id]);

  const setLanguagePreference = React.useCallback(async (nextLanguage: AppLanguage) => {
    setHasStoredPreference(true);
    setLanguage(nextLanguage);
    await AsyncStorage.setItem(LANGUAGE_KEY, nextLanguage);
  }, []);

  const value = React.useMemo<LocalizationContextValue>(
    () => ({
      language,
      direction: getDirection(language),
      setLanguagePreference,
    }),
    [language, setLanguagePreference]
  );

  return (
    <LocalizationContext.Provider value={value}>
      {children}
    </LocalizationContext.Provider>
  );
}

export function useLocalization() {
  const context = React.useContext(LocalizationContext);

  if (!context) {
    throw new Error('useLocalization must be used within a LocalizationProvider');
  }

  return context;
}
