// A set's artwork: an image the user picks, held in the set as a data URL.
//
// **It is never shown through a URL.** The browser build's CSP allows images
// from its own origin only (`img-src 'self'`, src/browser/_headers), so an
// `<img src="data:…">` or a CSS background would be blocked there, and the
// lane keeps the CSP as it is. Instead the data URL is turned back into its
// bytes, decoded with `createImageBitmap`, which loads nothing, and drawn on a
// canvas (`Artwork.tsx`). The same path runs in `selecta web`, whose CSP does
// allow data: images, so the two builds show artwork the same way.

/** The image types every browser setcraft runs in decodes. SVG is left out: `createImageBitmap` refuses it. */
export const ARTWORK_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

/** A data URL's bytes and type. Throws for anything that is not a base64 data URL. */
export function dataUrlToBlob(url: string): Blob {
  const match = url.match(/^data:([^;,]+)(?:;[^;,=]+=[^;,]+)*;base64,(.*)$/s);
  if (!match) throw new Error("not a base64 data URL");
  const binary = atob(match[2]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: match[1] });
}

/** A picked file as a data URL, refusing what `ARTWORK_TYPES` does not hold. */
export function readArtwork(file: File): Promise<string> {
  if (!ARTWORK_TYPES.includes(file.type)) {
    return Promise.reject(new Error(`${file.name} is not a PNG, JPEG, WebP or GIF image`));
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error(`could not read ${file.name}`));
    reader.readAsDataURL(file);
  });
}
