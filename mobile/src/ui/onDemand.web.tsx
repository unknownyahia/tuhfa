import React from 'react';

import { Splash } from './States';

const RELOADED_AT = 'reloaded-for-new-version';

/**
 * A component that is downloaded the first time it is shown.
 *
 * After a new version goes live, a page that has been open for a while asks for a file that no
 * longer exists. Loading the page again gets the new version, once a minute at most.
 */
export function onDemand<Props extends object>(load: () => Promise<React.ComponentType<Props>>, waiting: React.ReactNode = <Splash />) {
  const Part = React.lazy(async () => {
    try {
      return { default: await load() };
    } catch (error) {
      if (navigator.onLine && Date.now() - Number(sessionStorage.getItem(RELOADED_AT)) > 60_000) {
        sessionStorage.setItem(RELOADED_AT, String(Date.now()));
        window.location.reload();
        return new Promise<never>(() => {});
      }
      throw error;
    }
  });
  return function OnDemand(props: Props) {
    return (
      <React.Suspense fallback={waiting}>
        <Part {...(props as Props & React.JSX.IntrinsicAttributes)} />
      </React.Suspense>
    );
  };
}
