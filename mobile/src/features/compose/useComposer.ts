import React from 'react';

import { useAuth } from '../../context/AuthContext';
import { useLocalization } from '../../context/LocalizationContext';
import { say } from '../../i18n/copy';
import { ApiError, createRequestId } from '../../repositories/apiClient';
import { publishPost } from '../../services/postService';
import type { CategoryId } from '../../shared';
import type { NoticeTone } from '../../ui/Notice';
import { getFailureMessage } from '../../utils/failureMessage';
import { observeItem } from '../discovery/discoveryRepository';
import { clearDraft, emptyDraft, hasContent, loadDraft, saveDraft, type PostDraft } from './draftStore';
import { usePhoto } from './usePhoto';
import { usePlaceField, type PlaceChoice } from './usePlaceField';

const DRAFT_DELAY_MS = 400;
const FIRST_CATEGORY: CategoryId = 'coffee';

/** What just went out, for the page that says so. */
export type Published = { itemId: string; title: string; text: string; place: string; photo: ReturnType<typeof usePhoto>['shown'] };

/** The state and rules behind the Post tab. `placeId` fills in the place it was opened from. */
export function useComposer(placeId: string | undefined) {
  const { user } = useAuth();
  const { language } = useLocalization();
  const userId = user?.id;

  const [draft, setDraft] = React.useState<PostDraft>(() => emptyDraft(FIRST_CATEGORY));
  const [notice, setNotice] = React.useState<{ tone: NoticeTone; text: string } | null>(null);
  const [isPublishing, setIsPublishing] = React.useState(false);
  const [published, setPublished] = React.useState<Published | null>(null);
  const photo = usePhoto();
  const hasPhoto = photo.shown !== null;
  /** A chosen place suggests the kind of update, until the person picks one. */
  const hasChosenKind = React.useRef(false);

  React.useEffect(() => {
    let active = true;
    loadDraft(userId).then((stored) => {
      if (active && stored && hasContent(stored)) {
        hasChosenKind.current = true;
        setDraft(stored);
        setNotice({ tone: 'place', text: say(stored.hasPhoto ? 'post.draftWithoutPhoto' : 'post.draftRestored', language) });
      }
    });
    return () => {
      active = false;
    };
    // The language only affects the notice, so changing it must not reload the draft.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  React.useEffect(() => {
    const timer = setTimeout(() => void saveDraft(userId, { ...draft, hasPhoto }), DRAFT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [draft, hasPhoto, userId]);

  const change = React.useCallback((part: Partial<PostDraft>) => {
    setNotice(null);
    setDraft((current) => ({ ...current, ...part }));
  }, []);

  const changePlace = React.useCallback(
    ({ text, areaId, placeId: id, categoryId }: PlaceChoice) =>
      change({ placeText: text, areaId, placeId: id, ...(categoryId && !hasChosenKind.current ? { categoryId } : {}) }),
    [change]
  );
  const place = usePlaceField({ text: draft.placeText, areaId: draft.areaId, placeId: draft.placeId }, changePlace);

  const { choosePlace } = place;
  React.useEffect(() => {
    if (!placeId) {
      return undefined;
    }
    setPublished(null);
    let isFilled = false;
    return observeItem(
      'place',
      placeId,
      (item) => {
        if (item && !isFilled) {
          isFilled = true;
          choosePlace(item);
        }
      },
      () => undefined
    );
    // Once for each place it is opened from. The person may change it afterwards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeId]);

  const publish = async () => {
    if (isPublishing) {
      return;
    }
    if (!draft.title.trim() || !draft.text.trim()) {
      setNotice({ tone: 'bad', text: say('post.needsWords', language) });
      return;
    }
    if (!place.location) {
      setNotice({ tone: 'bad', text: place.message });
      return;
    }

    setIsPublishing(true);
    setNotice(null);
    try {
      await saveDraft(userId, { ...draft, hasPhoto });
      const photoId = await photo.send({ kind: 'update', requestId: draft.requestId });
      const { postId } = await publishPost({
        requestId: draft.requestId,
        title: draft.title,
        text: draft.text,
        categoryId: draft.categoryId,
        location: place.location,
        photoId,
      });
      await clearDraft(userId);
      setPublished({ itemId: postId, title: draft.title.trim(), text: draft.text.trim(), place: draft.placeText, photo: photo.shown });
      photo.startOver();
      hasChosenKind.current = false;
      setDraft(emptyDraft(draft.categoryId));
    } catch (error) {
      if (error instanceof ApiError && error.reason === 'request_id_reused') {
        // The first attempt did arrive. Keep the edited text as a new, separate draft.
        setDraft((current) => ({ ...current, requestId: createRequestId() }));
      }
      const isKept = error instanceof ApiError && error.reason === 'offline';
      setNotice({
        tone: 'bad',
        text: `${getFailureMessage(error, language)}${isKept ? ` ${say('post.draftKept', language)}` : ''}`,
      });
    } finally {
      setIsPublishing(false);
    }
  };

  return {
    title: draft.title,
    text: draft.text,
    categoryId: draft.categoryId,
    change,
    chooseKind: (categoryId: CategoryId) => {
      hasChosenKind.current = true;
      change({ categoryId });
    },
    place,
    photo,
    notice,
    isPublishing,
    publish,
    published,
    startAnother: () => setPublished(null),
  };
}
