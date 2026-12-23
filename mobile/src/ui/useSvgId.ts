import React from 'react';

/**
 * A name for a gradient that nothing else on the page has. Two drawings with one name share the
 * first gradient, and a browser paints nothing when that one is on a hidden screen.
 */
export function useSvgId() {
  return `svg${React.useId().replace(/\W/g, '')}`;
}
