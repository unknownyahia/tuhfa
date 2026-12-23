import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useLocalization } from '../../context/LocalizationContext';
import { useCopy } from '../../i18n/copy';
import { savePublicConfig } from '../../services/organizationService';
import { AREAS, LIMITS, type PublicConfig } from '../../shared';
import { Button } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { Toggle } from '../../ui/Choice';
import { Field } from '../../ui/Field';
import { toast } from '../../ui/messages';
import { Row } from '../../ui/Row';
import { SectionTitle } from '../../ui/SectionTitle';
import { T } from '../../ui/T';
import { getFailureMessage } from '../../utils/failureMessage';
import { usePublicConfig } from '../config/PublicConfigContext';

type Flag = keyof PublicConfig['flags'];
const FLAGS: Flag[] = ['posting', 'comments', 'events', 'photos', 'summaries', 'leaderboard', 'xp', 'usage'];

/** Turns parts of the product on or off for everyone. Admins only. */
export function SwitchesForm() {
  const c = useCopy();
  const { language } = useLocalization();
  const live = usePublicConfig();
  const [changes, setChanges] = React.useState<Partial<PublicConfig['flags']>>({});
  const [areaIds, setAreaIds] = React.useState<string[] | null>(null);
  const [oldest, setOldest] = React.useState<string | null>(null);
  const [reason, setReason] = React.useState('');
  const [isBusy, setIsBusy] = React.useState(false);

  const chosen = areaIds ?? live.launchAreaIds;
  const changed = FLAGS.filter((flag) => changes[flag] !== undefined && changes[flag] !== live.flags[flag]);
  const changesOldest = oldest !== null && oldest.trim() !== (live.oldestRelease ?? '');
  const hasChanges = changed.length > 0 || areaIds !== null || changesOldest;

  const save = async () => {
    setIsBusy(true);
    try {
      await savePublicConfig({
        flags: Object.fromEntries(changed.map((flag) => [flag, changes[flag]])),
        ...(areaIds ? { launchAreaIds: areaIds } : {}),
        ...(changesOldest ? { oldestRelease: oldest.trim() || null } : {}),
        reason: reason.trim(),
      });
      toast(c('common.saved'));
      setChanges({});
      setAreaIds(null);
      setOldest(null);
      setReason('');
    } catch (error) {
      toast(getFailureMessage(error, language), 'bad');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <View style={styles.form}>
      <SectionTitle>{c('staff.switches')}</SectionTitle>
      <T tone="ink3">{c('staff.switchesHint')}</T>
      <View>
        {FLAGS.map((flag, index) => (
          <Row
            key={flag}
            label={c(`staff.flag.${flag}`)}
            isLast={index === FLAGS.length - 1}
            end={<Toggle label={c(`staff.flag.${flag}`)} value={changes[flag] ?? live.flags[flag]} onChange={(value) => setChanges({ ...changes, [flag]: value })} />}
          />
        ))}
      </View>
      <View style={styles.areas}>
        <T kind="label">{c('staff.launchAreas')}</T>
        <T kind="caption" tone="ink3">
          {c('staff.launchAreasHint')}
        </T>
        <View style={styles.chips}>
          {AREAS.map((area) => {
            const isOn = chosen.includes(area.id);
            return (
              <Chip
                key={area.id}
                label={area.name[language]}
                isOn={isOn}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isOn }}
                onPress={() => setAreaIds(isOn ? chosen.filter((id) => id !== area.id) : [...chosen, area.id])}
              />
            );
          })}
        </View>
      </View>
      <View style={styles.areas}>
        <Field label={c('staff.oldestRelease')} dir="ltr" value={oldest ?? live.oldestRelease ?? ''} onChangeText={setOldest} maxLength={14} autoCorrect={false} />
        <T kind="caption" tone="ink3">
          {c('staff.oldestReleaseHint')}
        </T>
      </View>
      {hasChanges ? (
        <>
          <Field label={c('staff.why')} value={reason} onChangeText={setReason} maxLength={LIMITS.moderationReason} />
          <Button label={c('common.save')} loading={isBusy} disabled={reason.trim().length < 3} onPress={() => void save()} />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 12 },
  areas: { gap: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 6 },
});
