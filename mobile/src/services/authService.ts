import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from 'firebase/auth';

import type { CopyKey } from '../i18n/copy';
import { COPY } from '../i18n/copy';
import { getCurrentLanguage } from '../i18n';
import type { AppLanguage } from '../types/profile';
import {
  getCurrentEmail,
  loginWithEmail,
  logoutCurrentUser,
  reauthenticateWithPassword,
  registerWithEmail,
  reloadCurrentUser,
  resendVerificationEmail,
  sendPasswordReset,
  subscribeToAuthState,
} from '../repositories/authRepository';
import { ApiError, callApi } from '../repositories/apiClient';
import { CURRENT_TERMS_VERSION, SCHEMA_VERSION, type AccountView } from '../shared';
import { getFailureMessage } from '../utils/failureMessage';

export type SessionUser = { id: string; email: string | null; emailVerified: boolean };

type Credentials = { email: string; password: string };

const AUTH_ERRORS: ReadonlyArray<readonly [string, CopyKey]> = [
  ['invalid-credential', 'auth.wrongPassword'],
  ['wrong-password', 'auth.wrongPassword'],
  ['user-not-found', 'auth.wrongPassword'],
  ['email-already-in-use', 'auth.emailInUse'],
  ['weak-password', 'auth.weakPassword'],
  ['invalid-email', 'auth.badEmail'],
  ['too-many-requests', 'auth.tooMany'],
];

export function getAuthErrorMessage(error: unknown, language: AppLanguage): string {
  const code = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
  if (code.includes('network-request-failed')) {
    return getFailureMessage(new ApiError('offline'), language);
  }
  const known = AUTH_ERRORS.find(([part]) => code.includes(part));
  return known ? COPY[known[1]][language] : getFailureMessage(error, language);
}

function toSessionUser(user: User | null): SessionUser | null {
  return user && { id: user.uid, email: user.email, emailVerified: user.emailVerified };
}

export function observeAuthState(onChange: (user: SessionUser | null) => void) {
  return subscribeToAuthState((user) => onChange(toSessionUser(user)));
}

/**
 * The chosen name and the accepted terms, kept on the device until the backend has them. The
 * app may be closed, or lose its connection, right after the password was accepted.
 */
type Registration = { email: string; username?: string };
const REGISTRATION_KEY = 'app.registration';

async function loadRegistration(): Promise<Registration | null> {
  try {
    const stored = JSON.parse((await AsyncStorage.getItem(REGISTRATION_KEY)) ?? 'null') as Registration | null;
    return stored?.email.toLowerCase() === getCurrentEmail()?.toLowerCase() ? stored : null;
  } catch {
    return null;
  }
}

/** Creates or completes the account document. AuthContext calls it after every sign-in. */
export async function prepareAccount(): Promise<AccountView> {
  const registration = await loadRegistration();
  const request = {
    language: getCurrentLanguage(),
    ...(registration ? { acceptTermsVersion: CURRENT_TERMS_VERSION } : {}),
  };
  const name = registration?.username;
  const { account } = await callApi('bootstrapAccount', name ? { ...request, username: name } : request).catch((error) => {
    // A name the backend refuses must not lock the person out. They get a neutral one and can change it.
    if (error instanceof ApiError && error.field === 'username') {
      return callApi('bootstrapAccount', request);
    }
    throw error;
  });
  if (registration) {
    await AsyncStorage.removeItem(REGISTRATION_KEY).catch(() => undefined);
  }
  return account;
}

/**
 * What this person may do, as the backend last said. With it the app is ready before the backend has answered, and
 * without a connection too: their draft is there, and not a page that waits. The backend checks everything again.
 */
const ACCOUNT_KEY = `app.account.${SCHEMA_VERSION}`;

export async function loadKeptAccount(userId: string): Promise<AccountView | null> {
  try {
    const kept = JSON.parse((await AsyncStorage.getItem(ACCOUNT_KEY)) ?? 'null') as AccountView | null;
    return kept?.userId === userId ? kept : null;
  } catch {
    return null;
  }
}

/** `null` forgets it: whoever signs out leaves nothing of it on the device. */
export async function keepAccount(account: AccountView | null) {
  await (account ? AsyncStorage.setItem(ACCOUNT_KEY, JSON.stringify(account)) : AsyncStorage.removeItem(ACCOUNT_KEY)).catch(() => undefined);
}

/** Only call this after the person ticked the terms box. */
export async function registerUser({ email, password, username }: Credentials & { username?: string }) {
  const registration: Registration = { email: email.trim(), username: username?.trim() || undefined };
  await AsyncStorage.setItem(REGISTRATION_KEY, JSON.stringify(registration)).catch(() => undefined);
  await registerWithEmail(registration.email, password);
  // A lost email is not a failed registration: the app offers to send it again.
  await resendVerificationEmail().catch(() => undefined);
}

export async function loginUser({ email, password }: Credentials) {
  await loginWithEmail(email.trim(), password);
}

/** Says nothing about whether the account exists. */
export async function requestPasswordReset(email: string) {
  await sendPasswordReset(email.trim()).catch((error: { code?: string }) => {
    if (!error.code?.includes('user-not-found')) {
      throw error;
    }
  });
}

export { resendVerificationEmail };

/** After the person opened the link. Refreshes the token, which is what the backend checks. */
export async function checkEmailVerified(): Promise<boolean> {
  return (await reloadCurrentUser())?.emailVerified === true;
}

export async function acceptTerms(): Promise<AccountView> {
  return (await callApi('updateProfile', { acceptTermsVersion: CURRENT_TERMS_VERSION })).account;
}

export async function logoutUser() {
  return logoutCurrentUser();
}

/** The backend refuses unless the password was entered in the last ten minutes. */
export async function deleteAccount(password: string) {
  await reauthenticateWithPassword(password);
  await callApi('requestAccountDeletion', {});
  await logoutCurrentUser();
}

export async function exportAccountData(): Promise<string> {
  return (await callApi('exportMyData', {})).json;
}
