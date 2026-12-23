/** Returns true when the link was copied and the screen should say so. */
export async function shareLink(title: string, url: string): Promise<boolean> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, url });
      return false;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return false;
      }
    }
  }
  await navigator.clipboard.writeText(url);
  return true;
}
