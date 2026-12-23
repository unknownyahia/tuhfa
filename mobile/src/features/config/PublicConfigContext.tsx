import React from 'react';
import { doc, onSnapshot } from 'firebase/firestore';

import { db } from '../../firebase/firebase';
import { AREAS, DEFAULT_PUBLIC_CONFIG, type Area, type PublicConfig } from '../../shared';

const PublicConfigContext = React.createContext<PublicConfig>(DEFAULT_PUBLIC_CONFIG);

/**
 * config/public: what an admin has turned on or off, without a new release. The backend checks the
 * same switches, so a stale copy here can only show a button that then says it is paused.
 */
export function PublicConfigProvider({ children }: React.PropsWithChildren) {
  const [config, setConfig] = React.useState(DEFAULT_PUBLIC_CONFIG);

  React.useEffect(
    () =>
      onSnapshot(
        doc(db, 'config', 'public'),
        (snapshot) => {
          const stored = snapshot.data() as Partial<PublicConfig> | undefined;
          setConfig({ ...DEFAULT_PUBLIC_CONFIG, ...stored, flags: { ...DEFAULT_PUBLIC_CONFIG.flags, ...stored?.flags } });
        },
        () => undefined
      ),
    []
  );

  return <PublicConfigContext.Provider value={config}>{children}</PublicConfigContext.Provider>;
}

export function usePublicConfig(): PublicConfig {
  return React.useContext(PublicConfigContext);
}

export function useFlags(): PublicConfig['flags'] {
  return usePublicConfig().flags;
}

/** What people can choose from. A launch can start with a few areas that have something in them. */
export function useLaunchAreas(): readonly Area[] {
  const { launchAreaIds } = usePublicConfig();
  return launchAreaIds.length > 0 ? AREAS.filter((area) => launchAreaIds.includes(area.id)) : AREAS;
}
