import type { ApiResponse } from '../shared';

export type LeaderboardEntry = ApiResponse<'getLeaderboard'>['entries'][number];
