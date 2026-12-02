import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n/I18nProvider";
import { useModal } from "../hooks/useModal";
import { IconClose, IconExpand, IconPhone } from "./icons";
import "./PanoViewer.css";

interface Props {
  src: string;
  title: string;
  onClose: () => void;
}

type GyroState = "off" | "on" | "denied";

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const RAD = Math.PI / 180;
/** Lleva un ángulo en radianes al rango (-π, π]. */
const wrapPi = (a: number) => {
  let r = a % (2 * Math.PI);
  if (r > Math.PI) r -= 2 * Math.PI;
  if (r <= -Math.PI) r += 2 * Math.PI;
  return r;
};
/** Inclinación (grados arriba/abajo) que equivale a recorrer todo el desplazamiento vertical disponible. */
const PITCH_RANGE_DEG = 40;

/**
 * Hacia dónde apunta la parte de atrás del teléfono (la "ventana" por la que se mira) a partir de los
 * ángulos W3C alpha/beta/gamma (rotaciones Z-X'-Y''). Se usa la dirección y no alpha directo, porque con
 * el teléfono en vertical alpha se mezcla con gamma y salta cerca de beta = 90° (ahí se "buguea").
 * Devuelve rumbo (rad, aumenta al girar a la derecha) y elevación (rad, positivo = mirar hacia arriba).
 * No depende de la orientación de pantalla (girar la pantalla rota el teléfono sobre su eje Z).
 */
function lookAngles(alphaDeg: number, betaDeg: number, gammaDeg: number) {
  const a = alphaDeg * RAD;
  const b = betaDeg * RAD;
  const g = gammaDeg * RAD;
  // Eje Z del dispositivo (sale de la pantalla hacia el usuario) en coordenadas del mundo (E, N, arriba).
  const zx = Math.cos(a) * Math.sin(g) + Math.sin(a) * Math.sin(b) * Math.cos(g);
  const zy = Math.sin(a) * Math.sin(g) - Math.cos(a) * Math.sin(b) * Math.cos(g);
  const zz = Math.cos(b) * Math.cos(g);
  const fx = -zx;
  const fy = -zy;
  const fz = -zz;
  return { yaw: Math.atan2(fx, fy), pitch: Math.asin(clamp(fz, -1, 1)), horizontal: Math.hypot(fx, fy) };
}

/**
 * Visor panorámico sin librerías: dibuja la imagen en un <canvas> repetida en horizontal.
 * - Arrastrar con el dedo o el mouse, o flechas ← → con el teclado.
 * - Giroscopio (mover el teléfono). En iPhone pide permiso y requiere HTTPS.
 * - Giro lento automático hasta que el usuario interactúa (se respeta "reducir movimiento").
 *
 * Es una aproximación cilíndrica. Para una esfera real (arriba/abajo, zoom, modo visor VR)
 * el siguiente paso es Photo Sphere Viewer o three.js + WebXR (ver docs/PLAN_7_DIAS.md).
 */
export function PanoViewer({ src, title, onClose }: Props) {
  const { t } = useI18n();
  const closeRef = useModal<HTMLButtonElement>(onClose);
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const view = useRef({
    x: 0,
    pitch: 0,
    idle: true,
    // Giroscopio: objetivo (t) y valor suavizado (g). Yaw en radianes acumulados; pitch normalizado -1..1.
    tYaw: 0,
    gYaw: 0,
    tPitch: 0,
    gPitch: 0,
  });
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);

  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [gyro, setGyro] = useState<GyroState>("off");
  const gyroSupported =
    typeof window !== "undefined" &&
    "DeviceOrientationEvent" in window &&
    window.matchMedia("(pointer: coarse)").matches;

  // El botón "atrás" del navegador o del teléfono cierra el 360° y deja al usuario en Explorar
  // (no lo manda al inicio). Se añade una entrada al historial mientras el visor está abierto.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const backTimer = useRef<number | null>(null);
  useEffect(() => {
    // StrictMode monta, desmonta y vuelve a montar el efecto en desarrollo: si el back() del
    // desmontaje se ejecutara de inmediato, el visor se cerraría solo. Se aplaza y se cancela
    // cuando el efecto vuelve a montarse.
    if (backTimer.current !== null) {
      window.clearTimeout(backTimer.current);
      backTimer.current = null;
    }
    if (!(window.history.state as { mtPano?: boolean } | null)?.mtPano) {
      window.history.pushState({ mtPano: true }, "");
    }
    let closedByBack = false;
    const onPop = () => {
      closedByBack = true;
      onCloseRef.current();
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      // Cerrado con el botón X o Escape: se retira la entrada para no dejar un "atrás" vacío.
      if (closedByBack) return;
      backTimer.current = window.setTimeout(() => {
        backTimer.current = null;
        if ((window.history.state as { mtPano?: boolean } | null)?.mtPano) window.history.back();
      }, 0);
    };
  }, []);

  // Cargar la imagen
  useEffect(() => {
    setStatus("loading");
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setStatus(img.naturalWidth > 0 ? "ready" : "error");
    };
    img.onerror = () => setStatus("error");
    img.src = src;
    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [src]);

  // Bucle de dibujo
  useEffect(() => {
    if (status !== "ready") return;
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !wrap || !ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(wrap.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(wrap.clientHeight * dpr));
    };
    resize();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    if (observer) observer.observe(wrap);
    else window.addEventListener("resize", resize);

    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(now - last, 50);
      last = now;
      const img = imgRef.current;
      const v = view.current;
      if (img && img.naturalHeight > 0) {
        const h = canvas.height * 1.3;
        const w = img.naturalWidth * (h / img.naturalHeight);
        if (w > 0) {
          if (v.idle && !reduceMotion) v.x += (dt / 1000) * (w / 60); // vuelta completa en ~60 s
          const maxShift = (h - canvas.height) / 2;
          v.pitch = clamp(v.pitch, -maxShift, maxShift);
          // Suavizado exponencial del giroscopio (≈70 ms): quita el temblor sin dar sensación de retraso.
          const k = 1 - Math.exp(-dt / 70);
          v.gYaw += (v.tYaw - v.gYaw) * k;
          v.gPitch += (v.tPitch - v.gPitch) * k;
          const y = -maxShift + clamp(v.pitch + v.gPitch * maxShift, -maxShift, maxShift);
          const shiftX = v.x + v.gYaw * (w / (2 * Math.PI));
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          for (let x = -(((shiftX % w) + w) % w); x < canvas.width; x += w) {
            ctx.drawImage(img, x, y, w, h);
          }
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      observer?.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, [status]);

  // Giroscopio: la imagen queda "fija en el espacio" y el teléfono es la ventana (1 vuelta = 360°).
  useEffect(() => {
    if (gyro !== "on") return;
    const v = view.current;
    let lastYaw: number | null = null;
    let yawAcc = 0;
    let gotData = false;

    const onOrientation = (e: DeviceOrientationEvent) => {
      // Escritorio y sensores ausentes disparan un evento con todo en null: se ignora.
      if (e.alpha == null || e.beta == null || e.gamma == null) return;
      const { yaw, pitch, horizontal } = lookAngles(e.alpha, e.beta, e.gamma);
      if (!gotData) {
        gotData = true;
        v.idle = false;
        v.tYaw = 0;
        v.gYaw = 0;
      }
      // Apuntando casi recto arriba o abajo el rumbo no está definido: se conserva el último.
      if (horizontal > 0.2) {
        if (lastYaw != null) yawAcc += wrapPi(yaw - lastYaw);
        lastYaw = yaw;
        v.tYaw = yawAcc;
      }
      v.tPitch = clamp(pitch / (PITCH_RANGE_DEG * RAD), -1, 1);
    };
    window.addEventListener("deviceorientation", onOrientation);

    // Si en 2 s no llega ningún dato (sin sensor), se avisa en vez de dejar el botón "encendido" sin efecto.
    const watchdog = window.setTimeout(() => {
      if (!gotData) setGyro("denied");
    }, 2000);

    return () => {
      window.removeEventListener("deviceorientation", onOrientation);
      window.clearTimeout(watchdog);
      // Al volver al modo táctil, la vista se queda donde estaba (se funde el giro en el desplazamiento).
      const canvas = canvasRef.current;
      const img = imgRef.current;
      if (canvas && img && img.naturalHeight > 0) {
        const h = canvas.height * 1.3;
        const w = img.naturalWidth * (h / img.naturalHeight);
        const maxShift = (h - canvas.height) / 2;
        v.x += v.gYaw * (w / (2 * Math.PI));
        v.pitch = clamp(v.pitch + v.gPitch * maxShift, -maxShift, maxShift);
      }
      v.tYaw = v.gYaw = v.tPitch = v.gPitch = 0;
    };
  }, [gyro]);

  const toggleGyro = useCallback(async () => {
    if (gyro === "on") {
      setGyro("off");
      return;
    }
    const DOE = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<"granted" | "denied">;
    };
    try {
      if (typeof DOE.requestPermission === "function") {
        const result = await DOE.requestPermission(); // iPhone: debe venir de un toque
        if (result !== "granted") {
          setGyro("denied");
          return;
        }
      }
      setGyro("on");
    } catch {
      setGyro("denied");
    }
  }, [gyro]);

  const pxRatio = () => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    return wrap && canvas && wrap.clientWidth > 0 ? canvas.width / wrap.clientWidth : 1;
  };

  const [zoom, setZoom] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === rootRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = () => {
    const root = rootRef.current;
    if (!root) return;
    if (document.fullscreenElement) void document.exitFullscreen?.();
    else void root.requestFullscreen?.().catch(() => undefined);
  };

  return (
    <div ref={rootRef} className="mtp" role="dialog" aria-modal="true" aria-label={t("pano.dialog", { title })}>
      <div className="mtp__frame">
        <div
          ref={wrapRef}
          className="mtp__stage"
          tabIndex={0}
          aria-label={t("pano.drag")}
          onPointerDown={(e) => {
            drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
            view.current.idle = false;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d || d.id !== e.pointerId) return;
            const r = pxRatio();
            view.current.x -= (e.clientX - d.x) * r;
            view.current.pitch += (e.clientY - d.y) * r;
            drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") view.current.x -= 80;
            if (e.key === "ArrowRight") view.current.x += 80;
            if (e.key === "+" || e.key === "=") setZoom((z) => Math.min(2, z + 0.25));
            if (e.key === "-") setZoom((z) => Math.max(1, z - 0.25));
            view.current.idle = false;
          }}
        >
          <canvas
            ref={canvasRef}
            className="mtp__canvas"
            style={{ transform: `scale(${zoom})` }}
            role="img"
            aria-label={t("pano.canvas", { title })}
          />
          {status === "loading" && (
            <p className="mtp__msg" role="status">
              <span className="mt-spinner" aria-hidden="true" />
              {t("pano.loading")}
            </p>
          )}
          {status === "error" && (
            <p className="mtp__msg" role="alert">
              {t("pano.error")}
            </p>
          )}
        </div>

        <div className="mtp__top glass glass--pill">
          <span className="mtp__title">{title} · 360°</span>
          <button ref={closeRef} type="button" className="mtp__icon mt-press" onClick={onClose} aria-label={t("pano.close")}>
            <IconClose width={20} height={20} />
          </button>
        </div>

        <div className="mtp__zoom glass glass--pill" role="group" aria-label={t("pano.zoom")}>
          <button type="button" className="mtp__icon mt-press" onClick={() => setZoom((z) => Math.min(2, z + 0.25))} aria-label={t("map.zoomIn")} disabled={zoom >= 2}>
            +
          </button>
          <button type="button" className="mtp__icon mt-press" onClick={() => setZoom((z) => Math.max(1, z - 0.25))} aria-label={t("map.zoomOut")} disabled={zoom <= 1}>
            −
          </button>
          <button type="button" className="mtp__icon mt-press" onClick={toggleFullscreen} aria-pressed={fullscreen} aria-label={fullscreen ? t("pano.exitFullscreen") : t("pano.fullscreen")}>
            <IconExpand width={18} height={18} />
          </button>
        </div>
      </div>

      <div className="mtp__bottom glass glass--pill">
        <span className="mtp__hint">
          <IconPhone width={16} height={16} />
          {gyro === "on" ? t("pano.move") : t("pano.drag")}
        </span>
        {gyroSupported && (
          <button type="button" className="mt-btn mt-btn--sun mt-btn--sm" onClick={toggleGyro} aria-pressed={gyro === "on"}>
            {gyro === "on" ? t("pano.useTouch") : t("pano.useMotion")}
          </button>
        )}
        {gyro === "denied" && (
          <span className="mtp__hint mtp__hint--warn" role="status">
            {t("pano.denied")}
          </span>
        )}
      </div>
    </div>
  );
}
