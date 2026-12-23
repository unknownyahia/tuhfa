import { Share } from 'react-native';

/** Returns true when the link was copied and the screen should say so. */
export async function shareLink(title: string, url: string): Promise<boolean> {
  await Share.share({ message: `${title}\n${url}` });
  return false;
}
