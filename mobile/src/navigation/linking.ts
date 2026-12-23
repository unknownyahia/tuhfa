import { Platform } from 'react-native';
import { findFocusedRoute, getPathFromState, getStateFromPath, type LinkingOptions } from '@react-navigation/native';

import { env } from '../config/env';
import { BRAND, type ItemKind } from '../shared';
import { FOLDER } from './folder';
import type { ExploreParams, RootStackParamList } from './types';

const COLLECTION_BY_KIND: Record<ItemKind, string> = {
  place: 'places',
  update: 'updates',
  event: 'events',
};

export const PATHS = {
  landing: '/',
  home: '/home',
  explore: '/explore',
  post: '/post',
  profile: '/profile',
  settings: '/settings',
  howItWorks: '/how-it-works',
  signIn: '/sign-in',
  register: '/register',
  terms: '/legal/terms.html',
  privacy: '/legal/privacy.html',
} as const;

export function itemPath(kind: ItemKind, itemId: string) {
  return `/${COLLECTION_BY_KIND[kind]}/${itemId}`;
}

/** The same for what lists, saved items and notifications hold, such as event_abc. */
export function publicPath(publicId: string) {
  const cut = publicId.indexOf('_');
  return itemPath(publicId.slice(0, cut) as ItemKind, publicId.slice(cut + 1));
}

export function explorePath(params: ExploreParams) {
  const query = Object.entries(params)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`)
    .join('&');
  return query ? `${PATHS.explore}?${query}` : PATHS.explore;
}

/** The address people share. The same address opens the app once universal links are set up (C-07). */
export function itemUrl(kind: ItemKind, itemId: string) {
  return `${env.webOrigin}${itemPath(kind, itemId)}`;
}

export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: [env.webOrigin, `${BRAND.scheme}://`],
  // Every other page starts with Home underneath it. The landing page would load all of Home for nothing.
  getStateFromPath: (address, options) => {
    const path = address.startsWith(FOLDER) ? address.slice(FOLDER.length) : address;
    if (Platform.OS === 'web' && /^\/?(\?|$)/.test(path)) {
      return { routes: [{ name: 'Landing' }] };
    }
    const state = getStateFromPath(path, options);
    // The page that opens remembers its address, and the browser shows that one.
    const route = state && (findFocusedRoute(state) as { path?: string } | undefined);
    if (route?.path) {
      route.path = FOLDER + route.path;
    }
    return state;
  },
  getPathFromState: (state, options) => FOLDER + getPathFromState(state, options),
  config: {
    // Gives a shared link a way back into the app.
    initialRouteName: 'Main',
    screens: {
      Landing: '',
      Main: {
        screens: { Home: 'home', Explore: 'explore', Post: 'post', Profile: 'profile' },
      },
      Place: 'places/:id',
      Update: 'updates/:id',
      Event: 'events/:id',
      Settings: 'settings',
      Details: 'settings/details',
      Blocked: 'settings/blocked',
      DeleteAccount: 'settings/delete',
      Help: 'help',
      HowItWorks: 'how-it-works',
      Organizer: 'organizer',
      Staff: 'staff',
      Login: 'sign-in',
      Register: 'register',
      NotFound: '*',
    },
  },
};
