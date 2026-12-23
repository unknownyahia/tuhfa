import { callApi } from '../repositories/apiClient';

export async function loadLeaderboard(limit = 10) {
  return (await callApi('getLeaderboard', { limit })).entries;
}
