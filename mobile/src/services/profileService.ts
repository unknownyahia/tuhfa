import { ApiError, callApi } from '../repositories/apiClient';
import { subscribeToProfileById, updateLanguage } from '../repositories/profileRepository';
import type { ApiRequest } from '../shared';
import type { AppLanguage, AppProfile } from '../types/profile';

export function observeCurrentUserProfile(
  { user }: { user: { id: string } | null },
  onProfile: (profile: AppProfile) => void,
  onError?: (error: Error) => void
) {
  if (!user) {
    return () => undefined;
  }
  return subscribeToProfileById(user.id, (profile) => profile && onProfile(profile), onError);
}

type ProfileChanges = Pick<ApiRequest<'updateProfile'>, 'username' | 'bio' | 'privacyMode' | 'leaderboardOptIn'> & { language?: AppLanguage };

/** What other people can see is checked by the backend. The language is written directly. */
export async function saveCurrentUserProfile({ userId, language, ...visible }: ProfileChanges & { userId: string | null | undefined }) {
  if (!userId) {
    throw new ApiError('sign_in_required');
  }

  const changed = Object.values(visible).some((value) => value !== undefined);
  const account = changed ? (await callApi('updateProfile', visible)).account : null;
  if (language) {
    await updateLanguage(userId, language);
  }
  return account;
}
