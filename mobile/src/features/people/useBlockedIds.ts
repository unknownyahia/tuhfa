import React from 'react';

import { useAuth } from '../../context/AuthContext';
import { observeBlockedPeople } from '../../services/blockService';

/** Accounts this person blocked. Their updates and comments are left out everywhere. */
export function useBlockedIds(): ReadonlySet<string> {
  const { user } = useAuth();
  const [ids, setIds] = React.useState<ReadonlySet<string>>(() => new Set());
  React.useEffect(
    () => observeBlockedPeople(user?.id, (people) => setIds(new Set(people.map((person) => person.userId)))),
    [user?.id]
  );
  return ids;
}
