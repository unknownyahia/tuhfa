import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useLocalization } from '../../context/LocalizationContext';
import { useCopy } from '../../i18n/copy';
import { saveOrganization } from '../../services/organizationService';
import { EVENT_SLOTS, LIMITS, type PlanLevel, type PlanStatus } from '../../shared';
import { Button } from '../../ui/Button';
import { RadioList } from '../../ui/Choice';
import { Field } from '../../ui/Field';
import { toast } from '../../ui/messages';
import { Notice } from '../../ui/Notice';
import { SectionTitle } from '../../ui/SectionTitle';
import { T } from '../../ui/T';
import { getFailureMessage } from '../../utils/failureMessage';

const LEVELS = Object.keys(EVENT_SLOTS) as PlanLevel[];
const STATUSES: PlanStatus[] = ['active', 'trial', 'inactive'];

/** Makes an account an organizer, or changes its plan. Admins only. */
export function OrganizationForm() {
  const c = useCopy();
  const { language } = useLocalization();
  const [email, setEmail] = React.useState('');
  const [name, setName] = React.useState('');
  const [planLevel, setPlanLevel] = React.useState<PlanLevel>('organization_basic');
  const [planStatus, setPlanStatus] = React.useState<PlanStatus>('trial');
  const [isBusy, setIsBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const save = async () => {
    setIsBusy(true);
    setError(null);
    try {
      await saveOrganization({ email: email.trim(), name: name.trim(), verified: true, planLevel, planStatus });
      toast(c('common.saved'));
      setEmail('');
      setName('');
    } catch (caught) {
      setError(getFailureMessage(caught, language));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <View style={styles.form}>
      <SectionTitle>{c('staff.organization')}</SectionTitle>
      <Field label={c('staff.ownerEmail')} icon="mail" dir="ltr" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} inputMode="email" />
      <Field label={c('staff.organizationName')} value={name} onChangeText={setName} maxLength={LIMITS.organizationName} />
      <View>
        <T kind="label">{c('staff.plan')}</T>
        <RadioList label={c('staff.plan')} options={LEVELS.map((id) => ({ id, label: c(`plan.${id}`) }))} value={planLevel} onChange={setPlanLevel} />
      </View>
      <View>
        <T kind="label">{c('staff.planStatus')}</T>
        <RadioList label={c('staff.planStatus')} options={STATUSES.map((id) => ({ id, label: c(`planStatus.${id}`) }))} value={planStatus} onChange={setPlanStatus} />
      </View>
      {error ? <Notice tone="bad">{error}</Notice> : null}
      <Button label={c('common.save')} tone="quiet" loading={isBusy} disabled={!email.trim() || name.trim().length < 2} onPress={() => void save()} />
    </View>
  );
}

const styles = StyleSheet.create({ form: { gap: 16 } });
