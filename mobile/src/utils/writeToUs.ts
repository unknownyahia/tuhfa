import { Linking } from 'react-native';

import { env } from '../config/env';
import { say } from '../i18n/copy';
import type { AppLanguage } from '../types/profile';
import { toast } from '../ui/messages';

/** Opens the mail app, so that people see what they send. Without one it shows the address. */
export function writeToUs(language: AppLanguage, subject?: string) {
  const about = subject ? `?subject=${encodeURIComponent(subject)}` : '';
  void Linking.openURL(`mailto:${env.supportEmail}${about}`).catch(() => toast(say('help.writeTo', language, { email: env.supportEmail })));
}
