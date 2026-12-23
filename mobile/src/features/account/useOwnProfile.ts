import React from 'react';

import { useAuth } from '../../context/AuthContext';
import { useLocalization } from '../../context/LocalizationContext';
import { observeCurrentUserProfile, saveCurrentUserProfile } from '../../services/profileService';
import type { AppProfile } from '../../types/profile';
import { toast } from '../../ui/messages';
import { getFailureMessage } from '../../utils/failureMessage';

type Changes = Omit<Parameters<typeof saveCurrentUserProfile>[0], 'userId'>;

/** This person's own account document, live, and the one way to change it. */
export function useOwnProfile() {
  const { user, accountState, setAccount } = useAuth();
  const { language } = useLocalization();
  const [profile, setProfile] = React.useState<AppProfile | null>(null);

  // A new account only has a document once it is ready, so `accountState` starts this again.
  React.useEffect(() => {
    setProfile(null);
    return observeCurrentUserProfile({ user }, setProfile, () => undefined);
    // `user` is a new object after every change to the account. Its id is what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountState, user?.id]);

  const save = async (changes: Changes): Promise<boolean> => {
    try {
      const account = await saveCurrentUserProfile({ userId: user?.id, ...changes });
      if (account) {
        setAccount(account);
      }
      return true;
    } catch (error) {
      toast(getFailureMessage(error, language), 'bad');
      return false;
    }
  };

  return {
    profile,
    /** What other people see, or null while the name is hidden. */
    publicName: profile && !profile.privacyMode ? profile.username : null,
    save,
  };
}
