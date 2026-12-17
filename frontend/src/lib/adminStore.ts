/**
 * Panel admin (frontend-only): guarda cambios en localStorage/IndexedDB.
 * Las imágenes se guardan en IndexedDB como blobs y se referencian como idb:<id>.
 */
import { CATEGORIES as DEFAULT_CATEGORIES, type CategoryDef } from "../data/categories";
import { PLACE_MEDIA as DEFAULT_MEDIA, type PlaceMedia } from "../data/media";
import { EXTRA_PLACES } from "../data/catalog";
import type { Place } from "../types";

export type AdminCategory = CategoryDef & { hidden?: boolean; custom?: boolean };
export type AdminPlace = Place & { custom?: boolean; hidden?: boolean };

export interface AdminHeroSlide {
  slug: string;
  title: string;
  image: string;
  objectPosition: string;
}

export interface AdminHomeConfig {
  heroKicker: string;
  heroTitle: string;
  heroSubtitle: string;
  heroLead: string;
  heroSlides: AdminHeroSlide[];
  chinitaShowDate: boolean;
  chinitaAmbient: boolean;
  chinitaSound: boolean;
  chinitaParticleScale: number;
}

export interface AdminUI {
  exploreAnim: "fade-up" | "fade" | "zoom" | "slide" | "none";
  exploreStaggerMs: number;
  exploreDurationMs: number;
  homeHeroIntervalMs: number;
}

export interface AdminState {
  version: 1;
  categories: AdminCategory[];
  places: AdminPlace[];
  media: Record<string, PlaceMedia>;
  ui: AdminUI;
  home: AdminHomeConfig;
}

const DRAFT_KEY = "maratour-admin-v1";
const PUBLISHED_KEY = "maratour-admin-published-v1";
const DB_NAME = "maratour-admin";
const DB_STORE = "files";

export const DEFAULT_UI: AdminUI = {
  exploreAnim: "fade-up",
  exploreStaggerMs: 80,
  exploreDurationMs: 420,
  homeHeroIntervalMs: 5200,
};

export const DEFAULT_HOME: AdminHomeConfig = {
  heroKicker: "",
  heroTitle: "Maracaibo",
  heroSubtitle: "",
  heroLead: "",
  heroSlides: [
    { slug: "puente-rafael-urdaneta", title: "Puente General Rafael Urdaneta", image: "/media/sitios/puente-rafael-urdaneta/portada.jpg", objectPosition: "50% 54%" },
    { slug: "vereda-del-lago", title: "Vereda del Lago", image: "/media/sitios/vereda-del-lago/portada.jpg", objectPosition: "50% 48%" },
    { slug: "santa-lucia", title: "Barrio Santa Lucía", image: "/media/sitios/santa-lucia/portada.jpg", objectPosition: "50% 42%" },
    { slug: "paseo-del-lago", title: "Paseo del Lago", image: "/media/sitios/paseo-del-lago/portada.jpg", objectPosition: "50% 52%" },
  ],
  chinitaShowDate: true,
  chinitaAmbient: true,
  chinitaSound: false,
  chinitaParticleScale: 1,
};

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v));
}

function defaultState(): AdminState {
  return {
    version: 1,
    categories: clone(DEFAULT_CATEGORIES) as AdminCategory[],
    places: clone(EXTRA_PLACES) as AdminPlace[],
    media: clone(DEFAULT_MEDIA) as Record<string, PlaceMedia>,
    ui: { ...DEFAULT_UI },
    home: clone(DEFAULT_HOME),
  };
}

function normalizeState(parsed: Partial<AdminState> | null | undefined): AdminState {
  const base = defaultState();
  if (!parsed || typeof parsed !== "object") return base;
  const home = parsed.home && typeof parsed.home === "object" ? (parsed.home as Partial<AdminHomeConfig>) : {};
  return {
    version: 1,
    categories: Array.isArray(parsed.categories) && parsed.categories.length ? (parsed.categories as AdminCategory[]) : base.categories,
    places: Array.isArray(parsed.places) ? (parsed.places as AdminPlace[]) : base.places,
    media: parsed.media && typeof parsed.media === "object" ? (parsed.media as Record<string, PlaceMedia>) : base.media,
    ui: { ...base.ui, ...(parsed.ui || {}) },
    home: {
      ...base.home,
      ...home,
      heroSlides: Array.isArray(home.heroSlides) && home.heroSlides.length ? (home.heroSlides as AdminHeroSlide[]) : base.home.heroSlides,
    },
  };
}

function readState(key: string): AdminState | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return normalizeState(JSON.parse(raw) as Partial<AdminState>);
  } catch {
    return null;
  }
}

/** Config publicada (la que ven todos los dispositivos). */
export function loadAdminState(): AdminState {
  return readState(PUBLISHED_KEY) ?? readState(DRAFT_KEY) ?? defaultState();
}

/** Borrador local del editor admin (no publicado). */
export function loadAdminDraft(): AdminState {
  return readState(DRAFT_KEY) ?? readState(PUBLISHED_KEY) ?? defaultState();
}

/** Carga la config publicada del repo. Si hay borrador local, no lo pisa (preview del editor). */
export async function seedAdminStateFromRepo(): Promise<AdminState | null> {
  try {
    const res = await fetch(`/maratour-admin.json?v=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) return null;
    const json = (await res.json()) as Partial<AdminState>;
    const state = normalizeState(json);
    // Si este navegador tiene borrador local del admin, mantenemos la vista previa local.
    if (!localStorage.getItem(DRAFT_KEY)) {
      localStorage.setItem(PUBLISHED_KEY, JSON.stringify(state));
      window.dispatchEvent(new CustomEvent("maratour-admin-change"));
    }
    return state;
  } catch {
    return null;
  }
}

export async function loadRepoAdminState(): Promise<AdminState | null> {
  try {
    const res = await fetch(`/maratour-admin.json?v=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) return null;
    return normalizeState((await res.json()) as Partial<AdminState>);
  } catch {
    return null;
  }
}

/** Guarda borrador local del admin (no publica a otros dispositivos). */
export function saveAdminDraft(state: AdminState) {
  localStorage.setItem(DRAFT_KEY, JSON.stringify(state));
  // vista previa local en este dispositivo:
  localStorage.setItem(PUBLISHED_KEY, JSON.stringify(state));
  window.dispatchEvent(new CustomEvent("maratour-admin-change"));
}

export function saveAdminState(state: AdminState) {
  saveAdminDraft(state);
}

export function applyPublishedState(state: AdminState) {
  localStorage.setItem(PUBLISHED_KEY, JSON.stringify(state));
  window.dispatchEvent(new CustomEvent("maratour-admin-change"));
}

export function resetAdminDraft() {
  localStorage.removeItem(DRAFT_KEY);
  localStorage.removeItem(PUBLISHED_KEY);
  window.dispatchEvent(new CustomEvent("maratour-admin-change"));
}

export function resetAdminState() {
  resetAdminDraft();
}

export function subscribeAdmin(cb: () => void) {
  const handler = () => cb();
  window.addEventListener("maratour-admin-change", handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener("maratour-admin-change", handler);
    window.removeEventListener("storage", handler);
  };
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(DB_STORE)) db.createObjectStore(DB_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function putFile(file: Blob): Promise<string> {
  const db = await openDb();
  const id = `file-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(DB_STORE, "readwrite");
    tx.objectStore(DB_STORE).put(file, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
  return `idb:${id}`;
}

export async function getFileUrl(idbRef: string): Promise<string | null> {
  if (!idbRef.startsWith("idb:")) return idbRef;
  const id = idbRef.slice(4);
  try {
    const db = await openDb();
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(DB_STORE, "readonly");
      const req = tx.objectStore(DB_STORE).get(id);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (!blob) return null;
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

export async function resolveMediaValue(value: string | undefined | null): Promise<string | null> {
  if (!value) return null;
  if (value.startsWith("idb:")) return getFileUrl(value);
  return value;
}

export async function deleteFile(idbRef: string): Promise<void> {
  if (!idbRef.startsWith("idb:")) return;
  const id = idbRef.slice(4);
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(DB_STORE, "readwrite");
    tx.objectStore(DB_STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export function exportAdminState(state: AdminState): string {
  return JSON.stringify(state, null, 2);
}

export function importAdminState(raw: string): AdminState {
  const parsed = JSON.parse(raw) as Partial<AdminState>;
  const base = defaultState();
  const home = parsed.home && typeof parsed.home === "object" ? (parsed.home as Partial<AdminHomeConfig>) : {};
  const next: AdminState = {
    version: 1,
    categories: Array.isArray(parsed.categories) && parsed.categories.length ? (parsed.categories as AdminCategory[]) : base.categories,
    places: Array.isArray(parsed.places) ? (parsed.places as AdminPlace[]) : base.places,
    media: parsed.media && typeof parsed.media === "object" ? (parsed.media as Record<string, PlaceMedia>) : base.media,
    ui: { ...base.ui, ...(parsed.ui || {}) },
    home: {
      ...base.home,
      ...home,
      heroSlides: Array.isArray((home as any).heroSlides) && (home as any).heroSlides.length ? ((home as any).heroSlides as AdminHeroSlide[]) : base.home.heroSlides,
    },
  };
  saveAdminDraft(next);
  return next;
}

export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
}
