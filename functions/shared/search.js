// GENERATED from mobile/src/shared/search.ts. Edit that file, then run: npm run shared:build
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NEAR_ME = exports.EMPTY_QUERY = exports.MAX_PREFIX = exports.MAX_SEARCH_TOKENS = exports.SEARCH_VERSION = void 0;
exports.normalizeText = normalizeText;
exports.parseQuery = parseQuery;
exports.readRequest = readRequest;
exports.withoutPart = withoutPart;
exports.getQualities = getQualities;
exports.findAreaByName = findAreaByName;
exports.readName = readName;
exports.pickServerToken = pickServerToken;
exports.matchesQuery = matchesQuery;
exports.buildSearchTokens = buildSearchTokens;
exports.wordsOf = wordsOf;
exports.findWanted = findWanted;
exports.secondTries = secondTries;
const catalog_1 = require("./catalog");
const geo_1 = require("./geo");
const landmarks_1 = require("./landmarks");
const usage_1 = require("./usage");
exports.SEARCH_VERSION = 2;
exports.MAX_SEARCH_TOKENS = 120;
const MIN_PREFIX = 2;
exports.MAX_PREFIX = 12;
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
const WHEN_PHRASES = {
    today: ['today', 'tonight', 'now', 'right now', 'this evening', 'اليوم', 'الليلة', 'الليله', 'الآن', 'الحين', 'هالليلة'],
    weekend: ['weekend', 'this weekend', 'نهاية الأسبوع', 'الويكند', 'ويكند'],
};
function normalizeText(value) {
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
function isArabic(word) {
    return /[\u0621-\u064a]/.test(word);
}
function withoutArticle(word) {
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
function stemWord(word) {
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
function toWords(value) {
    if (!value) {
        return [];
    }
    return normalizeText(value)
        .split(' ')
        .filter((word) => word !== '' && !STOP_WORDS.has(word))
        .map(stemWord);
}
function phraseWords(value) {
    return normalizeText(value).split(' ').filter(Boolean).map(stemWord);
}
function buildPhrases() {
    const phrases = [];
    for (const phrase of NEAR_ME_PHRASES) {
        phrases.push({ words: phraseWords(phrase), nearMe: true });
    }
    for (const when of ['today', 'weekend']) {
        for (const phrase of WHEN_PHRASES[when]) {
            phrases.push({ words: phraseWords(phrase), when });
        }
    }
    for (const area of [...catalog_1.AREAS, ...catalog_1.WIDE_AREAS, ...landmarks_1.LANDMARKS]) {
        for (const name of [area.name.en, area.name.ar, ...area.aliases]) {
            phrases.push({ words: phraseWords(name), areaId: area.id });
        }
    }
    for (const category of catalog_1.CATEGORY_IDS) {
        for (const word of catalog_1.CATEGORY_WORDS[category]) {
            phrases.push({ words: phraseWords(word), category });
        }
    }
    for (const quality of catalog_1.QUALITY_IDS) {
        for (const word of catalog_1.QUALITY_WORDS[quality]) {
            phrases.push({ words: phraseWords(word), quality });
        }
    }
    return phrases
        .filter((phrase) => phrase.words.length > 0)
        .sort((left, right) => right.words.length - left.words.length);
}
const PHRASES = buildPhrases();
function isSameWord(typed, known) {
    return typed === known || typed === `و${known}` || typed === `al${known}`;
}
function findPhrases(words) {
    const found = [];
    const used = new Array(words.length).fill(false);
    for (const phrase of PHRASES) {
        for (let start = 0; start + phrase.words.length <= words.length; start += 1) {
            const fits = phrase.words.every((word, offset) => !used[start + offset] && isSameWord(words[start + offset], word));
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
exports.EMPTY_QUERY = {
    areaId: null,
    around: null,
    nearMe: false,
    when: null,
    categories: [],
    qualities: [],
    words: [],
    typed: [],
};
function unique(values) {
    return [...new Set(values)];
}
function parseQuery(query) {
    const raw = normalizeText(query ?? '').split(' ').filter(Boolean).map(stemWord);
    const { found, rest } = findPhrases(raw);
    const named = found.flatMap((phrase) => (phrase.areaId ? [phrase.areaId] : []));
    const areaId = named.find((id) => (0, catalog_1.getArea)(id)) ?? named.find((id) => !catalog_1.WIDE_AREAS.some((area) => area.id === id)) ?? named[0] ?? null;
    return {
        areaId,
        around: (0, geo_1.getLandmark)(areaId) ? areaId : null,
        nearMe: found.some((phrase) => phrase.nearMe === true),
        when: found.find((phrase) => phrase.when)?.when ?? null,
        categories: unique(found.flatMap((phrase) => (phrase.category ? [phrase.category] : []))),
        qualities: unique(found.flatMap((phrase) => (phrase.quality ? [phrase.quality] : []))),
        words: unique(rest.filter((word) => !STOP_WORDS.has(word))),
        typed: unique(raw.filter((word) => !STOP_WORDS.has(word))),
    };
}
function readRequest(text, chosen = {}) {
    return withChosen(parseQuery(text), chosen);
}
function withChosen(query, { categoryId, areaId }) {
    return {
        ...query,
        categories: categoryId ? [categoryId] : query.categories,
        ...(areaId ? { areaId, around: (0, geo_1.getLandmark)(areaId) ? areaId : null } : {}),
    };
}
function means(phrase, part) {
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
function withoutPart(query, part) {
    const typed = query.split(/\s+/).filter(Boolean);
    const words = typed.flatMap((chunk, index) => normalizeText(chunk).split(' ').filter(Boolean).map((word) => ({ word, index })));
    const { found } = findPhrases(words.map(({ word }) => stemWord(word)));
    const dropped = new Set(found.filter((phrase) => means(phrase, part)).flatMap((phrase) => phrase.at.map((position) => words[position].index)));
    const left = typed.filter((_, index) => !dropped.has(index));
    const isLoose = (chunk) => chunk !== undefined && STOP_WORDS.has(normalizeText(chunk));
    while (isLoose(left[left.length - 1])) {
        left.pop();
    }
    while (isLoose(left[0])) {
        left.shift();
    }
    return left.join(' ');
}
function getQualities(searchTokens) {
    return catalog_1.QUALITY_IDS.filter((id) => searchTokens.includes(`q:${id}`));
}
function findAreaByName(value) {
    const parsed = parseQuery(value);
    const onlyArea = parsed.words.length === 0 &&
        parsed.categories.length === 0 &&
        parsed.qualities.length === 0 &&
        parsed.when === null;
    const landmark = (0, geo_1.getLandmark)(parsed.areaId);
    const areaId = landmark ? (0, geo_1.areaIdForPoint)(landmark.center) : parsed.areaId;
    return onlyArea && (0, catalog_1.getArea)(areaId) ? areaId : null;
}
function readName(text) {
    const { categories, qualities, typed, when, words } = parseQuery(text);
    const isAreaAlone = words.length === 0 && categories.length === 0 && qualities.length === 0 && when === null;
    if (isAreaAlone || typed.length === 0) {
        return null;
    }
    const isCalledSo = ({ title, titleAr }) => {
        const own = [...toWords(title), ...toWords(titleAr)];
        return typed.every((word) => own.some((part) => part.startsWith(word)));
    };
    return {
        token: pickServerToken({ ...exports.EMPTY_QUERY, words: words.length > 0 ? words : typed }),
        choose: (items) => {
            const named = items.filter(isCalledSo);
            return named.length > 0 ? named : [...items];
        },
    };
}
function pickServerToken(query) {
    if (query.words.length > 0) {
        const longest = [...query.words].sort((left, right) => right.length - left.length)[0];
        return `w:${longest.slice(0, exports.MAX_PREFIX)}`;
    }
    if (query.qualities.length > 0) {
        return `q:${query.qualities[0]}`;
    }
    if (query.categories.length > 0) {
        return `c:${query.categories[0]}`;
    }
    return null;
}
function matchesQuery(item, query) {
    if (query.areaId && !(0, geo_1.isInSearchArea)(item.areaId, query.areaId)) {
        return false;
    }
    const tokens = new Set(item.searchTokens);
    const inCategory = query.categories.length === 0 || query.categories.some((category) => tokens.has(`c:${category}`));
    return (inCategory &&
        query.qualities.every((quality) => tokens.has(`q:${quality}`)) &&
        query.words.every((word) => tokens.has(`w:${word.slice(0, exports.MAX_PREFIX)}`)));
}
function buildSearchTokens(source) {
    const tokens = new Set();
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
        for (let length = Math.min(MIN_PREFIX, word.length); length <= Math.min(word.length, exports.MAX_PREFIX); length += 1) {
            tokens.add(`w:${word.slice(0, length)}`);
        }
    }
    const around = [(0, catalog_1.getArea)(source.areaId), ...catalog_1.WIDE_AREAS.filter((area) => area.areaIds.includes(source.areaId))];
    around
        .flatMap((area) => (area ? [area.name.en, area.name.ar] : []))
        .flatMap((name) => toWords(name))
        .forEach((word) => tokens.add(`w:${word.slice(0, exports.MAX_PREFIX)}`));
    for (const word of (source.texts ?? []).flatMap((text) => toWords(text))) {
        if (tokens.size >= exports.MAX_SEARCH_TOKENS) {
            break;
        }
        if (word.length >= 3) {
            tokens.add(`w:${word.slice(0, exports.MAX_PREFIX)}`);
        }
    }
    return [...tokens].slice(0, exports.MAX_SEARCH_TOKENS);
}
exports.NEAR_ME = 'near-me';
const slipsAllowed = (word) => (word.length >= 8 ? 2 : word.length >= 4 ? 1 : 0);
function slipsBetween(left, right, most) {
    if (Math.abs(left.length - right.length) > most) {
        return most + 1;
    }
    let before = [];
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
const formsOf = (word) => unique([stemWord(word), withoutArticle(word)]).filter((form) => form.length >= 4);
function spellings(written) {
    const known = new Map();
    for (const word of written) {
        for (const form of formsOf(normalizeText(word))) {
            if (!known.has(form)) {
                known.set(form, word);
            }
        }
    }
    return known;
}
const splitWords = (text) => text.split(/[^\p{L}\p{M}\p{N}'’]+/u).filter((word) => word !== '');
const KIND_OF = new Map(catalog_1.CATEGORY_IDS.flatMap((id) => (catalog_1.SPECIFIC_WORDS[id] ?? []).map((word) => [phraseWords(word).join(' '), id])));
const OWN_WORDS = spellings([
    ...catalog_1.CATEGORY_IDS.flatMap((id) => [...catalog_1.CATEGORY_WORDS[id], ...(catalog_1.SPECIFIC_WORDS[id] ?? [])]),
    ...catalog_1.QUALITY_IDS.flatMap((id) => catalog_1.QUALITY_WORDS[id]),
    ...[...catalog_1.WIDE_AREAS, ...catalog_1.AREAS, ...landmarks_1.LANDMARKS].flatMap((area) => [area.name.en, area.name.ar, ...area.aliases]),
].flatMap(splitWords));
function wordsOf(names) {
    const words = new Map();
    for (const word of names.flatMap((name) => splitWords(name ?? ''))) {
        const plain = normalizeText(word);
        if (plain.length >= 4 && !/^\d+$/.test(plain) && !words.has(plain)) {
            words.set(plain, word);
        }
    }
    return [...words.values()];
}
function closestWord(word, lists) {
    let best = null;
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
function readAsName(text, chosen) {
    const { typed } = parseQuery(text);
    return typed.length > 0 ? withChosen({ ...exports.EMPTY_QUERY, words: typed, typed }, chosen) : null;
}
function findWanted(text) {
    const typed = ` ${phraseWords(text).join(' ')} `;
    return usage_1.WANTED_IDS.filter((id) => usage_1.WANTED[id].some((phrase) => typed.includes(` ${phraseWords(phrase).join(' ')} `)));
}
const isUnderstood = (query) => query.areaId !== null || query.nearMe || query.when !== null || query.categories.length > 0 || query.qualities.length > 0;
function secondTries(text, seen = [], chosen = {}) {
    const tries = [];
    const add = (query, words, instead, other = {}) => {
        const key = JSON.stringify(query);
        if (query && !tries.some((tried) => JSON.stringify(tried.query) === key)) {
            tries.push({ query, text: words, instead, beyond: null, later: null, ...other });
        }
    };
    const addBeyond = (query, words, instead) => {
        if (query.categories.length === 0 && query.qualities.length === 0 && query.words.length === 0) {
            return;
        }
        const beyond = (0, geo_1.middleOf)(query.areaId) ? query.areaId : query.nearMe ? exports.NEAR_ME : null;
        const everywhere = { ...query, areaId: null, around: (0, geo_1.middleOf)(query.areaId) ? query.areaId : null, nearMe: false };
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
    const seenWords = spellings(seen);
    const chunks = normalizeText(text).split(' ').filter(Boolean);
    const instead = [];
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
    const asTyped = (word) => chunks.find((_, index) => stemWord(normalizeText(corrected[index])) === word) ?? word;
    const kinds = query.words.flatMap((word) => {
        const categoryId = KIND_OF.get(word);
        return categoryId ? [{ word, categoryId }] : [];
    });
    const left = query.words.filter((word) => !KIND_OF.has(word));
    const wider = { ...query, categories: unique([...query.categories, ...kinds.map(({ categoryId }) => categoryId)]), words: left };
    const asKinds = [
        ...instead.filter((change) => !kinds.some(({ word }) => stemWord(normalizeText(change.word ?? '')) === word)),
        ...kinds.map(({ word, categoryId }) => ({ typed: asTyped(word), categoryId })),
    ];
    addBeyond(query, better, instead);
    if (kinds.length > 0) {
        add(wider, better, asKinds);
    }
    if (left.length > 0 && isUnderstood(wider)) {
        const without = { ...wider, words: [] };
        const change = [...asKinds.filter((entry) => !left.includes(stemWord(normalizeText(entry.word ?? entry.typed)))), ...left.map((word) => ({ typed: asTyped(word) }))];
        add(without, better, change);
        addBeyond(without, better, change);
    }
    else {
        addBeyond(wider, better, asKinds);
    }
    return tries;
}
