import { useEffect, useRef, useState } from "react";
import { getMedia, PLACEHOLDER_COVER } from "../config/media";
import type { Place } from "../types";
import "./PlaceImage.css";

async function resolveSrc(value: string): Promise<string> {
  if (!value.startsWith("idb:")) return value;
  try {
    const id = value.slice(4);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open("maratour-admin", 1);
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains("files")) req.result.createObjectStore("files"); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction("files", "readonly");
      const req = tx.objectStore("files").get(id);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (!blob) return PLACEHOLDER_COVER;
    return URL.createObjectURL(blob);
  } catch {
    return PLACEHOLDER_COVER;
  }
}

/** card 3:4 · hero 4:5 (3:4 en escritorio) · thumb 3:4 · reel 9:16 */
export type PhotoRatio = "card" | "hero" | "thumb" | "reel";

interface Props {
  place: Pick<Place, "slug" | "name" | "imageUrl">;
  ratio?: PhotoRatio;
  /** Primer viewport: carga inmediata. El resto va con loading="lazy". */
  eager?: boolean;
  /** Foto decorativa (el texto cercano ya nombra el lugar): alt vacío. */
  decorative?: boolean;
  /** Otra imagen del mismo lugar (galería). Si no se da, se usa la portada. */
  src?: string;
  className?: string;
}

/**
 * Foto de un lugar dentro de un contenedor con aspect-ratio (nunca alto fijo).
 * - Skeleton celeste con brillo mientras carga y fundido al terminar (onLoad).
 * - Si el archivo no existe o falla (p. ej. sin conexión y sin caché),
 *   muestra el placeholder local en vez de una imagen rota.
 */
export function PlaceImage({
  place,
  ratio = "card",
  eager = false,
  decorative = false,
  src,
  className = "",
}: Props) {
  const wanted = src ?? place.imageUrl ?? getMedia(place.slug).cover;
  const [resolved, setResolved] = useState(wanted);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [wide, setWide] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const shown = failed ? PLACEHOLDER_COVER : resolved;

  useEffect(() => {
    let alive = true;
    let objectUrl: string | null = null;
    setFailed(false);
    setLoaded(false);
    setWide(false);
    setResolved(wanted.startsWith("idb:") ? PLACEHOLDER_COVER : wanted);
    if (wanted.startsWith("idb:")) {
      resolveSrc(wanted).then((url) => {
        if (!alive) { if (url.startsWith("blob:")) URL.revokeObjectURL(url); return; }
        if (url.startsWith("blob:")) objectUrl = url;
        setResolved(url);
      });
    } else {
      setResolved(wanted);
    }
    return () => { alive = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [wanted]);

  // Una imagen en caché puede terminar de cargar antes de que React escuche onLoad.
  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth > 0) {
      setLoaded(true);
      setWide(img.naturalWidth > img.naturalHeight * 1.15);
    }
  }, [shown]);

  return (
    <span className={`mt-photo mt-photo--${ratio}${loaded ? "" : " mt-skeleton"}${wide ? " is-wide" : ""} ${className}`.trim()}>
      <img
        ref={imgRef}
        className={`mt-fade-img${loaded ? " is-loaded" : ""}`}
        src={shown}
        alt={decorative ? "" : place.name}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        onLoad={(event) => {
          setLoaded(true);
          const img = event.currentTarget;
          setWide(img.naturalWidth > img.naturalHeight * 1.15);
        }}
        onError={() => {
          if (!failed) setFailed(true);
        }}
      />
    </span>
  );
}
