import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useLocalization } from '../../context/LocalizationContext';
import { useCopy } from '../../i18n/copy';
import { saveRole } from '../../services/organizationService';
import { LIMITS, type ApiRequest } from '../../shared';
import { Button } from '../../ui/Button';
import { RadioList } from '../../ui/Choice';
import { Field } from '../../ui/Field';
import { toast } from '../../ui/messages';
import { SectionTitle } from '../../ui/SectionTitle';
import { T } from '../../ui/T';
import { getFailureMessage } from '../../utils/failureMessage';

type Role = ApiRequest<'setUserRole'>['role'];
const ROLES: Role[] = ['user', 'moderator', 'admin'];

/** Who may review reports and who may change this page. Admins only, and never their own role. */
export function TeamForm() {
  const c = useCopy();
  const { language } = useLocalization();
  const [email, setEmail] = React.useState('');
  const [role, setRole] = React.useState<Role>('moderator');
  const [reason, setReason] = React.useState('');
  const [isBusy, setIsBusy] = React.useState(false);

  const save = async () => {
    setIsBusy(true);
    try {
      await saveRole({ email: email.trim(), role, reason: reason.trim() });
      toast(c('common.saved'));
      setEmail('');
      setReason('');
    } catch (error) {
      toast(getFailureMessage(error, language), 'bad');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <View style={styles.form}>
      <SectionTitle>{c('staff.team')}</SectionTitle>
      <T tone="ink3">{c('staff.teamHint')}</T>
      <Field label={c('staff.email')} icon="mail" dir="ltr" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} inputMode="email" />
      <View>
        <T kind="label">{c('staff.role')}</T>
        <RadioList label={c('staff.role')} options={ROLES.map((id) => ({ id, label: c(`role.${id}`) }))} value={role} onChange={setRole} />
      </View>
      <Field label={c('staff.why')} value={reason} onChangeText={setReason} maxLength={LIMITS.moderationReason} />
      <Button label={c('common.save')} tone="quiet" loading={isBusy} disabled={!email.trim() || reason.trim().length < 3} onPress={() => void save()} />
    </View>
  );
}

const styles = StyleSheet.create({ form: { gap: 16 } });
