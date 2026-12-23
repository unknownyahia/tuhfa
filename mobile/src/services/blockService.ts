import { callApi } from '../repositories/apiClient';
import { subscribeToBlocks, type BlockedPerson } from '../repositories/blockRepository';

export type { BlockedPerson };

export async function setPersonBlocked(userId: string, blocked: boolean) {
  return callApi('setBlock', { userId, blocked });
}

export function observeBlockedPeople(
  userId: string | null | undefined,
  onPeople: (people: BlockedPerson[]) => void,
  onError?: (error: Error) => void
) {
  if (!userId) {
    onPeople([]);
    return () => undefined;
  }
  return subscribeToBlocks(userId, onPeople, onError);
}
