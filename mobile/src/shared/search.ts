import {
  AREAS,
  CATEGORY_IDS,
  CATEGORY_WORDS,
  QUALITY_IDS,
  QUALITY_WORDS,
  SPECIFIC_WORDS,
  WIDE_AREAS,
  getArea,
  type CategoryId,
  type LocalizedText,
  type QualityId,
} from './catalog';
import { areaIdForPoint, getLandmark, isInSearchArea, middleOf } from './geo';
import { LANDMARKS } from './landmarks';
import { WANTED, WANTED_IDS, type WantedId } from './usage';

/**
 * English and Arabic search over a Firestore array field.
 *
 * Writing: `buildSearchTokens` turns an item into `searchTokens`.
 * Reading: `parseQuery` turns what a person typed into filters and words,
 * `pickServerToken` chooses the one token Firestore filters on, and
 * `matchesQuery` applies the rest on the device.
 *
 * Token forms: `c:coffee` category, `q:quiet` quality, `w:tower` word.
 *
 * If you change normalization or stemming, raise SEARCH_VERSION and run `npm run rebuild`,
 * otherwise older items stop matching new queries.
 */
export const SEARCH_VERSION = 2;

/** Far below Firestore's limits. Most items use fewer than 60. */
export const MAX_SEARCH_TOKENS = 120;

const MIN_PREFIX = 2;
export const MAX_PREFIX = 12;

const COMBINING_MARKS = /[\u0300-\u036f\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed]/g;
const TATWEEL = /\u0640/g;
const NOT_WORD = /[^a-z0-9\u0621-\u063a\u0641-\u064a]+/g;

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'al', 'el', 'in', 'at', 'on', 'of', 'and', 'or', 'for', 'to', 'with', 'some', 'any', 'best', 'good',
  'near', 'around', 'by', 'next', 'place', 'spot', 'qatar', 'is', 'are', 'that', 'has', 'have', 'where', 'find', 'want', 'me',
  'في', 'من', 'على', 'علي', 'عند', 'مع', 'او', 'و', 'الى', 'الي', 'عن', 'اي', 'افضل', 'احسن', 'بعض',
  'قرب', 'جنب', 'بجانب', 'مكان', 'اماكن', 'قطر', 'فيه', 'فيها', 'وين', 'اين', 'ابي', 'ابغي', 'اريد',
]);

const NEAR_ME_PHRASES = [
  'near me', 'nearby', 'around me', 'close to me',
  'بالقرب مني', 'قريب مني', 'قريبة مني', 'القريبة مني', 'قربي', 'حولي', 'قريب', 'قريبة',
];

export type When = 'today' | 'weekend';

const WHEN_PHRASES: Record<When, readonly string[]> = {
  today: ['today', 'tonight', 'now', 'right now', 'this evening', 'اليوم', 'الليلة', 'الليله', 'الآن', 'الحين', 'هالليلة'],
  weekend: ['weekend', 'this weekend', 'نهاية الأسبوع', 'الويكند', 'ويكند'],
};

/** Case, diacritics, hamza forms, ta marbuta, alef maqsura and Arabic digits stop mattering. */
export function normalizeText(value: string): string {
  return value
    .normalize('NFKD')
    .replace(COMBINING_MARKS, '')
    .replace(TATWEEL, '')
    .toLowerCase()
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
    .replace(/\u0624/g, '\u0648')
    .replace(/[\u0626\u0649\u06cc]/g, '\u064a')
    .replace(/\u0629/g, '\u0647')
    .replace(/\u06a9/g, '\u0643')
    .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/['\u2019]/g, '')
    .replace(NOT_WORD, ' ')
    .trim();
}

function isArabic(word: string) {
  return /[\u0621-\u064a]/.test(word);
}

/** "القهوة", "بالقهوة" and "للقهوة" without what is written onto the front. */
function withoutArticle(word: string): string {
  for (const prefix of ['وال', 'بال', 'كال', 'فال']) {
    if (word.startsWith(prefix) && word.length - prefix.length >= 3) {
      return word.slice(prefix.length);
    }
  }
  if (word.startsWith('لل') && word.length >= 5) {
    return word.slice(2);
  }
  return word.startsWith('ال') && word.length >= 4 ? word.slice(2) : word;
}

/** A light stem: enough to join "القهوة" with "قهوه" and "cafes" with "cafe", and no more. */
function stemWord(word: string): string {
  if (!isArabic(word)) {
    if (word.length > 4 && word.endsWith('ies')) {
      return `${word.slice(0, -3)}y`;
    }
    if (word.length > 3 && word.endsWith('s') && !/(ss|us|is)$/.test(word)) {
      return word.slice(0, -1);
    }
    return word;
  }

  const stem = withoutArticle(word);
  if (stem.length >= 5 && /(ات|ين|ون)$/.test(stem)) {
    return stem.slice(0, -2);
  }
  return stem.length >= 4 && stem.endsWith('ه') ? stem.slice(0, -1) : stem;
}

function toWords(value: string | null | undefined): string[] {
  if (!value) {
    return [];
  }
  return normalizeText(value)
    .split(' ')
    .filter((word) => word !== '' && !STOP_WORDS.has(word))
    .map(stemWord);
}

type Phrase = {
  words: string[];
  areaId?: string;
  category?: CategoryId;
  quality?: QualityId;
  nearMe?: boolean;
  when?: When;
};

function phraseWords(value: string) {
  return normalizeText(value).split(' ').filter(Boolean).map(stemWord);
}

function buildPhrases(): Phrase[] {
  const phrases: Phrase[] = [];

  for (const phrase of NEAR_ME_PHRASES) {
    phrases.push({ words: phraseWords(phrase), nearMe: true });
  }
  for (const when of ['today', 'weekend'] as const) {
    for (const phrase of WHEN_PHRASES[when]) {
      phrases.push({ words: phraseWords(phrase), when });
    }
  }
  for (const area of [...AREAS, ...WIDE_AREAS, ...LANDMARKS]) {
    for (const name of [area.name.en, area.name.ar, ...area.aliases]) {
      phrases.push({ words: phraseWords(name), areaId: area.id });
    }
  }
  for (const category of CATEGORY_IDS) {
    for (const word of CATEGORY_WORDS[category]) {
      phrases.push({ words: phraseWords(word), category });
    }
  }
  for (const quality of QUALITY_IDS) {
    for (const word of QUALITY_WORDS[quality]) {
      phrases.push({ words: phraseWords(word), quality });
    }
  }

  return phrases
    .filter((phrase) => phrase.words.length > 0)
    .sort((left, right) => right.words.length - left.words.length);
}

const PHRASES = buildPhrases();

/** A phrase and the positions of its words in the query. */
type Found = Phrase & { at: number[] };

/** Written onto the next word: "ومقابس" is "and sockets", and "alwakra" is "al wakra". Only known words lose it. */
function isSameWord(typed: string, known: string) {
  return typed === known || typed === `و${known}` || typed === `al${known}`;
}

function findPhrases(words: string[]): { found: Found[]; rest: string[] } {
  const found: Found[] = [];
  const used = new Array<boolean>(words.length).fill(false);

  for (const phrase of PHRASES) {
    for (let start = 0; start + phrase.words.length <= words.length; start += 1) {
      const fits = phrase.words.every(
        (word, offset) => !used[start + offset] && isSameWord(words[start + offset], word)
      );
      if (fits) {
        const at = phrase.words.map((_, offset) => start + offset);
        at.forEach((position) => {
          used[position] = true;
        });
        found.push({ ...phrase, at });
      }
    }
  }

  return { found, rest: words.filter((_, index) => !used[index]) };
}

export type ParsedQuery = {
  /** An area, all of Doha, or a landmark such as Villaggio. */
  areaId: string | null;
  /** The closest to the middle of this area or landmark come first. */
  around: string | null;
  nearMe: boolean;
  /** Narrows events only. Applied by rankItems, which has the clock. */
  when: When | null;
  categories: CategoryId[];
  qualities: QualityId[];
  /** Every one of these must be on the item. */
  words: string[];
  /** Everything that was typed and means something. What carries it in its name comes first. */
  typed: string[];
};

export const EMPTY_QUERY: ParsedQuery = {
  areaId: null,
  around: null,
  nearMe: false,
  when: null,
  categories: [],
  qualities: [],
  words: [],
  typed: [],
};

function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}

export function parseQuery(query: string | null | undefined): ParsedQuery {
  const raw = normalizeText(query ?? '').split(' ').filter(Boolean).map(stemWord);
  const { found, rest } = findPhrases(raw);
  // "Souq Waqif, Doha" is about the souq, and "Souq Waqif Al Wakra" is not in the old town.
  const named = found.flatMap((phrase) => (phrase.areaId ? [phrase.areaId] : []));
  const areaId = named.find((id) => getArea(id)) ?? named.find((id) => !WIDE_AREAS.some((area) => area.id === id)) ?? named[0] ?? null;

  return {
    areaId,
    around: getLandmark(areaId) ? areaId : null,
    nearMe: found.some((phrase) => phrase.nearMe === true),
    when: found.find((phrase) => phrase.when)?.when ?? null,
    categories: unique(found.flatMap((phrase) => (phrase.category ? [phrase.category] : []))),
    qualities: unique(found.flatMap((phrase) => (phrase.quality ? [phrase.quality] : []))),
    words: unique(rest.filter((word) => !STOP_WORDS.has(word))),
    typed: unique(raw.filter((word) => !STOP_WORDS.has(word))),
  };
}

/** What was chosen with a tap. It wins over the same thing in the text. */
export type Chosen = { categoryId?: CategoryId | null; areaId?: string | null };

/** A search as it was typed and tapped. */
export function readRequest(text: string, chosen: Chosen = {}): ParsedQuery {
  return withChosen(parseQuery(text), chosen);
}

function withChosen(query: ParsedQuery, { categoryId, areaId }: Chosen): ParsedQuery {
  return {
    ...query,
    categories: categoryId ? [categoryId] : query.categories,
    ...(areaId ? { areaId, around: getLandmark(areaId) ? areaId : null } : {}),
  };
}

/** One thing the parser understood. The screen shows each as a chip that can be taken away. */
export type QueryPart =
  | { type: 'category'; id: CategoryId }
  | { type: 'quality'; id: QualityId }
  | { type: 'area'; id: string }
  | { type: 'when'; id: When }
  | { type: 'nearMe' };

function means(phrase: Phrase, part: QueryPart) {
  switch (part.type) {
    case 'category':
      return phrase.category === part.id;
    case 'quality':
      return phrase.quality === part.id;
    case 'area':
      return phrase.areaId === part.id;
    case 'when':
      return phrase.when === part.id;
    default:
      return phrase.nearMe === true;
  }
}

/** The query without the words that meant `part`. "coffee in Lusail" without its area is "coffee". */
export function withoutPart(query: string, part: QueryPart): string {
  const typed = query.split(/\s+/).filter(Boolean);
  const words = typed.flatMap((chunk, index) =>
    normalizeText(chunk).split(' ').filter(Boolean).map((word) => ({ word, index }))
  );
  const { found } = findPhrases(words.map(({ word }) => stemWord(word)));
  const dropped = new Set(
    found.filter((phrase) => means(phrase, part)).flatMap((phrase) => phrase.at.map((position) => words[position].index))
  );
  const left = typed.filter((_, index) => !dropped.has(index));

  // "in", "to" and the like mean nothing without the word they led to.
  const isLoose = (chunk: string | undefined) => chunk !== undefined && STOP_WORDS.has(normalizeText(chunk));
  while (isLoose(left[left.length - 1])) {
    left.pop();
  }
  while (isLoose(left[0])) {
    left.shift();
  }
  return left.join(' ');
}

/** What an item is good for, from its search tokens. */
export function getQualities(searchTokens: readonly string[]): QualityId[] {
  return QUALITY_IDS.filter((id) => searchTokens.includes(`q:${id}`));
}

/** An area named where someone says where something is. Null means "ask them to choose": Doha is too large to be an answer. */
export function findAreaByName(value: string | null | undefined): string | null {
  const parsed = parseQuery(value);
  const onlyArea =
    parsed.words.length === 0 &&
    parsed.categories.length === 0 &&
    parsed.qualities.length === 0 &&
    parsed.when === null;
  const landmark = getLandmark(parsed.areaId);
  const areaId = landmark ? areaIdForPoint(landmark.center) : parsed.areaId;
  return onlyArea && getArea(areaId) ? areaId : null;
}

type Named = { title?: string | null; titleAr?: string | null };

/**
 * The name of a place while it is being typed, for "Where is this?". Every word belongs to it, also "quiet" in
 * "Quiet Page Cafe", which would be a wish in a search. Null for an area alone: that is an answer already.
 */
export function readName(text: string) {
  const { categories, qualities, typed, when, words } = parseQuery(text);
  const isAreaAlone = words.length === 0 && categories.length === 0 && qualities.length === 0 && when === null;
  if (isAreaAlone || typed.length === 0) {
    return null;
  }
  const isCalledSo = ({ title, titleAr }: Named) => {
    const own = [...toWords(title), ...toWords(titleAr)];
    return typed.every((word) => own.some((part) => part.startsWith(word)));
  };
  return {
    /** What to ask the server for: the word that fewest places share. */
    token: pickServerToken({ ...EMPTY_QUERY, words: words.length > 0 ? words : typed }),
    /** Of what it sends, those with that name. Others only mention the words, and help when there is nothing better. */
    choose: <Item extends Named>(items: readonly Item[]): Item[] => {
      const named = items.filter(isCalledSo);
      return named.length > 0 ? named : [...items];
    },
  };
}

/** The single token Firestore filters on: the most specific one available. */
export function pickServerToken(query: ParsedQuery): string | null {
  if (query.words.length > 0) {
    const longest = [...query.words].sort((left, right) => right.length - left.length)[0];
    return `w:${longest.slice(0, MAX_PREFIX)}`;
  }
  if (query.qualities.length > 0) {
    return `q:${query.qualities[0]}`;
  }
  if (query.categories.length > 0) {
    return `c:${query.categories[0]}`;
  }
  return null;
}

export type Searchable = { areaId: string; searchTokens: readonly string[] };

export function matchesQuery(item: Searchable, query: ParsedQuery): boolean {
  if (query.areaId && !isInSearchArea(item.areaId, query.areaId)) {
    return false;
  }
  const tokens = new Set(item.searchTokens);
  const inCategory =
    query.categories.length === 0 || query.categories.some((category) => tokens.has(`c:${category}`));

  return (
    inCategory &&
    query.qualities.every((quality) => tokens.has(`q:${quality}`)) &&
    query.words.every((word) => tokens.has(`w:${word.slice(0, MAX_PREFIX)}`))
  );
}

export type SearchSource = {
  /** Names are matched as people type, so every prefix is indexed. */
  names: ReadonlyArray<LocalizedText | string | null | undefined>;
  /** Descriptions, tags, organizer names: whole words only. */
  texts?: ReadonlyArray<string | null | undefined>;
  areaId: string;
  categories: readonly CategoryId[];
};

export function buildSearchTokens(source: SearchSource): string[] {
  const tokens = new Set<string>();
  const names = source.names.flatMap((name) => {
    if (!name) {
      return [];
    }
    return typeof name === 'string' ? [name] : [name.en, name.ar];
  });

  source.categories.forEach((category) => tokens.add(`c:${category}`));

  const { found } = findPhrases([...names, ...(source.texts ?? [])].flatMap((text) => toWords(text)));
  found.forEach((phrase) => {
    if (phrase.quality) {
      tokens.add(`q:${phrase.quality}`);
    }
  });

  for (const word of names.flatMap((name) => toWords(name))) {
    for (let length = Math.min(MIN_PREFIX, word.length); length <= Math.min(word.length, MAX_PREFIX); length += 1) {
      tokens.add(`w:${word.slice(0, length)}`);
    }
  }

  const around = [getArea(source.areaId), ...WIDE_AREAS.filter((area) => area.areaIds.includes(source.areaId))];
  around
    .flatMap((area) => (area ? [area.name.en, area.name.ar] : []))
    .flatMap((name) => toWords(name))
    .forEach((word) => tokens.add(`w:${word.slice(0, MAX_PREFIX)}`));

  for (const word of (source.texts ?? []).flatMap((text) => toWords(text))) {
    if (tokens.size >= MAX_SEARCH_TOKENS) {
      break;
    }
    if (word.length >= 3) {
      tokens.add(`w:${word.slice(0, MAX_PREFIX)}`);
    }
  }

  return [...tokens].slice(0, MAX_SEARCH_TOKENS);
}

// ---- When nothing was found ----------------------------------------------------------------------

/** What to look for instead. The screen says which words were changed, so nobody is fooled. */
export type SecondTry = {
  query: ParsedQuery;
  /** Typing this would have searched for it directly. */
  text: string;
  /** Each word that was taken for another one, for a kind of place, or left out. */
  instead: Array<{ typed: string; word?: string; categoryId?: CategoryId }>;
  /** The area or landmark where nothing was, or 'near-me'. This looks everywhere instead, the closest first. */
  beyond: string | null;
  /** The day nothing is on. This shows what comes after it. */
  later: When | null;
};

export const NEAR_ME = 'near-me';

/** One slip from four letters on, two from eight. Compared with stricter limits in docs/DECISIONS.md. */
const slipsAllowed = (word: string) => (word.length >= 8 ? 2 : word.length >= 4 ? 1 : 0);

/** Letters left out, added, wrong or swapped with the next one, up to `most`. */
function slipsBetween(left: string, right: string, most: number): number {
  if (Math.abs(left.length - right.length) > most) {
    return most + 1;
  }
  let before: number[] = [];
  let row = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let i = 1; i <= left.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= right.length; j += 1) {
      const isSame = left[i - 1] === right[j - 1];
      let least = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (isSame ? 0 : 1));
      if (i > 1 && j > 1 && left[i - 1] === right[j - 2] && left[i - 2] === right[j - 1]) {
        least = Math.min(least, before[j - 2] + 1);
      }
      next.push(least);
    }
    before = row;
    row = next;
  }
  return row[right.length];
}

/** A word as its stem, and with its ending: "وكرة" has a letter more to compare than "وكر". */
const formsOf = (word: string) => unique([stemWord(word), withoutArticle(word)]).filter((form) => form.length >= 4);

/** From each form to the way it is written. The first spelling wins, and the lists put the usual one first. */
function spellings(written: Iterable<string>): Map<string, string> {
  const known = new Map<string, string>();
  for (const word of written) {
    for (const form of formsOf(normalizeText(word))) {
      if (!known.has(form)) {
        known.set(form, word);
      }
    }
  }
  return known;
}

/** Single words as people write them, without what surrounds them. */
const splitWords = (text: string) => text.split(/[^\p{L}\p{M}\p{N}'’]+/u).filter((word) => word !== '');

const KIND_OF: ReadonlyMap<string, CategoryId> = new Map(
  CATEGORY_IDS.flatMap((id) => (SPECIFIC_WORDS[id] ?? []).map((word) => [phraseWords(word).join(' '), id] as const))
);

const OWN_WORDS = spellings(
  [
    ...CATEGORY_IDS.flatMap((id) => [...CATEGORY_WORDS[id], ...(SPECIFIC_WORDS[id] ?? [])]),
    ...QUALITY_IDS.flatMap((id) => QUALITY_WORDS[id]),
    ...[...WIDE_AREAS, ...AREAS, ...LANDMARKS].flatMap((area) => [area.name.en, area.name.ar, ...area.aliases]),
  ].flatMap(splitWords)
);

/**
 * Every word in these names, once, as it is written. A slip in "starbuks" can only be noticed by someone
 * who knows Starbucks. The backend keeps the words of all places and events in config/words.
 */
export function wordsOf(names: ReadonlyArray<string | null | undefined>): string[] {
  const words = new Map<string, string>();
  for (const word of names.flatMap((name) => splitWords(name ?? ''))) {
    const plain = normalizeText(word);
    if (plain.length >= 4 && !/^\d+$/.test(plain) && !words.has(plain)) {
      words.set(plain, word);
    }
  }
  return [...words.values()];
}

/** The known word that was probably meant. The first letter is almost always right, so it has to be. */
function closestWord(word: string, lists: ReadonlyArray<ReadonlyMap<string, string>>): string | null {
  let best: string | null = null;
  let fewest = Number.POSITIVE_INFINITY;
  for (const known of lists) {
    for (const form of formsOf(word)) {
      const most = slipsAllowed(form);
      for (const [candidate, spelling] of known) {
        if (candidate[0] === form[0]) {
          const slips = slipsBetween(form, candidate, most);
          if (slips > 0 && slips <= most && slips < fewest) {
            best = spelling;
            fewest = slips;
          }
        }
      }
    }
  }
  return best;
}

/** The same words, but as the name of something: all of them have to be on it, whatever else they mean. */
function readAsName(text: string, chosen: Chosen): ParsedQuery | null {
  const { typed } = parseQuery(text);
  return typed.length > 0 ? withChosen({ ...EMPTY_QUERY, words: typed, typed }, chosen) : null;
}

/** What someone was looking for that has no category here, when it is one of the things we count. */
export function findWanted(text: string): WantedId[] {
  const typed = ` ${phraseWords(text).join(' ')} `;
  return WANTED_IDS.filter((id) => WANTED[id].some((phrase) => typed.includes(` ${phraseWords(phrase).join(' ')} `)));
}

const isUnderstood = (query: ParsedQuery) =>
  query.areaId !== null || query.nearMe || query.when !== null || query.categories.length > 0 || query.qualities.length > 0;

/**
 * What to try, closest first, when a search found nothing at all. A search that finds something is
 * never touched: a right word must not be "corrected".
 */
export function secondTries(text: string, seen: readonly string[] = [], chosen: Chosen = {}): SecondTry[] {
  const tries: SecondTry[] = [];
  const add = (query: ParsedQuery | null, words: string, instead: SecondTry['instead'], other: Partial<Pick<SecondTry, 'beyond' | 'later'>> = {}) => {
    const key = JSON.stringify(query);
    if (query && !tries.some((tried) => JSON.stringify(tried.query) === key)) {
      tries.push({ query, text: words, instead, beyond: null, later: null, ...other });
    }
  };
  /** The same thing outside the area that was named, and on another day. */
  const addBeyond = (query: ParsedQuery, words: string, instead: SecondTry['instead']) => {
    if (query.categories.length === 0 && query.qualities.length === 0 && query.words.length === 0) {
      return;
    }
    const beyond = middleOf(query.areaId) ? query.areaId : query.nearMe ? NEAR_ME : null;
    const everywhere = { ...query, areaId: null, around: middleOf(query.areaId) ? query.areaId : null, nearMe: false };
    if (beyond) {
      add(everywhere, words, instead, { beyond });
    }
    if (query.when) {
      add({ ...query, when: null }, words, instead, { later: query.when });
      if (beyond) {
        add({ ...everywhere, when: null }, words, instead, { beyond, later: query.when });
      }
    }
  };

  const typed = readRequest(text, chosen);
  if (isUnderstood(typed)) {
    add(readAsName(text, chosen), text, []);
  }

  // Slips of the finger.
  const seenWords = spellings(seen);
  const chunks = normalizeText(text).split(' ').filter(Boolean);
  const instead: SecondTry['instead'] = [];
  const corrected = chunks.map((chunk) => {
    const isKnown = formsOf(chunk).some((form) => OWN_WORDS.has(form) || seenWords.has(form));
    if (!typed.words.includes(stemWord(chunk)) || isKnown) {
      return chunk;
    }
    const word = closestWord(chunk, [OWN_WORDS, seenWords]);
    if (word === null) {
      return chunk;
    }
    instead.push({ typed: chunk, word });
    return word;
  });
  const better = corrected.join(' ');
  const query = readRequest(better, chosen);
  if (instead.length > 0) {
    add(query, better, instead);
    add(readAsName(better, chosen), better, instead);
  }

  // "pizza" when nothing says pizza: somewhere to eat.
  const asTyped = (word: string) => chunks.find((_, index) => stemWord(normalizeText(corrected[index])) === word) ?? word;
  const kinds = query.words.flatMap((word) => {
    const categoryId = KIND_OF.get(word);
    return categoryId ? [{ word, categoryId }] : [];
  });
  const left = query.words.filter((word) => !KIND_OF.has(word));
  const wider = { ...query, categories: unique([...query.categories, ...kinds.map(({ categoryId }) => categoryId)]), words: left };
  const asKinds: SecondTry['instead'] = [
    ...instead.filter((change) => !kinds.some(({ word }) => stemWord(normalizeText(change.word ?? '')) === word)),
    ...kinds.map(({ word, categoryId }) => ({ typed: asTyped(word), categoryId })),
  ];
  addBeyond(query, better, instead);
  if (kinds.length > 0) {
    add(wider, better, asKinds);
  }

  // Without the words nothing knows, as long as something is left to go by.
  if (left.length > 0 && isUnderstood(wider)) {
    const without = { ...wider, words: [] };
    const change = [...asKinds.filter((entry) => !left.includes(stemWord(normalizeText(entry.word ?? entry.typed)))), ...left.map((word) => ({ typed: asTyped(word) }))];
    add(without, better, change);
    addBeyond(without, better, change);
  } else {
    addBeyond(wider, better, asKinds);
  }
  return tries;
}
