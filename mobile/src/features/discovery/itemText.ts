import { getAreaName } from '../../shared';
import type { AppLanguage } from '../../types/profile';
import { say } from '../../i18n/copy';
import type { ItemView } from './discoveryRepository';

/** The words of an item, in the reader's language when there is a choice. */

export function getItemTitle(item: ItemView, language: AppLanguage): string {
  return (language === 'ar' && item.titleAr) || item.title;
}

export function getItemBody(item: ItemView, language: AppLanguage): string {
  return (language === 'ar' && item.bodyAr) || item.body;
}

export function getArea(item: ItemView, language: AppLanguage): string {
  return getAreaName(item.areaId)[language];
}

/** "Quiet Page Cafe, Msheireb", or only the area when no place is named. */
export function getItemPlace(item: ItemView, language: AppLanguage): string {
  const place = item.kind === 'place' || !item.placeName ? null : item.placeName[language] || item.placeName.en;
  return joinWords([place, getArea(item, language)], language);
}

export function joinWords(words: ReadonlyArray<string | null | undefined>, language: AppLanguage): string {
  return words.filter(Boolean).join(say('common.listComma', language));
}
