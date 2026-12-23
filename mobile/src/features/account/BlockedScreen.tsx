import React from 'react';

import { useAuth } from '../../context/AuthContext';
import { useLocalization } from '../../context/LocalizationContext';
import { useCopy } from '../../i18n/copy';
import { observeBlockedPeople, setPersonBlocked, type BlockedPerson } from '../../services/blockService';
import { TextButton } from '../../ui/Button';
import { toast } from '../../ui/messages';
import { Page } from '../../ui/Page';
import { Row } from '../../ui/Row';
import { T } from '../../ui/T';
import { getFailureMessage } from '../../utils/failureMessage';

export function BlockedScreen() {
  const c = useCopy();
  const { user } = useAuth();
  const { language } = useLocalization();
  const [people, setPeople] = React.useState<BlockedPerson[]>([]);
  React.useEffect(() => observeBlockedPeople(user?.id, setPeople), [user?.id]);

  const unblock = (person: BlockedPerson) => setPersonBlocked(person.userId, false).catch((error) => toast(getFailureMessage(error, language), 'bad'));

  return (
    <Page title={c('settings.blocked')}>
      {people.length === 0 ? (
        <T kind="lead" tone="ink2">
          {c('settings.blockedNone')}
        </T>
      ) : null}
      {people.map((person, index) => {
        const name = person.username ?? c('common.member');
        return (
          <Row
            key={person.userId}
            label={name}
            isLast={index === people.length - 1}
            end={<TextButton label={c('settings.unblock')} accessibilityLabel={c('settings.unblockName', { name })} onPress={() => void unblock(person)} />}
          />
        );
      })}
    </Page>
  );
}
