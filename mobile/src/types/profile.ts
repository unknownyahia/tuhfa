import type { UserRole } from './user';

export type AppLanguage = 'en' | 'ar';

/** The private account document. Only its owner and an admin can read it. */
export type AppProfile = {
  id: string;
  email: string | null;
  role: UserRole;
  xp: number;
  username: string;
  bio: string;
  language: AppLanguage;
  privacyMode: boolean;
  leaderboardOptIn: boolean;
};
