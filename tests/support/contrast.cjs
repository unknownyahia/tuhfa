/** Contrast of words, and of the signs on buttons, against the picture behind them. No page checker can work it out. */
const { PNG } = require('pngjs');

function brightness(red, green, blue) {
  const linear = (value) => ((value / 255) <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
}
const contrast = (one, other) => (Math.max(one, other) + 0.05) / (Math.min(one, other) + 0.05);

/** Where each text over a large picture is, line by line, and each sign on a button. Runs in the page. */
function findTexts() {
  // The frame around a picture cuts it off, so the frame says what is over it.
  const pictures = [...document.images].map((image) => image.parentElement.getBoundingClientRect()).filter((box) => box.width > 200 && box.top < innerHeight);
  const texts = [];
  const isOverPicture = (lines) => pictures.some((box) => lines.every((line) => line.left >= box.left - 1 && line.right <= box.right + 1 && line.top >= box.top - 1 && line.bottom <= box.bottom + 1));
  const place = (line) => [line.left, line.top, line.right, line.bottom];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const node = walk.currentNode;
    const range = document.createRange();
    range.selectNodeContents(node);
    const lines = [...range.getClientRects()].filter((line) => line.width > 2 && line.top > 0 && line.bottom < innerHeight);
    if (node.textContent.trim() && lines.length > 0 && isOverPicture(lines)) {
      const { color, fontSize, fontWeight } = getComputedStyle(node.parentElement);
      const size = parseFloat(fontSize);
      texts.push({
        text: node.textContent.trim().slice(0, 40),
        color: color.match(/[\d.]+/g).map(Number),
        needed: size >= 24 || (size >= 18.66 && Number(fontWeight) >= 700) ? 3 : 4.5,
        lines: lines.map(place),
      });
    }
  }
  for (const sign of document.querySelectorAll('button svg, a svg, [role=button] svg')) {
    const box = sign.getBoundingClientRect();
    if (box.width > 2 && box.top > 0 && box.bottom < innerHeight && isOverPicture([box])) {
      const { fill, stroke } = getComputedStyle(sign.querySelector('path, circle'));
      texts.push({
        text: `The sign of ${sign.closest('button, a, [role=button]').getAttribute('aria-label') ?? 'a button'}`,
        color: (stroke === 'none' ? fill : stroke).match(/[\d.]+/g).map(Number),
        needed: 3,
        lines: [place(box)],
      });
    }
  }
  return texts;
}

/** Returns one line for each text or sign whose weakest tenth falls below WCAG AA. */
async function measure(page) {
  await page.waitForFunction(() => document.images.length > 0 && document.fonts.status === 'loaded');
  await page.evaluate(() => {
    // Pictures further down are not fetched before someone comes near them.
    const isInWindow = ({ width, top, left }) => width > 0 && top < innerHeight && left < innerWidth;
    return Promise.all([...document.images].filter((image) => isInWindow(image.getBoundingClientRect())).map((image) => image.decode().catch(() => undefined)));
  });
  await page.waitForTimeout(400);
  const texts = await page.evaluate(findTexts);
  const style = await page.addStyleTag({
    content: '* { color: transparent !important; text-shadow: none !important; } svg:not([preserveAspectRatio=none]) { visibility: hidden !important; }',
  });
  const image = PNG.sync.read(await page.screenshot());
  await style.evaluate((element) => element.remove());

  return texts.flatMap(({ text, color, needed, lines }) => {
    const own = brightness(...color);
    const values = [];
    for (const [left, top, right, bottom] of lines) {
      for (let y = Math.ceil(top); y < bottom; y += 1) {
        for (let x = Math.ceil(left); x < right; x += 1) {
          const at = (y * image.width + x) * 4;
          values.push(contrast(own, brightness(image.data[at], image.data[at + 1], image.data[at + 2])));
        }
      }
    }
    const weakest = values.sort((a, b) => a - b)[Math.floor(values.length / 10)];
    return weakest < needed ? [`"${text}" has ${weakest.toFixed(2)}, needs ${needed}`] : [];
  });
}

module.exports = { measure };
