import { useEffect, useMemo, useState } from "react";
import { getMedia } from "../config/media";
import {
  CategoryIcon,
  IconArrowDown,
  IconArrowLeft,
  IconArrowRight,
  IconArrowUp,
  IconCamera,
  IconCheck,
  IconDownload,
  IconExternal,
  IconEye,
  IconEyeOff,
  IconGrid,
  IconHome,
  IconLayers,
  IconLock,
  IconLogout,
  IconMapPin,
  IconSearch,
  IconSparkles,
  type CategoryIconName,
} from "../components/icons";
import {
  exportAdminState,
  getFileUrl,
  importAdminState,
  applyPublishedState,
  loadAdminDraft,
  loadRepoAdminState,
  putFile,
  resetAdminDraft,
  saveAdminDraft,
  slugify,
  type AdminCategory,
  type AdminPlace,
  type AdminState,
} from "../lib/adminStore";
import type { Place } from "../types";
import "./AdminPage.css";

type Tab = "inicio" | "categorias" | "lugares" | "fotos" | "ajustes" | "respaldo";
type PlaceFilter = "all" | "edited" | "hidden";

interface Props {
  places: readonly Place[];
  onOpenPlace: (slug: string) => void;
}

const ICONS: readonly { value: CategoryIconName; label: string }[] = [
  { value: "compass", label: "Brújula" },
  { value: "landmark", label: "Monumento / Plaza" },
  { value: "bank", label: "Patrimonio / Banco" },
  { value: "tree", label: "Árbol" },
  { value: "scroll", label: "Pergamino / Historia" },
  { value: "palette", label: "Paleta / Arte" },
  { value: "church", label: "Templo / Fe" },
  { value: "museum", label: "Museo" },
  { value: "columns", label: "Columnas / Cultura" },
  { value: "leaf", label: "Hoja / Naturaleza" },
  { value: "waves", label: "Olas / Lago" },
  { value: "utensils", label: "Cubiertos / Gastronomía" },
  { value: "bag", label: "Bolsa / Compras" },
  { value: "cross", label: "Cruz / Salud" },
  { value: "heartPulse", label: "Pulso / Salud" },
  { value: "cap", label: "Birrete / Educación" },
  { value: "ball", label: "Pelota / Deportes" },
  { value: "trophy", label: "Trofeo / Deportes" },
  { value: "moon", label: "Luna / Noche" },
  { value: "martini", label: "Copa / Noche" },
  { value: "bed", label: "Cama / Hospedaje" },
  { value: "bus", label: "Bus / Transporte" },
  { value: "tower", label: "Torre / Ciudad" },
  { value: "drafting", label: "Arquitectura" },
  { value: "building", label: "Edificio" },
  { value: "music", label: "Música" },
];

const GROUPS: readonly { value: AdminCategory["group"]; label: string }[] = [
  { value: "cultura", label: "Cultura e historia" },
  { value: "sabores", label: "Sabores y vida" },
  { value: "aire", label: "Aire libre" },
  { value: "ciudad", label: "Ciudad práctica" },
];

const TABS: readonly {
  id: Tab;
  label: string;
  hint: string;
  icon: typeof IconHome;
}[] = [
  { id: "inicio", label: "Inicio", hint: "Hero y Chinita", icon: IconHome },
  { id: "categorias", label: "Categorías", hint: "Temas de Explorar", icon: IconGrid },
  { id: "lugares", label: "Lugares", hint: "Fichas y textos", icon: IconMapPin },
  { id: "fotos", label: "Fotos y medios", hint: "Portadas, 360° y video", icon: IconCamera },
  { id: "ajustes", label: "Animaciones", hint: "Ritmo y acceso", icon: IconSparkles },
  { id: "respaldo", label: "Respaldo", hint: "Exportar JSON", icon: IconLayers },
];

const POS_PRESETS = [
  { label: "Arriba", value: "50% 25%" },
  { label: "Centro", value: "50% 50%" },
  { label: "Abajo", value: "50% 72%" },
] as const;

function emptyPlace(): AdminPlace {
  const id = `nuevo-${Date.now().toString(36)}`;
  return {
    slug: id,
    name: "Nuevo lugar",
    category: "historia",
    categoryName: "Historia y patrimonio",
    shortDescription: "",
    history: "",
    address: "Maracaibo, Venezuela",
    latitude: 10.6666,
    longitude: -71.6124,
    coordsVerified: false,
    imageUrl: null,
    panoUrl: null,
    tags: [],
    sector: "publico",
    media: [],
    custom: true,
    hidden: false,
  } as AdminPlace;
}

function IdbImage({ value, alt, className }: { value?: string; alt?: string; className?: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    let objectUrl: string | null = null;
    if (!value) {
      setSrc(null);
      return;
    }
    if (!value.startsWith("idb:")) {
      setSrc(value);
      return;
    }
    getFileUrl(value).then((url) => {
      if (!alive) {
        if (url?.startsWith("blob:")) URL.revokeObjectURL(url);
        return;
      }
      if (url?.startsWith("blob:")) objectUrl = url;
      setSrc(url);
    });
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [value]);

  if (!src) return <div className="adm-media-empty">Sin vista previa</div>;
  return <img className={className || "adm-media-preview"} src={src} alt={alt || ""} />;
}

function IdbVideo({ value }: { value?: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    let objectUrl: string | null = null;
    if (!value) {
      setSrc(null);
      return;
    }
    if (!value.startsWith("idb:")) {
      setSrc(value);
      return;
    }
    getFileUrl(value).then((url) => {
      if (!alive) {
        if (url?.startsWith("blob:")) URL.revokeObjectURL(url);
        return;
      }
      if (url?.startsWith("blob:")) objectUrl = url;
      setSrc(url);
    });
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [value]);

  if (!src) return <div className="adm-media-empty">Sin video</div>;
  return <video className="adm-media-preview" src={src} controls preload="metadata" />;
}

export function AdminPage({ places, onOpenPlace }: Props) {
  const [pin, setPin] = useState(() => localStorage.getItem("maratour-admin-pin") || "maratour");
  const [pinInput, setPinInput] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [authed, setAuthed] = useState(() => sessionStorage.getItem("maratour-admin-auth") === "1");
  const [tab, setTab] = useState<Tab>("inicio");
  const [state, setState] = useState<AdminState>(() => loadAdminDraft());
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<string>("all");
  const [placeFilter, setPlaceFilter] = useState<PlaceFilter>("all");
  const [selectedSlug, setSelectedSlug] = useState<string>("");
  const [notice, setNotice] = useState("");
  const [animReplay, setAnimReplay] = useState(0);

  useEffect(() => {
    saveAdminDraft(state);
  }, [state]);

  const categories = state.categories;
  const customSlugs = useMemo(() => new Set(state.places.map((p) => p.slug)), [state.places]);
  const baseSlugs = useMemo(() => new Set(places.map((p) => p.slug)), [places]);

  const mergedPlaces = useMemo(() => {
    const bySlug = new Map<string, AdminPlace>();
    for (const p of places) bySlug.set(p.slug, { ...(p as AdminPlace) });
    for (const p of state.places) {
      bySlug.set(p.slug, { ...bySlug.get(p.slug), ...p, custom: true } as AdminPlace);
    }
    return Array.from(bySlug.values()).sort((a, b) => a.name.localeCompare(b.name, "es"));
  }, [places, state.places]);

  const filteredPlaces = useMemo(() => {
    const q = query.trim().toLowerCase();
    return mergedPlaces.filter((p) => {
      if (catFilter !== "all" && p.category !== catFilter) return false;
      if (placeFilter === "edited" && !customSlugs.has(p.slug)) return false;
      if (placeFilter === "hidden" && !p.hidden) return false;
      if (!q) return true;
      return [p.name, p.slug, p.category, p.address].join(" ").toLowerCase().includes(q);
    });
  }, [mergedPlaces, query, catFilter, placeFilter, customSlugs]);

  const selectedPlace =
    mergedPlaces.find((p) => p.slug === selectedSlug) || filteredPlaces[0] || mergedPlaces[0];
  const selectedMedia = (selectedPlace && state.media[selectedPlace.slug]) || {};
  const defaultPlaceMedia = selectedPlace ? getMedia(selectedPlace.slug) : null;

  function flash(msg: string) {
    setNotice(msg);
    window.setTimeout(() => setNotice(""), 2600);
  }

  function update(mut: (draft: AdminState) => void) {
    setState((prev) => {
      const next = structuredClone(prev);
      mut(next);
      return next;
    });
  }

  function saveCategory(index: number, patch: Partial<AdminCategory>) {
    update((d) => {
      d.categories[index] = { ...d.categories[index], ...patch } as AdminCategory;
    });
  }

  function addCategory() {
    update((d) => {
      const n = d.categories.length + 1;
      d.categories.push({
        slug: `nueva-${n}` as any,
        nameKey: "category.plazas" as any,
        label: `Nueva categoría ${n}`,
        icon: "compass" as any,
        from: "#1b7fb8",
        to: "#4fc3f7",
        soft: "#eaf7ff",
        blurb: "Descripción corta.",
        group: "cultura",
        custom: true,
      } as AdminCategory);
    });
    flash("Categoría creada.");
  }

  function removeCategory(index: number) {
    const cat = categories[index];
    if (!cat) return;
    if (!confirm(`¿Eliminar la categoría "${cat.label || cat.slug}"?`)) return;
    update((d) => {
      d.categories.splice(index, 1);
    });
    flash("Categoría eliminada.");
  }

  function upsertPlace(place: AdminPlace) {
    update((d) => {
      const i = d.places.findIndex((p) => p.slug === place.slug);
      if (i >= 0) d.places[i] = { ...d.places[i], ...place };
      else d.places.push(place);
    });
  }

  function patchSelectedPlace(patch: Partial<AdminPlace>) {
    if (!selectedPlace) return;
    const next = { ...selectedPlace, ...patch } as AdminPlace;
    upsertPlace(next);
    setSelectedSlug(next.slug);
  }

  function discardPlaceEdits(slug: string) {
    const isBase = baseSlugs.has(slug);
    const msg = isBase
      ? "¿Descartar las ediciones locales de este lugar y volver al original?"
      : "¿Eliminar este lugar personalizado?";
    if (!confirm(msg)) return;
    update((d) => {
      d.places = d.places.filter((p) => p.slug !== slug);
    });
    flash(isBase ? "Ediciones locales descartadas." : "Lugar eliminado.");
  }

  async function handleUpload(kind: "image" | "gallery" | "pano" | "video", files: FileList | null) {
    if (!files || !selectedPlace) return;
    const slug = selectedPlace.slug;
    if (kind === "gallery") {
      const urls: string[] = [];
      for (const file of Array.from(files)) urls.push(await putFile(file));
      update((d) => {
        const m = { ...(d.media[slug] || {}) };
        m.gallery = [...(m.gallery || []), ...urls];
        d.media[slug] = m;
      });
    } else {
      const file = files[0];
      if (!file) return;
      const url = await putFile(file);
      update((d) => {
        const m = { ...(d.media[slug] || {}) };
        (m as any)[kind] = url;
        d.media[slug] = m;
      });
    }
    flash("Archivo guardado localmente en este navegador.");
  }

  function setMediaUrl(kind: "image" | "pano" | "video", slug: string, value: string) {
    update((d) => {
      const m = { ...(d.media[slug] || {}) };
      if (!value.trim()) delete (m as any)[kind];
      else (m as any)[kind] = value.trim();
      d.media[slug] = m;
    });
  }

  function removeMedia(kind: "image" | "pano" | "video", slug: string) {
    update((d) => {
      const m = { ...(d.media[slug] || {}) };
      delete (m as any)[kind];
      d.media[slug] = m;
    });
  }

  function removeGalleryItem(slug: string, idx: number) {
    update((d) => {
      const m = { ...(d.media[slug] || {}) };
      m.gallery = (m.gallery || []).filter((_, i) => i !== idx);
      d.media[slug] = m;
    });
  }

  function addPlace() {
    const p = emptyPlace();
    update((d) => {
      d.places.push(p);
    });
    setSelectedSlug(p.slug);
    setCatFilter("all");
    setPlaceFilter("all");
    setQuery("");
    setTab("lugares");
    flash("Lugar creado. Completa sus datos a la derecha.");
  }

  function doExport(name = "maratour-admin.json") {
    const blob = new Blob([exportAdminState(state)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
    flash(
      name === "maratour-admin.json"
        ? "Config descargada. Colócala en frontend/public/maratour-admin.json."
        : "Respaldo exportado."
    );
  }

  async function doImport(file: File | null) {
    if (!file) return;
    const text = await file.text();
    try {
      const next = importAdminState(text);
      setState(next);
      flash("Respaldo JSON importado correctamente.");
    } catch {
      flash("No se pudo leer ese archivo JSON.");
    }
  }

  function updateHome(mut: (home: AdminState["home"]) => void) {
    update((d) => {
      mut(d.home);
    });
  }

  function setHeroSlide(index: number, patch: Partial<AdminState["home"]["heroSlides"][number]>) {
    update((d) => {
      const prev = d.home.heroSlides[index];
      if (!prev) return;
      d.home.heroSlides[index] = { ...prev, ...patch } as AdminState["home"]["heroSlides"][number];
    });
  }

  function moveHeroSlide(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= state.home.heroSlides.length) return;
    update((d) => {
      const arr = [...d.home.heroSlides];
      const [item] = arr.splice(index, 1);
      if (item) arr.splice(target, 0, item);
      d.home.heroSlides = arr;
    });
  }

  function addHeroSlide() {
    update((d) => {
      d.home.heroSlides.push({
        slug: "vereda-del-lago",
        title: "Vereda del Lago",
        image: "/media/sitios/vereda-del-lago/portada.jpg",
        objectPosition: "50% 48%",
      });
    });
    flash("Slide agregado al hero.");
  }

  function removeHeroSlide(index: number) {
    if (state.home.heroSlides.length <= 1) {
      flash("Debe quedar al menos un slide en el hero.");
      return;
    }
    update((d) => {
      d.home.heroSlides = d.home.heroSlides.filter((_, i) => i !== index);
    });
  }

  async function uploadHeroSlideImage(index: number, file: File | null) {
    if (!file) return;
    const url = await putFile(file);
    setHeroSlide(index, { image: url });
    flash("Imagen del hero guardada.");
  }

  const visibleCategories = categories.filter((c) => !c.hidden).length;
  const hiddenPlacesCount = mergedPlaces.filter((p) => p.hidden).length;
  const customPlacesCount = state.places.length;
  const mediaCount = Object.values(state.media).reduce(
    (n, m) => n + (m.image ? 1 : 0) + (m.gallery?.length || 0) + (m.pano ? 1 : 0) + (m.video ? 1 : 0),
    0
  );
  const storageKb = useMemo(() => Math.max(1, Math.round(JSON.stringify(state).length / 1024)), [state]);

  if (!authed) {
    return (
      <main className="adm-page">
        <div className="adm-gate-wrap">
          <div className="adm-gate">
            <div className="adm-gate__head">
              <img className="adm-gate__logo" src="/img/logo-emblema-192.png" alt="" width={48} height={48} />
              <div>
                <p className="adm-kicker">MaraTour · Local</p>
                <h1 className="adm-gate__title">Panel de administración</h1>
              </div>
            </div>
            <p className="adm-lead">
              Edita textos del inicio, categorías, lugares, fotos y animaciones en este navegador sin tocar código ni base de datos.
            </p>
            <form
              className="adm-gate__form"
              onSubmit={(e) => {
                e.preventDefault();
                if (pinInput === pin) {
                  sessionStorage.setItem("maratour-admin-auth", "1");
                  setAuthed(true);
                } else {
                  flash("PIN incorrecto.");
                }
              }}
            >
              <label className="adm-field">
                <span>PIN de acceso</span>
                <div className="adm-pin-wrap">
                  <IconLock width={18} height={18} aria-hidden="true" />
                  <input
                    className="adm-input adm-input--plain"
                    type={showPin ? "text" : "password"}
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder="Escribe tu PIN"
                    aria-label="PIN"
                    autoFocus
                  />
                  <button
                    type="button"
                    className="adm-pin-eye"
                    onClick={() => setShowPin((v) => !v)}
                    aria-label={showPin ? "Ocultar PIN" : "Ver PIN"}
                  >
                    {showPin ? <IconEyeOff width={18} height={18} /> : <IconEye width={18} height={18} />}
                  </button>
                </div>
              </label>
              <div className="adm-gate__actions">
                <button className="adm-btn adm-btn--primary" type="submit">
                  Entrar al panel
                  <IconArrowRight width={16} height={16} />
                </button>
                <a className="adm-btn adm-btn--ghost" href="#/inicio">
                  <IconArrowLeft width={16} height={16} />
                  Volver al sitio
                </a>
              </div>
            </form>
            {notice && <p className="adm-notice adm-notice--inline">{notice}</p>}
            <p className="adm-muted">
              PIN inicial: <code>maratour</code>. Se guarda localmente en este navegador.
            </p>
          </div>
        </div>
      </main>
    );
  }

  const currentTab = TABS.find((t) => t.id === tab) ?? TABS[0]!;

  return (
    <main className="adm-page">
      <div className="adm-shell">
        <aside className="adm-sidebar">
          <a className="adm-brand" href="#/inicio">
            <img className="adm-brand__img" src="/img/logo-emblema-192.png" alt="" width={42} height={42} />
            <div>
              <strong className="adm-brand__name">MaraTour</strong>
              <span className="adm-brand__sub">Admin local · sin BD</span>
            </div>
          </a>

          <nav className="adm-nav" aria-label="Secciones del admin">
            {TABS.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  className={`adm-nav__item${tab === t.id ? " is-active" : ""}`}
                  onClick={() => setTab(t.id)}
                >
                  <span className="adm-nav__icon" aria-hidden="true">
                    <Icon width={18} height={18} />
                  </span>
                  <span className="adm-nav__copy">
                    <strong>{t.label}</strong>
                    <small>{t.hint}</small>
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="adm-sidebar__foot">
            <div className="adm-autosave">
              <IconCheck width={14} height={14} aria-hidden="true" />
              <span>Guardado automático local ({storageKb} KB)</span>
            </div>
            <button
              className="adm-btn adm-btn--ghost"
              type="button"
              onClick={() => {
                sessionStorage.removeItem("maratour-admin-auth");
                setAuthed(false);
                setPinInput("");
              }}
            >
              <IconLogout width={16} height={16} />
              Bloquear panel
            </button>
          </div>
        </aside>

        <div className="adm-main">
          <header className="adm-topbar">
            <div>
              <p className="adm-kicker">Modo edición local</p>
              <h1 className="adm-title">{currentTab.label}</h1>
              <p className="adm-lead">{currentTab.hint} · Los cambios se aplican al instante en este dispositivo.</p>
            </div>
            <div className="adm-topbar__actions">
              <button className="adm-btn" type="button" onClick={() => { window.location.hash = "#/inicio"; }}>
                <IconExternal width={16} height={16} />
                Inicio
              </button>
              <button className="adm-btn" type="button" onClick={() => { window.location.hash = "#/explorar"; }}>
                <IconGrid width={16} height={16} />
                Explorar
              </button>
              <button className="adm-btn adm-btn--primary" type="button" onClick={() => doExport("maratour-admin.json")}>
                <IconDownload width={16} height={16} />
                Descargar config
              </button>
            </div>
          </header>

          <section className="adm-stats" aria-label="Resumen rápido">
            <div className="adm-stat">
              <span className="adm-stat__icon adm-stat__icon--sky"><IconGrid width={18} height={18} /></span>
              <div>
                <span className="adm-stat__label">Categorías activas</span>
                <strong className="adm-stat__value">{visibleCategories} <small>/ {categories.length}</small></strong>
              </div>
            </div>
            <div className="adm-stat">
              <span className="adm-stat__icon adm-stat__icon--sun"><IconMapPin width={18} height={18} /></span>
              <div>
                <span className="adm-stat__label">Lugares en catálogo</span>
                <strong className="adm-stat__value">{mergedPlaces.length} <small>({customPlacesCount} edit. · {hiddenPlacesCount} ocultos)</small></strong>
              </div>
            </div>
            <div className="adm-stat">
              <span className="adm-stat__icon adm-stat__icon--rose"><IconCamera width={18} height={18} /></span>
              <div>
                <span className="adm-stat__label">Medios personalizados</span>
                <strong className="adm-stat__value">{mediaCount} <small>archivos/URLs</small></strong>
              </div>
            </div>
            <div className="adm-stat">
              <span className="adm-stat__icon adm-stat__icon--mint"><IconSparkles width={18} height={18} /></span>
              <div>
                <span className="adm-stat__label">Animación Explorar</span>
                <strong className="adm-stat__value">{state.ui.exploreAnim} <small>{state.ui.exploreDurationMs} ms</small></strong>
              </div>
            </div>
          </section>

          {notice && (
            <div className="adm-notice" role="status" aria-live="polite">
              <IconCheck width={16} height={16} />
              <span>{notice}</span>
            </div>
          )}

          {tab === "inicio" && (
            <section className="adm-panel">
              <div className="adm-panel__head">
                <div>
                  <h2>Banner Hero (primera vista)</h2>
                  <p>Personaliza los textos principales y los 4 destinos destacados del banner inicial.</p>
                </div>
                <div className="adm-head-btns">
                  <button
                    className="adm-btn"
                    type="button"
                    onClick={() => {
                      updateHome((h) => {
                        h.heroKicker = "";
                        h.heroTitle = "Maracaibo";
                        h.heroSubtitle = "";
                        h.heroLead = "";
                      });
                      flash("Textos del hero restablecidos al idioma automático.");
                    }}
                  >
                    Usar textos por defecto
                  </button>
                  <button className="adm-btn adm-btn--primary" type="button" onClick={addHeroSlide}>
                    + Agregar slide
                  </button>
                </div>
              </div>

              <div className="adm-card">
                <h3 className="adm-card__title">Textos del hero</h3>
                <div className="adm-card__grid">
                  <label className="adm-field">
                    <span>Kicker superior</span>
                    <input
                      className="adm-input"
                      value={state.home.heroKicker}
                      placeholder="Maracaibo · Zulia (automático por idioma)"
                      onChange={(e) => updateHome((h) => { h.heroKicker = e.target.value; })}
                    />
                  </label>
                  <label className="adm-field">
                    <span>Título principal</span>
                    <input
                      className="adm-input"
                      value={state.home.heroTitle}
                      placeholder="Maracaibo"
                      onChange={(e) => updateHome((h) => { h.heroTitle = e.target.value; })}
                    />
                  </label>
                  <label className="adm-field adm-field--full">
                    <span>Subtítulo</span>
                    <input
                      className="adm-input"
                      value={state.home.heroSubtitle}
                      placeholder="Tierra del Sol Amada (automático por idioma)"
                      onChange={(e) => updateHome((h) => { h.heroSubtitle = e.target.value; })}
                    />
                  </label>
                  <label className="adm-field adm-field--full">
                    <span>Descripción breve</span>
                    <textarea
                      className="adm-input adm-textarea"
                      value={state.home.heroLead}
                      placeholder="Gente, sabor y paisajes... (automático por idioma)"
                      onChange={(e) => updateHome((h) => { h.heroLead = e.target.value; })}
                    />
                  </label>
                </div>
              </div>

              <div className="adm-list">
                {state.home.heroSlides.map((slide, index) => (
                  <article className="adm-card adm-slide-card" key={`${slide.slug}-${index}`}>
                    <div className="adm-slide-card__head">
                      <span className="adm-pill-badge">Slide {String(index + 1).padStart(2, "0")}</span>
                      <div className="adm-slide-card__order">
                        <button
                          className="adm-btn adm-btn--small"
                          type="button"
                          disabled={index === 0}
                          onClick={() => moveHeroSlide(index, -1)}
                          aria-label="Subir slide"
                        >
                          <IconArrowUp width={14} height={14} />
                        </button>
                        <button
                          className="adm-btn adm-btn--small"
                          type="button"
                          disabled={index === state.home.heroSlides.length - 1}
                          onClick={() => moveHeroSlide(index, 1)}
                          aria-label="Bajar slide"
                        >
                          <IconArrowDown width={14} height={14} />
                        </button>
                        <button
                          className="adm-btn adm-btn--small adm-btn--danger"
                          type="button"
                          onClick={() => removeHeroSlide(index)}
                        >
                          Eliminar
                        </button>
                      </div>
                    </div>

                    <div className="adm-slide-grid">
                      <div className="adm-slide-preview">
                        <IdbImage value={slide.image} alt={slide.title || `Slide ${index + 1}`} />
                        <div className="adm-media-actions">
                          <label className="adm-btn adm-btn--small">
                            Subir foto
                            <input
                              type="file"
                              accept="image/*"
                              hidden
                              onChange={(e) => uploadHeroSlideImage(index, e.target.files?.[0] || null)}
                            />
                          </label>
                        </div>
                      </div>

                      <div className="adm-card__grid">
                        <label className="adm-field">
                          <span>Vincular con lugar del catálogo</span>
                          <select
                            className="adm-input"
                            value={mergedPlaces.some((p) => p.slug === slide.slug) ? slide.slug : ""}
                            onChange={(e) => {
                              const picked = mergedPlaces.find((p) => p.slug === e.target.value);
                              if (!picked) return;
                              setHeroSlide(index, {
                                slug: picked.slug,
                                title: picked.name,
                                image: state.media[picked.slug]?.image || picked.imageUrl || getMedia(picked.slug).cover || slide.image,
                              });
                            }}
                          >
                            <option value="">-- Elegir lugar --</option>
                            {mergedPlaces.map((p) => (
                              <option key={p.slug} value={p.slug}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="adm-field">
                          <span>Título visible en dock</span>
                          <input
                            className="adm-input"
                            value={slide.title}
                            onChange={(e) => setHeroSlide(index, { title: e.target.value })}
                          />
                        </label>
                        <label className="adm-field">
                          <span>Slug destino</span>
                          <input
                            className="adm-input"
                            value={slide.slug}
                            placeholder="ej. vereda-del-lago"
                            onChange={(e) => setHeroSlide(index, { slug: e.target.value })}
                          />
                        </label>
                        <div className="adm-field">
                          <span>Encuadre (object-position)</span>
                          <div className="adm-inline-row">
                            <input
                              className="adm-input"
                              value={slide.objectPosition}
                              placeholder="50% 50%"
                              onChange={(e) => setHeroSlide(index, { objectPosition: e.target.value })}
                            />
                            {POS_PRESETS.map((pos) => (
                              <button
                                key={pos.value}
                                type="button"
                                className={`adm-chip-btn${slide.objectPosition === pos.value ? " is-active" : ""}`}
                                onClick={() => setHeroSlide(index, { objectPosition: pos.value })}
                              >
                                {pos.label}
                              </button>
                            ))}
                          </div>
                        </div>
                        <label className="adm-field adm-field--full">
                          <span>Ruta o URL de imagen</span>
                          <input
                            className="adm-input"
                            value={slide.image.startsWith("idb:") ? "(imagen guardada en IndexedDB local)" : slide.image}
                            onChange={(e) => setHeroSlide(index, { image: e.target.value })}
                          />
                        </label>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              <div className="adm-card">
                <h3 className="adm-card__title">Sección interactiva de la Chinita, maracas y cuatro</h3>
                <div className="adm-toggle-grid">
                  <label className="adm-switch-row">
                    <span>
                      <strong>Mostrar fecha del 18 de noviembre</strong>
                      <small>Insignia inferior del Día de la Chinita</small>
                    </span>
                    <input
                      type="checkbox"
                      checked={state.home.chinitaShowDate}
                      onChange={(e) => updateHome((h) => { h.chinitaShowDate = e.target.checked; })}
                    />
                  </label>
                  <label className="adm-switch-row">
                    <span>
                      <strong>Ambiente luminoso animado</strong>
                      <small>Destellos de fondo y animación de entrada</small>
                    </span>
                    <input
                      type="checkbox"
                      checked={state.home.chinitaAmbient}
                      onChange={(e) => updateHome((h) => { h.chinitaAmbient = e.target.checked; })}
                    />
                  </label>
                  <label className="adm-switch-row">
                    <span>
                      <strong>Sonido activo por defecto</strong>
                      <small>Audio sintetizado al interactuar</small>
                    </span>
                    <input
                      type="checkbox"
                      checked={state.home.chinitaSound}
                      onChange={(e) => updateHome((h) => { h.chinitaSound = e.target.checked; })}
                    />
                  </label>
                  <label className="adm-field">
                    <span>Escala de partículas ({state.home.chinitaParticleScale.toFixed(1)}×)</span>
                    <input
                      className="adm-range"
                      type="range"
                      min={0.6}
                      max={1.6}
                      step={0.1}
                      value={state.home.chinitaParticleScale}
                      onChange={(e) => updateHome((h) => { h.chinitaParticleScale = Number(e.target.value); })}
                    />
                  </label>
                </div>
              </div>
            </section>
          )}

          {tab === "categorias" && (
            <section className="adm-panel">
              <div className="adm-panel__head">
                <div>
                  <h2>Categorías de Explorar</h2>
                  <p>Edita nombre, colores, ícono o visibilidad con vista previa en vivo.</p>
                </div>
                <button className="adm-btn adm-btn--primary" type="button" onClick={addCategory}>
                  + Nueva categoría
                </button>
              </div>
              <div className="adm-cat-grid">
                {categories.map((cat, index) => (
                  <article className={`adm-card adm-cat-card${cat.hidden ? " is-hidden" : ""}`} key={`${cat.slug}-${index}`}>
                    <div className="adm-cat-card__top">
                      <span
                        className="adm-cat-pill-preview"
                        style={{
                          ["--cf" as string]: cat.from,
                          ["--ct" as string]: cat.to,
                          ["--cs" as string]: cat.soft,
                        }}
                      >
                        <span className="adm-cat-pill-preview__icon">
                          <CategoryIcon name={cat.icon} width={16} height={16} />
                        </span>
                        <span>{cat.label || cat.slug}</span>
                      </span>
                      <label className="adm-check">
                        <input
                          type="checkbox"
                          checked={!cat.hidden}
                          onChange={(e) => saveCategory(index, { hidden: !e.target.checked })}
                        />
                        {cat.hidden ? "Oculta" : "Visible"}
                      </label>
                    </div>

                    <div className="adm-card__grid">
                      <label className="adm-field">
                        <span>Nombre visible</span>
                        <input
                          className="adm-input"
                          value={cat.label || ""}
                          placeholder={cat.slug}
                          onChange={(e) => saveCategory(index, { label: e.target.value })}
                        />
                      </label>
                      <label className="adm-field">
                        <span>Slug</span>
                        <input
                          className="adm-input"
                          value={cat.slug}
                          onChange={(e) => saveCategory(index, { slug: slugify(e.target.value) as any })}
                        />
                      </label>
                      <label className="adm-field">
                        <span>Ícono</span>
                        <select
                          className="adm-input"
                          value={cat.icon}
                          onChange={(e) => saveCategory(index, { icon: e.target.value as any })}
                        >
                          {ICONS.map((ic) => (
                            <option key={ic.value} value={ic.value}>
                              {ic.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="adm-field">
                        <span>Grupo</span>
                        <select
                          className="adm-input"
                          value={cat.group}
                          onChange={(e) => saveCategory(index, { group: e.target.value as any })}
                        >
                          {GROUPS.map((g) => (
                            <option key={g.value} value={g.value}>
                              {g.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="adm-field">
                        <span>Color principal ({cat.from})</span>
                        <input
                          className="adm-input adm-input--color"
                          type="color"
                          value={cat.from}
                          onChange={(e) => saveCategory(index, { from: e.target.value, to: e.target.value })}
                        />
                      </label>
                      <label className="adm-field">
                        <span>Fondo suave ({cat.soft})</span>
                        <input
                          className="adm-input adm-input--color"
                          type="color"
                          value={cat.soft}
                          onChange={(e) => saveCategory(index, { soft: e.target.value })}
                        />
                      </label>
                      <label className="adm-field adm-field--full">
                        <span>Descripción breve</span>
                        <input
                          className="adm-input"
                          value={cat.blurb || ""}
                          onChange={(e) => saveCategory(index, { blurb: e.target.value })}
                        />
                      </label>
                    </div>
                    <div className="adm-card__actions">
                      <span className="adm-muted" style={{ margin: 0 }}>
                        Grupo: {GROUPS.find((g) => g.value === cat.group)?.label ?? cat.group}
                      </span>
                      <button className="adm-btn adm-btn--small adm-btn--danger" type="button" onClick={() => removeCategory(index)}>
                        Eliminar
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {(tab === "lugares" || tab === "fotos") && (
            <section className="adm-panel">
              <div className="adm-panel__head">
                <div>
                  <h2>{tab === "lugares" ? "Editor de lugares" : "Fotos, 360° y videos"}</h2>
                  <p>
                    {tab === "lugares"
                      ? "Filtra, edita o crea lugares del catálogo local."
                      : "Administra portada, galería, panorámica 360° y video para el lugar elegido."}
                  </p>
                </div>
                <div className="adm-head-btns">
                  {selectedPlace && (
                    <button
                      className="adm-btn"
                      type="button"
                      onClick={() => setTab(tab === "lugares" ? "fotos" : "lugares")}
                    >
                      {tab === "lugares" ? "Ir a Fotos →" : "Ir a Textos →"}
                    </button>
                  )}
                  <button className="adm-btn adm-btn--primary" type="button" onClick={addPlace}>
                    + Nuevo lugar
                  </button>
                </div>
              </div>

              <div className="adm-split">
                <div className="adm-side">
                  <div className="adm-list-panel">
                    <div className="adm-search-box">
                      <IconSearch width={16} height={16} />
                      <input
                        className="adm-input adm-input--plain"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Buscar por nombre o dirección..."
                      />
                    </div>
                    <div className="adm-side-filters">
                      <select
                        className="adm-input adm-input--sm"
                        value={catFilter}
                        onChange={(e) => setCatFilter(e.target.value)}
                        aria-label="Filtrar por categoría"
                      >
                        <option value="all">Todas las categorías</option>
                        {categories.map((c) => (
                          <option key={c.slug} value={c.slug}>
                            {c.label || c.slug}
                          </option>
                        ))}
                      </select>
                      <div className="adm-filter-pills">
                        {(
                          [
                            { id: "all", label: "Todos" },
                            { id: "edited", label: "Editados" },
                            { id: "hidden", label: "Ocultos" },
                          ] as const
                        ).map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            className={`adm-chip-btn${placeFilter === f.id ? " is-active" : ""}`}
                            onClick={() => setPlaceFilter(f.id)}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="adm-place-list">
                      {filteredPlaces.length === 0 ? (
                        <p className="adm-muted" style={{ textAlign: "center", padding: "18px 8px" }}>
                          Sin coincidencias con ese filtro.
                        </p>
                      ) : (
                        filteredPlaces.map((p) => {
                          const isEdited = customSlugs.has(p.slug);
                          return (
                            <button
                              key={p.slug}
                              type="button"
                              className={`adm-place-item${selectedPlace?.slug === p.slug ? " is-active" : ""}`}
                              onClick={() => setSelectedSlug(p.slug)}
                            >
                              <span className={`adm-place-dot${p.hidden ? " is-hidden" : isEdited ? " is-edited" : ""}`} aria-hidden="true" />
                              <span className="adm-place-item__copy">
                                <strong>{p.name}</strong>
                                <span>
                                  {p.category}
                                  {isEdited ? " · editado" : ""}
                                  {p.hidden ? " · oculto" : ""}
                                </span>
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>

                <div className="adm-main-col">
                  {selectedPlace && tab === "lugares" && (
                    <div className="adm-card">
                      <div className="adm-card__head-row">
                        <div>
                          <h3 className="adm-card__title" style={{ marginBottom: 2 }}>{selectedPlace.name}</h3>
                          <span className="adm-muted" style={{ margin: 0 }}>
                            Slug: <code>{selectedPlace.slug}</code>
                          </span>
                        </div>
                        <div className="adm-head-btns">
                          <button className="adm-btn adm-btn--small" type="button" onClick={() => onOpenPlace(selectedPlace.slug)}>
                            <IconExternal width={14} height={14} />
                            Ver ficha
                          </button>
                        </div>
                      </div>

                      <div className="adm-card__grid" style={{ marginTop: 14 }}>
                        <label className="adm-field adm-field--full">
                          <span>Nombre del lugar</span>
                          <input
                            className="adm-input"
                            value={selectedPlace.name}
                            onChange={(e) => patchSelectedPlace({ name: e.target.value })}
                          />
                        </label>
                        <label className="adm-field">
                          <span>Slug (URL)</span>
                          <input
                            className="adm-input"
                            value={selectedPlace.slug}
                            onChange={(e) => upsertPlace({ ...selectedPlace, slug: slugify(e.target.value) })}
                          />
                        </label>
                        <label className="adm-field">
                          <span>Categoría principal</span>
                          <select
                            className="adm-input"
                            value={selectedPlace.category}
                            onChange={(e) =>
                              patchSelectedPlace({
                                category: e.target.value,
                                categoryName: categories.find((c) => c.slug === e.target.value)?.label || e.target.value,
                              })
                            }
                          >
                            {categories.map((c) => (
                              <option key={c.slug} value={c.slug}>
                                {c.label || c.slug}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="adm-field">
                          <span>Sector</span>
                          <select
                            className="adm-input"
                            value={selectedPlace.sector || "publico"}
                            onChange={(e) => patchSelectedPlace({ sector: e.target.value as any })}
                          >
                            <option value="publico">Público</option>
                            <option value="privado">Privado</option>
                          </select>
                        </label>
                        <label className="adm-field">
                          <span>Coordenadas (lat, lon)</span>
                          <input
                            className="adm-input"
                            value={`${selectedPlace.latitude}, ${selectedPlace.longitude}`}
                            onChange={(e) => {
                              const [lat, lon] = e.target.value.split(",").map((v) => Number(v.trim()));
                              if (Number.isFinite(lat) && Number.isFinite(lon)) {
                                patchSelectedPlace({ latitude: lat, longitude: lon });
                              }
                            }}
                          />
                        </label>
                        <label className="adm-field adm-field--full">
                          <span>Dirección o referencia</span>
                          <input
                            className="adm-input"
                            value={selectedPlace.address}
                            onChange={(e) => patchSelectedPlace({ address: e.target.value })}
                          />
                        </label>
                        <label className="adm-field adm-field--full">
                          <span>Descripción corta (tarjeta)</span>
                          <textarea
                            className="adm-input adm-textarea"
                            value={selectedPlace.shortDescription}
                            onChange={(e) => patchSelectedPlace({ shortDescription: e.target.value })}
                          />
                        </label>
                        <label className="adm-field adm-field--full">
                          <span>Historia y contexto completo</span>
                          <textarea
                            className="adm-input adm-textarea"
                            value={selectedPlace.history}
                            onChange={(e) => patchSelectedPlace({ history: e.target.value })}
                          />
                        </label>
                      </div>

                      <div className="adm-card__actions">
                        <label className="adm-check">
                          <input
                            type="checkbox"
                            checked={!!selectedPlace.hidden}
                            onChange={(e) => patchSelectedPlace({ hidden: e.target.checked })}
                          />
                          Ocultar lugar en Explorar
                        </label>
                        <div className="adm-head-btns">
                          {customSlugs.has(selectedPlace.slug) && (
                            <button
                              className="adm-btn adm-btn--small adm-btn--danger"
                              type="button"
                              onClick={() => discardPlaceEdits(selectedPlace.slug)}
                            >
                              {baseSlugs.has(selectedPlace.slug) ? "Restaurar original" : "Eliminar lugar"}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {selectedPlace && tab === "fotos" && (
                    <div className="adm-card">
                      <div className="adm-card__head-row">
                        <div>
                          <h3 className="adm-card__title" style={{ marginBottom: 2 }}>{selectedPlace.name}</h3>
                          <span className="adm-muted" style={{ margin: 0 }}>
                            Portada base: <code>{defaultPlaceMedia?.cover || "ninguna"}</code>
                          </span>
                        </div>
                        <button className="adm-btn adm-btn--small" type="button" onClick={() => onOpenPlace(selectedPlace.slug)}>
                          <IconExternal width={14} height={14} />
                          Ver ficha
                        </button>
                      </div>

                      <div className="adm-media-grid" style={{ marginTop: 14 }}>
                        <div className="adm-media-box">
                          <p className="adm-media-box__label">Portada principal</p>
                          <IdbImage
                            value={selectedMedia.image || defaultPlaceMedia?.cover}
                            alt={`Portada de ${selectedPlace.name}`}
                          />
                          <input
                            className="adm-input adm-input--sm"
                            style={{ marginTop: 10 }}
                            value={selectedMedia.image?.startsWith("idb:") ? "(archivo local IDB)" : selectedMedia.image || ""}
                            placeholder="Pegar URL o /media/..."
                            onChange={(e) => setMediaUrl("image", selectedPlace.slug, e.target.value)}
                          />
                          <div className="adm-media-actions">
                            <label className="adm-btn adm-btn--small">
                              Subir archivo
                              <input type="file" accept="image/*" hidden onChange={(e) => handleUpload("image", e.target.files)} />
                            </label>
                            {selectedMedia.image && (
                              <button className="adm-btn adm-btn--small adm-btn--danger" type="button" onClick={() => removeMedia("image", selectedPlace.slug)}>
                                Quitar override
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="adm-media-box">
                          <p className="adm-media-box__label">Panorámica 360°</p>
                          {selectedMedia.pano ? (
                            <IdbImage value={selectedMedia.pano} alt={`360 de ${selectedPlace.name}`} />
                          ) : (
                            <div className="adm-media-empty">Sin 360 personalizado</div>
                          )}
                          <input
                            className="adm-input adm-input--sm"
                            style={{ marginTop: 10 }}
                            value={selectedMedia.pano?.startsWith("idb:") ? "(archivo 360 IDB)" : selectedMedia.pano || ""}
                            placeholder="Pegar URL o /media/..."
                            onChange={(e) => setMediaUrl("pano", selectedPlace.slug, e.target.value)}
                          />
                          <div className="adm-media-actions">
                            <label className="adm-btn adm-btn--small">
                              Subir 360°
                              <input type="file" accept="image/*" hidden onChange={(e) => handleUpload("pano", e.target.files)} />
                            </label>
                            {selectedMedia.pano && (
                              <button className="adm-btn adm-btn--small adm-btn--danger" type="button" onClick={() => removeMedia("pano", selectedPlace.slug)}>
                                Quitar
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="adm-media-box">
                          <p className="adm-media-box__label">Video del lugar</p>
                          <IdbVideo value={selectedMedia.video} />
                          <input
                            className="adm-input adm-input--sm"
                            style={{ marginTop: 10 }}
                            value={selectedMedia.video?.startsWith("idb:") ? "(video local IDB)" : selectedMedia.video || ""}
                            placeholder="Pegar URL o /media/..."
                            onChange={(e) => setMediaUrl("video", selectedPlace.slug, e.target.value)}
                          />
                          <div className="adm-media-actions">
                            <label className="adm-btn adm-btn--small">
                              Subir video
                              <input type="file" accept="video/*" hidden onChange={(e) => handleUpload("video", e.target.files)} />
                            </label>
                            {selectedMedia.video && (
                              <button className="adm-btn adm-btn--small adm-btn--danger" type="button" onClick={() => removeMedia("video", selectedPlace.slug)}>
                                Quitar
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="adm-media-box" style={{ marginTop: 14 }}>
                        <div className="adm-card__head-row" style={{ marginBottom: 10 }}>
                          <p className="adm-media-box__label" style={{ margin: 0 }}>
                            Galería adicional ({(selectedMedia.gallery || []).length})
                          </p>
                          <label className="adm-btn adm-btn--small adm-btn--primary">
                            + Agregar fotos
                            <input type="file" accept="image/*" multiple hidden onChange={(e) => handleUpload("gallery", e.target.files)} />
                          </label>
                        </div>
                        <div className="adm-gallery">
                          {(selectedMedia.gallery || []).map((img, idx) => (
                            <div key={`${img}-${idx}`} className="adm-gallery__item">
                              <IdbImage value={img} alt={`Foto ${idx + 1} de ${selectedPlace.name}`} />
                              <button
                                className="adm-btn adm-btn--small adm-btn--danger"
                                type="button"
                                onClick={() => removeGalleryItem(selectedPlace.slug, idx)}
                              >
                                Quitar
                              </button>
                            </div>
                          ))}
                          {(!selectedMedia.gallery || selectedMedia.gallery.length === 0) && (
                            <div className="adm-media-empty">No hay fotos personalizadas en la galería.</div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {tab === "ajustes" && (
            <section className="adm-panel">
              <div className="adm-panel__head">
                <div>
                  <h2>Animaciones y ajustes</h2>
                  <p>Ajusta la entrada de tarjetas en Explorar, la velocidad del hero y el PIN local.</p>
                </div>
                <div className="adm-head-btns">
                  <button
                    className="adm-btn adm-btn--small"
                    type="button"
                    onClick={() => {
                      update((d) => {
                        d.ui.exploreAnim = "fade-up";
                        d.ui.exploreStaggerMs = 60;
                        d.ui.exploreDurationMs = 420;
                        d.ui.homeHeroIntervalMs = 5200;
                      });
                      setAnimReplay((k) => k + 1);
                      flash("Preset suave aplicado.");
                    }}
                  >
                    Preset Suave
                  </button>
                  <button
                    className="adm-btn adm-btn--small"
                    type="button"
                    onClick={() => {
                      update((d) => {
                        d.ui.exploreAnim = "zoom";
                        d.ui.exploreStaggerMs = 45;
                        d.ui.exploreDurationMs = 340;
                        d.ui.homeHeroIntervalMs = 4200;
                      });
                      setAnimReplay((k) => k + 1);
                      flash("Preset dinámico aplicado.");
                    }}
                  >
                    Preset Dinámico
                  </button>
                </div>
              </div>

              <div className="adm-card">
                <div className="adm-card__grid">
                  <label className="adm-field">
                    <span>Animación de tarjetas (Explorar)</span>
                    <select
                      className="adm-input"
                      value={state.ui.exploreAnim}
                      onChange={(e) => {
                        update((d) => {
                          d.ui.exploreAnim = e.target.value as any;
                        });
                        setAnimReplay((k) => k + 1);
                      }}
                    >
                      <option value="fade-up">Fade + subir</option>
                      <option value="fade">Fade suave</option>
                      <option value="zoom">Zoom</option>
                      <option value="slide">Deslizar lateral</option>
                      <option value="none">Sin animación</option>
                    </select>
                  </label>
                  <label className="adm-field">
                    <span>Retraso escalonado (ms)</span>
                    <input
                      className="adm-input"
                      type="number"
                      min={0}
                      max={300}
                      value={state.ui.exploreStaggerMs}
                      onChange={(e) => update((d) => { d.ui.exploreStaggerMs = Number(e.target.value); })}
                    />
                  </label>
                  <label className="adm-field">
                    <span>Duración de entrada (ms)</span>
                    <input
                      className="adm-input"
                      type="number"
                      min={100}
                      max={1200}
                      value={state.ui.exploreDurationMs}
                      onChange={(e) => update((d) => { d.ui.exploreDurationMs = Number(e.target.value); })}
                    />
                  </label>
                  <label className="adm-field">
                    <span>Intervalo de rotación del hero (ms)</span>
                    <input
                      className="adm-input"
                      type="number"
                      min={2000}
                      max={20000}
                      step={200}
                      value={state.ui.homeHeroIntervalMs}
                      onChange={(e) => update((d) => { d.ui.homeHeroIntervalMs = Number(e.target.value); })}
                    />
                  </label>
                  <label className="adm-field adm-field--full">
                    <span>PIN del panel local</span>
                    <input
                      className="adm-input"
                      value={pin}
                      onChange={(e) => {
                        setPin(e.target.value);
                        localStorage.setItem("maratour-admin-pin", e.target.value);
                      }}
                    />
                  </label>
                </div>

                <div className="adm-anim-preview">
                  <div className="adm-card__head-row">
                    <span className="adm-muted" style={{ margin: 0 }}>Vista previa de entrada ({state.ui.exploreAnim})</span>
                    <button className="adm-btn adm-btn--small" type="button" onClick={() => setAnimReplay((k) => k + 1)}>
                      Repetir demo
                    </button>
                  </div>
                  <div className="adm-anim-demo" key={animReplay}>
                    {[0, 1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className={`adm-anim-box adm-anim-box--${state.ui.exploreAnim}`}
                        style={{
                          animationDelay: state.ui.exploreAnim === "none" ? "0ms" : `${i * state.ui.exploreStaggerMs}ms`,
                          animationDuration: `${state.ui.exploreDurationMs}ms`,
                        }}
                      >
                        Lugar {i + 1}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {tab === "respaldo" && (
            <section className="adm-panel">
              <div className="adm-panel__head">
                <div>
                  <h2>Respaldo y publicación</h2>
                  <p>Exporta tu configuración local como JSON o restaura desde el archivo del repositorio.</p>
                </div>
              </div>

              <div className="adm-card">
                <h3 className="adm-card__title">Acciones rápidas</h3>
                <div className="adm-card__actions" style={{ justifyContent: "flex-start" }}>
                  <button className="adm-btn adm-btn--primary" type="button" onClick={() => doExport("maratour-admin.json")}>
                    <IconDownload width={16} height={16} />
                    Descargar maratour-admin.json
                  </button>
                  <button className="adm-btn" type="button" onClick={() => doExport("maratour-admin-respaldo.json")}>
                    Exportar respaldo con fecha
                  </button>
                  <label className="adm-btn">
                    Importar JSON
                    <input type="file" accept="application/json" hidden onChange={(e) => doImport(e.target.files?.[0] || null)} />
                  </label>
                  <button
                    className="adm-btn"
                    type="button"
                    onClick={async () => {
                      const repo = await loadRepoAdminState();
                      if (!repo) {
                        flash("No se encontró /maratour-admin.json en el sitio.");
                        return;
                      }
                      resetAdminDraft();
                      applyPublishedState(repo);
                      setState(repo);
                      flash("Configuración publicada del repo cargada (borrador local limpiado).");
                    }}
                  >
                    Cargar config del repo
                  </button>
                  <button
                    className="adm-btn adm-btn--danger"
                    type="button"
                    onClick={() => {
                      if (confirm("¿Restablecer borrador local y recargar la config publicada del repo?")) {
                        resetAdminDraft();
                        void loadRepoAdminState().then((repo) => {
                          if (repo) { applyPublishedState(repo); setState(repo); }
                          else { setState(loadAdminDraft()); }
                          flash("Borrador restablecido a la config publicada.");
                        });
                      }
                    }}
                  >
                    Restablecer todo
                  </button>
                </div>
              </div>

              <div className="adm-card">
                <h3 className="adm-card__title">Cómo publicar tus cambios cuando estés listo</h3>
                <ol className="adm-steps">
                  <li>Haz clic en <strong>Descargar maratour-admin.json</strong> arriba.</li>
                  <li>Reemplaza el archivo en <code>frontend/public/maratour-admin.json</code> del proyecto.</li>
                  <li>Las imágenes subidas desde tu PC como archivo local (<code>idb:</code>) solo viven en este navegador; para publicarlas, colócalas en <code>frontend/public/media/...</code> y pega su ruta.</li>
                </ol>
              </div>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
