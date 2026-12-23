import { createNavigationContainerRef } from '@react-navigation/native';

import type { RootStackParamList } from './types';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

/** The kind of page that is open, such as "Place", and never which one. */
export function getScreenName(): string {
  return (navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : null) ?? 'Start';
}
