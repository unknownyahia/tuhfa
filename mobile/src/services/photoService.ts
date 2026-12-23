import { getApp } from 'firebase/app';
import { connectStorageEmulator, getStorage, ref, uploadBytes, type FirebaseStorage } from 'firebase/storage';

import { EMULATOR_PORTS } from '../config/env';
import { auth, emulatorHost } from '../firebase/firebase';
import { ApiError, callApi } from '../repositories/apiClient';
import type { LocalPhoto } from './photo';

/** What the photo is for: something that exists, or what the request with this id will create. */
export type PhotoTarget = { kind: 'update' | 'event'; requestId: string } | { kind: 'update'; postId: string } | { kind: 'event'; eventId: string };

const GIVE_UP_AFTER_MS = 30_000;
let storage: FirebaseStorage | null = null;

function open(): FirebaseStorage {
  if (!storage) {
    storage = getStorage(getApp());
    storage.maxUploadRetryTime = GIVE_UP_AFTER_MS;
    if (emulatorHost) {
      connectStorageEmulator(storage, emulatorHost, EMULATOR_PORTS.storage);
    }
  }
  return storage;
}

/**
 * Sends a photo to a private place and has the backend make the public one from it. The id it
 * returns goes with publishPost, updatePost or saveEvent. Doing it again changes nothing.
 */
export async function sendPhoto(photo: LocalPhoto, target: PhotoTarget): Promise<string> {
  const userId = auth.currentUser?.uid;
  if (!userId) {
    throw new ApiError('sign_in_required');
  }
  try {
    await uploadBytes(ref(open(), `uploads/${userId}/${photo.id}`), await photo.load(), { contentType: photo.type });
  } catch (error) {
    const isRefused = (error as { code?: string }).code === 'storage/unauthorized';
    throw new ApiError(isRefused ? 'not_allowed' : 'offline');
  }
  await callApi('preparePhoto', { photoId: photo.id, ...target });
  return photo.id;
}
