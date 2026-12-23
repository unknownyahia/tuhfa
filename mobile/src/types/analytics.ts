import type { Platform } from '../shared';

/** stats/current, written every night by the backend. */
export type StaffStats = {
  users: number;
  organizations: number;
  posts: number;
  events: number;
  places: number;
  openReports: number;
  comments: number;
  likes: number;
  generatedAt: number;
};

/** One mistake in the app, however often it happened. */
export type CrashReport = {
  id: string;
  platform: Platform;
  screen: string;
  message: string;
  stack: string;
  /** Oldest first. */
  releases: string[];
  count: number;
  lastSeenAt: number;
};
