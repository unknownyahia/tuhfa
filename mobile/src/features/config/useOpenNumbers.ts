import React from 'react';
import { doc, getDoc, type Timestamp } from 'firebase/firestore';

import { db } from '../../firebase/firebase';
import type { OpenNumbers } from '../../shared';

/** config/numbers, counted every night. Null until it is there. */
export function useOpenNumbers(): OpenNumbers<Timestamp> | null {
  const [numbers, setNumbers] = React.useState<OpenNumbers<Timestamp> | null>(null);
  React.useEffect(() => {
    getDoc(doc(db, 'config', 'numbers'))
      .then((snapshot) => setNumbers((snapshot.data() as OpenNumbers<Timestamp> | undefined) ?? null))
      .catch(() => undefined);
  }, []);
  return numbers;
}
