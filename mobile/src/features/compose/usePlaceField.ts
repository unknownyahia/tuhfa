import React from 'react';

import { useLocalization } from '../../context/LocalizationContext';
import { say, type CopyKey } from '../../i18n/copy';
import {
  findAreaByName,
  findAreaForPoint,
  getAreaName,
  parseQuery,
  readName,
  type CategoryId,
  WIDE_AREAS,
  type LocationInput,
} from '../../shared';
import { getArea, getItemTitle, joinWords } from '../discovery/itemText';
import { observeFeed, type ItemView } from '../discovery/discoveryRepository';
import { useDeviceLocation, type LocationStatus } from '../discovery/useDeviceLocation';

const SUGGESTION_DELAY_MS = 300;
const MAX_SUGGESTIONS = 4;

const PROBLEM: Partial<Record<LocationStatus, CopyKey>> = {
  denied: 'location.denied',
  outside: 'location.outside',
  unavailable: 'location.unavailable',
};

export type PlaceChoice = {
  text: string;
  areaId: string | null;
  placeId: string | null;
  /** What the chosen place is, for the kind of update. */
  categoryId?: CategoryId;
};

/**
 * "Where is this?" An answer is always a known place or a known area.
 *
 * Text that is neither stays on screen with a question, and nothing can be published until the
 * person picks one. The device position is only used to choose the area for them: it is never
 * put in the field, stored or sent.
 */
export function usePlaceField(choice: PlaceChoice, onChange: (choice: PlaceChoice) => void) {
  const { language } = useLocalization();
  const device = useDeviceLocation();
  const [suggestions, setSuggestions] = React.useState<ItemView[]>([]);
  const [isLooking, setIsLooking] = React.useState(false);
  const [hint, setHint] = React.useState<string | null>(null);

  const setText = React.useCallback(
    (text: string) => {
      setHint(null);
      onChange({ text, areaId: findAreaByName(text), placeId: null });
    },
    [onChange]
  );

  const chooseArea = React.useCallback(
    (areaId: string) => {
      setHint(null);
      onChange({ text: getAreaName(areaId)[language], areaId, placeId: null });
    },
    [language, onChange]
  );

  const choosePlace = React.useCallback(
    (item: ItemView) => {
      setHint(null);
      setSuggestions([]);
      onChange({
        text: joinWords([getItemTitle(item, language), getArea(item, language)], language),
        areaId: item.areaId,
        placeId: item.itemId,
        categoryId: item.categoryId,
      });
    },
    [language, onChange]
  );

  const { locate, origin, status } = device;
  const wantsNearest = React.useRef(false);

  const chooseNearest = React.useCallback(async () => {
    wantsNearest.current = true;
    const problem = PROBLEM[await locate()];
    if (problem) {
      wantsNearest.current = false;
      setHint(say(problem, language));
    }
  }, [language, locate]);

  React.useEffect(() => {
    if (!wantsNearest.current || !origin) {
      return;
    }
    wantsNearest.current = false;
    const area = findAreaForPoint(origin);
    if (area) {
      chooseArea(area.id);
      setHint(say('post.nearestArea', language, { place: area.name[language] }));
    } else {
      setHint(say('location.unavailable', language));
    }
  }, [chooseArea, language, origin]);

  // Offers places from the catalog while a name is being typed.
  React.useEffect(() => {
    const name = readName(choice.text);
    if (choice.placeId !== null || name === null) {
      setSuggestions([]);
      setIsLooking(false);
      return undefined;
    }
    let stop: (() => void) | null = null;
    const found = (items: ItemView[]) => {
      setSuggestions(name.choose(items).slice(0, MAX_SUGGESTIONS));
      setIsLooking(false);
    };
    setIsLooking(true);
    const timer = setTimeout(() => {
      stop = observeFeed('place', { areaIds: choice.areaId ? [choice.areaId] : [], token: name.token }, Date.now(), (page) => found(page.items), () => found([]));
    }, SUGGESTION_DELAY_MS);
    return () => {
      clearTimeout(timer);
      stop?.();
    };
  }, [choice.areaId, choice.placeId, choice.text]);

  const location: LocationInput | null = choice.placeId
    ? { type: 'place', placeId: choice.placeId }
    : choice.areaId
      ? { type: 'area', areaId: choice.areaId }
      : null;

  const typed = choice.text.trim();
  const isUnknown = location === null && typed !== '' && !isLooking && suggestions.length === 0;
  const wide = WIDE_AREAS.find((area) => area.id === parseQuery(typed).areaId);
  const message =
    hint ??
    (location
      ? say('post.publicPlace', language, { place: choice.placeId ? choice.text : getAreaName(choice.areaId)[language] })
      : wide
        ? say('post.whichPart', language, { place: wide.name[language] })
        : isUnknown
          ? say('post.placeUnknown', language, { place: typed })
          : say('post.placeNeeded', language));

  return {
    text: choice.text,
    setText,
    chooseArea,
    choosePlace,
    chooseNearest,
    isLocating: status === 'asking',
    suggestions,
    /** Something was typed that is neither a place nor an area we know. */
    isUnknown,
    /** What came of using the device's position. */
    hint,
    /** What to send, or null while the answer is not usable. */
    location,
    /** What people will see, what is missing, or why the position could not be used. */
    message,
  };
}
