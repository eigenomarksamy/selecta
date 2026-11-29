// A set's artwork, drawn on a canvas from its data URL. Why a canvas and not
// an <img>: artwork.ts. The image covers the canvas, centred and cropped, the
// way a cover fills its square.
import { useEffect, useRef, useState } from "react";
import { dataUrlToBlob } from "./artwork.ts";

export function Artwork({ src, size, label }: { src: string; size: number; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let bitmap: ImageBitmap | null = null;
    let stale = false;
    setFailed(false);
    (async () => {
      try {
        bitmap = await createImageBitmap(dataUrlToBlob(src));
        const el = canvas.current;
        if (stale || !el) return;
        const scale = window.devicePixelRatio || 1;
        el.width = Math.round(size * scale);
        el.height = Math.round(size * scale);
        const ctx = el.getContext("2d");
        if (!ctx) return;
        const fit = Math.max(el.width / bitmap.width, el.height / bitmap.height);
        const w = bitmap.width * fit;
        const h = bitmap.height * fit;
        ctx.clearRect(0, 0, el.width, el.height);
        ctx.drawImage(bitmap, (el.width - w) / 2, (el.height - h) / 2, w, h);
      } catch {
        if (!stale) setFailed(true);
      }
    })();
    return () => {
      stale = true;
      bitmap?.close();
    };
  }, [src, size]);

  if (failed) {
    return (
      <div className="artwork artwork-failed" style={{ width: size, height: size }}>
        the image could not be read
      </div>
    );
  }
  return <canvas ref={canvas} className="artwork" style={{ width: size, height: size }} role="img" aria-label={label} />;
}
