import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
  type Timestamp,
} from 'firebase/firestore';

import { db } from '../firebase/firebase';
import type { Platform, UsageShard } from '../shared';
import type { CrashReport, StaffStats } from '../types/analytics';
import type { ModerationReport, StaffDecision } from '../types/report';

const QUEUE_PAGE = 50;
const DECISIONS_PAGE = 30;
/** 14 days in at most 4 documents each. */
const USAGE_PAGE = 80;
const CRASH_PAGE = 5;

/** Open reports, urgent ones first, then the ones that have waited longest. */
export function subscribeToOpenReports(
  onReports: (reports: ModerationReport[]) => void,
  onError?: (error: Error) => void
) {
  return onSnapshot(
    query(
      collection(db, 'reports'),
      where('status', '==', 'open'),
      orderBy('severity', 'asc'),
      orderBy('createdAt', 'asc'),
      limit(QUEUE_PAGE)
    ),
    (snapshot) =>
      onReports(
        snapshot.docs.map((entry) => {
          const data = entry.data();
          return {
            ...(data as Omit<ModerationReport, 'id' | 'createdAt'>),
            id: entry.id,
            createdAt: (data.createdAt as Timestamp).toMillis(),
          };
        })
      ),
    onError
  );
}

/** What staff decided, newest first. */
export function subscribeToDecisions(onDecisions: (decisions: StaffDecision[]) => void, onError?: (error: Error) => void) {
  return onSnapshot(
    query(collection(db, 'moderationActions'), orderBy('createdAt', 'desc'), limit(DECISIONS_PAGE)),
    (snapshot) =>
      onDecisions(
        snapshot.docs.map((entry) => {
          const data = entry.data();
          return { ...(data as Omit<StaffDecision, 'id' | 'createdAt'>), id: entry.id, createdAt: (data.createdAt as Timestamp).toMillis() };
        })
      ),
    onError
  );
}

/** The totals of one night: `current`, or a day such as 2026-12-09. */
export async function getStaffStats(night: string): Promise<StaffStats | null> {
  const data = (await getDoc(doc(db, 'stats', night))).data();
  return data
    ? { ...(data as Omit<StaffStats, 'generatedAt'>), generatedAt: (data.generatedAt as Timestamp).toMillis() }
    : null;
}

/** The counters since a day, such as 2026-12-09. */
export async function getUsage(sinceDay: string): Promise<UsageShard[]> {
  const found = await getDocs(query(collection(db, 'usage'), where('day', '>=', sinceDay), orderBy('day', 'asc'), limit(USAGE_PAGE)));
  return found.docs.map((entry) => entry.data() as UsageShard);
}

/** The mistakes that happened most recently. */
export async function getCrashes(): Promise<CrashReport[]> {
  const found = await getDocs(query(collection(db, 'crashes'), orderBy('lastSeenAt', 'desc'), limit(CRASH_PAGE)));
  return found.docs.map((entry) => {
    const data = entry.data();
    return {
      id: entry.id,
      platform: data.platform as Platform,
      screen: data.screen as string,
      message: data.message as string,
      stack: data.stack as string,
      releases: data.releases as string[],
      count: data.count as number,
      lastSeenAt: (data.lastSeenAt as Timestamp).toMillis(),
    };
  });
}
