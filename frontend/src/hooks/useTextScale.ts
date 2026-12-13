import { useCallback, useEffect, useState } from "react";

export type TextScale = "normal" | "large" | "xlarge";

const STORAGE_KEY = "maratours.textScale";

const SCALE: Record<TextScale, string> = {
  normal: "100%",
  large: "112%",
  xlarge: "125%",
};

const ORDER: readonly TextScale[] = ["normal", "large", "xlarge"];

function readInitial(): TextScale {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "normal" || saved === "large" || saved === "xlarge") return saved;
  } catch {
    /* ignore */
  }
  return "normal";
}

function apply(scale: TextScale): void {
  // Escalar la raíz mantiene proporciones (la app usa rem/clamp) sin romper layout.
  document.documentElement.style.fontSize = SCALE[scale];
  document.documentElement.dataset.textScale = scale;
}

export function useTextScale() {
  const [scale, setScale] = useState<TextScale>(readInitial);

  useEffect(() => {
    apply(scale);
    try {
      window.localStorage.setItem(STORAGE_KEY, scale);
    } catch {
      /* ignore */
    }
  }, [scale]);

  const cycle = useCallback(() => {
    setScale((current) => ORDER[(ORDER.indexOf(current) + 1) % ORDER.length] ?? "normal");
  }, []);

  return { scale, cycle, label: SCALE[scale] };
}
