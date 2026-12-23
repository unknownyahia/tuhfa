import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { NavigatorScreenParams } from '@react-navigation/native';

import type { CategoryId, ItemKind, SortMode } from '../shared';

/** What Explore is showing. In browsers this is the address, so a search can be shared or reloaded. */
export type ExploreParams = {
  text?: string;
  categoryId?: CategoryId;
  areaId?: string;
  sort?: SortMode;
  view?: 'list' | 'map';
  /** Set by the search bars on other pages: open the keyboard right away. */
  focus?: boolean;
};

export type MainTabParamList = {
  Home: undefined;
  Explore: ExploreParams | undefined;
  /** `placeId` fills in the place, for "share an update from here". */
  Post: { placeId?: string } | undefined;
  Profile: undefined;
};

/** One stack for visitors and members, on every platform. */
export type RootStackParamList = {
  /** Web only. */
  Landing: undefined;
  Main: NavigatorScreenParams<MainTabParamList> | undefined;
  Place: { id: string };
  Update: { id: string };
  Event: { id: string };
  Settings: undefined;
  Details: undefined;
  Blocked: undefined;
  DeleteAccount: undefined;
  Help: undefined;
  HowItWorks: undefined;
  Organizer: undefined;
  Staff: undefined;
  Login: undefined;
  Register: undefined;
  /** Any other address. */
  NotFound: undefined;
};

export type RootNavigation = NativeStackNavigationProp<RootStackParamList>;

const SCREEN_BY_KIND = { place: 'Place', update: 'Update', event: 'Event' } as const;

/** `publicId` is what lists, saved items and notifications hold, for example event_abc. */
export function openItem(navigation: Pick<RootNavigation, 'navigate'>, publicId: string) {
  const cut = publicId.indexOf('_');
  const kind = publicId.slice(0, cut) as ItemKind;
  if (kind in SCREEN_BY_KIND) {
    navigation.navigate(SCREEN_BY_KIND[kind], { id: publicId.slice(cut + 1) });
  }
}
