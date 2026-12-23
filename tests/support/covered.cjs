/**
 * Finds words nobody can read: something lies over them wherever the page is scrolled, or they are cut
 * off at the side. Also text boxes that nobody can see, and pages that are wider than the window. axe
 * looks for none of these.
 */

/** Runs in the page. */
function look() {
  const isHidden = (element) => {
    for (let part = element; part; part = part.parentElement) {
      const { clipPath, opacity, visibility } = getComputedStyle(part);
      // One pixel wide or cut away: written for screen readers alone.
      if (Number(opacity) === 0 || visibility === 'hidden' || clipPath !== 'none' || part.getBoundingClientRect().width <= 1) return true;
    }
    return element.closest('[aria-hidden=true]') !== null;
  };

  /** Where these words can be seen. Of a text that ends in "…", only the lines before that. */
  const placeOf = (words, element) => {
    const { left, right, top, bottom } = words.getBoundingClientRect();
    if (getComputedStyle(element).webkitLineClamp === 'none') return { left, right, top, bottom };
    const box = element.getBoundingClientRect();
    return { left: Math.max(left, box.left), right: Math.min(right, box.right), top: Math.max(top, box.top), bottom: Math.min(bottom, box.bottom) };
  };

  /** What lies on the start, the middle or the end of these words. */
  const whatCovers = (words, element) => {
    const { left, right, top, bottom } = placeOf(words, element);
    if (right - left < 3 || bottom - top < 3) return null;
    for (const x of [left + 2, (left + right) / 2, right - 2]) {
      const upper = document.elementFromPoint(x, (top + bottom) / 2);
      if (!upper) return 'the edge of the window';
      if (!element.contains(upper) && !upper.contains(element)) return upper.getAttribute('aria-label') || upper.textContent.trim().slice(0, 40) || upper.tagName;
    }
    return null;
  };

  /** Past the side of a part that nobody can scroll sideways. Words that end in "…" are meant to. */
  const isCutOff = (words, element) => {
    const { left, right } = words.getBoundingClientRect();
    for (let part = element; part; part = part.parentElement) {
      const { overflowX, textOverflow, webkitLineClamp } = getComputedStyle(part);
      if (overflowX === 'auto' || overflowX === 'scroll' || textOverflow === 'ellipsis' || webkitLineClamp !== 'none') return false;
      const edge = part.getBoundingClientRect();
      if (overflowX !== 'visible' && (left < edge.left - 2 || right > edge.right + 2)) return true;
    }
    return false;
  };

  const problemWith = (node) => {
    const element = node.parentElement;
    const words = document.createRange();
    words.selectNodeContents(node);
    if (isHidden(element)) return null;
    if (isCutOff(words, element)) return 'is cut off at the side';
    if (whatCovers(words, element) === null) return null;
    // A map cannot be scrolled to its words. Anything else can.
    if (!element.closest('.leaflet-container')) element.scrollIntoView({ block: 'center', inline: 'center' });
    const cover = whatCovers(words, element);
    return cover ? `lies under "${cover}"` : null;
  };

  // Behind an open sheet everything is covered, as it should be.
  const root = [...document.querySelectorAll('[aria-modal=true]')].pop() ?? document.body;
  const texts = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, (node) => (node.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT));
  const found = [];
  while (texts.nextNode()) {
    const { style } = texts.currentNode.parentElement;
    const { pointerEvents } = style;
    // Words that let a tap through do not count as "on top" for the browser.
    style.pointerEvents = 'auto';
    const problem = problemWith(texts.currentNode);
    style.pointerEvents = pointerEvents;
    if (problem) found.push(`"${texts.currentNode.textContent.trim().slice(0, 40)}" ${problem}`);
  }
  const excess = document.documentElement.scrollWidth - window.innerWidth;
  return excess > 1 ? [...found, `the page is ${excess} px wider than the window`] : found;
}

/** Runs in the page. An empty text box without words in it, in the colour of what is behind it. */
function lookForBoxes() {
  const colourOf = (element, side = 'backgroundColor') => getComputedStyle(element)[side];
  /** The first part from here outwards that is painted at all. */
  const painted = (element) => {
    let part = element;
    while (part.parentElement && /^rgba\(.*, 0\)$/.test(colourOf(part))) part = part.parentElement;
    return part;
  };
  const root = [...document.querySelectorAll('[aria-modal=true]')].pop() ?? document.body;
  return [...root.querySelectorAll('textarea, input:not([type=checkbox], [type=radio], [type=file], [type=date], [type=time])')]
    .filter((input) => input.getBoundingClientRect().width > 1 && !input.value && !input.placeholder)
    .filter((input) => {
      const box = painted(input);
      const behind = colourOf(painted(box.parentElement ?? box));
      const hasEdge = parseFloat(getComputedStyle(box).borderBottomWidth) > 0 && colourOf(box, 'borderBottomColor') !== behind;
      return colourOf(box) === behind && !hasEdge;
    })
    .map((input) => `the text box "${input.getAttribute('aria-label') ?? input.name}" cannot be seen`);
}

module.exports = { findCovered: async (page) => [...(await page.evaluate(lookForBoxes)), ...(await page.evaluate(look))] };
