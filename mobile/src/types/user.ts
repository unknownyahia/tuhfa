export type { AccountRole as UserRole } from '../shared';

export type AppUserIdentity = {
  id: string;
  email: string | null;
  emailVerified: boolean;
  /** The public name. Empty until the account is ready. Never the email address. */
  displayInfo: string;
};
