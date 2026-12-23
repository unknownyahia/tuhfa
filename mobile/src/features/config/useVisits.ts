import React from 'react';

import { useAuth } from '../../context/AuthContext';
import { useLocalization } from '../../context/LocalizationContext';
import { setCounting, watchVisits } from '../../services/visitService';
import { watchCrashes } from '../../services/watchCrashes';
import { useFlags } from './PublicConfigContext';

/** Runs once, for as long as the app is open. The team's own visits are left out. */
export function useVisits() {
  const { account, isInitializing } = useAuth();
  const { language } = useLocalization();
  const { usage } = useFlags();
  const isStaff = account?.role === 'moderator' || account?.role === 'admin';

  React.useEffect(() => {
    if (!isInitializing) {
      setCounting({ isOn: usage && !isStaff, language });
    }
  }, [isInitializing, isStaff, language, usage]);
  React.useEffect(watchVisits, []);
  React.useEffect(watchCrashes, []);
}
