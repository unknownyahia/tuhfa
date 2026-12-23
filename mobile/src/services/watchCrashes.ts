import { keepCrash, reportFault, sendKeptCrash } from './crashService';

type Handler = (error: unknown, isFatal?: boolean) => void;
type ErrorUtilsType = { getGlobalHandler: () => Handler; setGlobalHandler: (handler: Handler) => void };

const TIME_TO_WRITE_MS = 800;

/** Mistakes outside the pages, where CrashGuard cannot see them. Browsers: watchCrashes.web.ts. */
export function watchCrashes(): () => void {
  void sendKeptCrash().catch(() => undefined);
  const { ErrorUtils } = globalThis as unknown as { ErrorUtils?: ErrorUtilsType };
  if (__DEV__ || !ErrorUtils) {
    return () => undefined;
  }

  const handleAsBefore = ErrorUtils.getGlobalHandler();
  ErrorUtils.setGlobalHandler((error, isFatal) => {
    if (!isFatal) {
      reportFault(error);
      handleAsBefore(error, isFatal);
      return;
    }
    // The app closes as soon as the old handler runs, so the report is written down first.
    const outOfTime = new Promise<void>((resolve) => {
      setTimeout(resolve, TIME_TO_WRITE_MS);
    });
    void Promise.race([keepCrash(error).catch(() => undefined), outOfTime]).then(() => handleAsBefore(error, isFatal));
  });
  return () => ErrorUtils.setGlobalHandler(handleAsBefore);
}
