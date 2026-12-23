import React from 'react';

/** The time, looked at again every so often, so that "25 min ago" does not stand still. */
export function useNow(everyMs = 60_000): number {
  const [nowMs, setNowMs] = React.useState(() => Date.now());
  React.useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), everyMs);
    return () => clearInterval(timer);
  }, [everyMs]);
  return nowMs;
}
