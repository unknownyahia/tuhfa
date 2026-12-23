import { reportFault } from './crashService';

/** Mistakes outside the pages. A script of a browser extension has no error to look at and is left out. */
export function watchCrashes(): () => void {
  const onError = ({ error }: ErrorEvent) => {
    if (error instanceof Error) reportFault(error);
  };
  const onRejection = ({ reason }: PromiseRejectionEvent) => {
    // A lost connection is not a mistake.
    if (reason instanceof Error && navigator.onLine && reason.name !== 'AbortError') reportFault(reason);
  };
  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onRejection);
  return () => {
    window.removeEventListener('error', onError);
    window.removeEventListener('unhandledrejection', onRejection);
  };
}
