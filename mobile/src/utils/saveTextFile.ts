import { Share } from 'react-native';

/** The phone offers its own choices: Files, mail, notes. */
export async function saveTextFile(name: string, text: string) {
  await Share.share({ title: name, message: text });
}
