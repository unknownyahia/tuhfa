/** A photo on this device. Nothing of it leaves the device before the person presses Publish. */
export type LocalPhoto = {
  /** Sent with every attempt, so that trying again never makes a second one. */
  id: string;
  /** For the preview. */
  uri: string;
  ratio: number;
  type: string;
  load: () => Promise<Blob>;
};

export type PhotoSource = 'camera' | 'library';
