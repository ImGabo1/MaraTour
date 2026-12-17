import { useEffect, useMemo, useRef, useState } from "react";
import { categoryBySlug, type CategorySlug } from "../data/categories";
import { DICTIONARY } from "../data/dictionary";
import { profileFor } from "../data/placeProfiles";
import type { Page } from "../hooks/usePageRoute";
import { useI18n } from "../i18n/I18nProvider";
import { primaryCategory, sortPlaces } from "../lib/places";
import type { Place } from "../types";
import { HomeChinita } from "../components/HomeChinita";
import { PlaceImage } from "../components/PlaceImage";
import { DEFAULT_HOME, getFileUrl, loadAdminState } from "../lib/adminStore";

import "./HomePage.css";
import { PlaceEmblem } from "../components/PlaceEmblem";
import {
  IconArrowRight,
  IconBook,
  IconBulb,
  IconMapPin,
  IconStar,
  IconChat,
  IconCompass,
  IconHeart,
  IconSearch,
  IconSparkles,
} from "../components/icons";

interface Props {
  places: readonly Place[];
  saved: readonly string[];
  loading: boolean;
  onOpenPlace: (slug: string) => void;
  onToggleSave: (slug: string) => void;
  onNavigate: (page: Page) => void;
  onOpenCategory: (category: CategorySlug) => void;
  onSearch: (query: string) => void;
  onOpenChat: () => void;
}

const FALLBACK_HERO_DESTINATIONS = DEFAULT_HOME.heroSlides.map((s) => ({
  slug: s.slug,
  fallbackTitle: s.title,
  src: s.image,
  objectPosition: s.objectPosition,
}));

type HeroDest = { slug: string; fallbackTitle: string; src: string; objectPosition: string };

function readHomeConfig() {
  try { return loadAdminState().home; } catch { return DEFAULT_HOME; }
}

function useResolvedSlides(slides: HeroDest[]) {
  const [resolved, setResolved] = useState<HeroDest[]>(slides);
  const key = slides.map((s) => `${s.slug}|${s.src}|${s.objectPosition}|${s.fallbackTitle}`).join("||");
  useEffect(() => {
    let alive = true;
    const objectUrls: string[] = [];
    (async () => {
      const out = await Promise.all(slides.map(async (s) => {
        if (!s.src.startsWith("idb:")) return s;
        const url = await getFileUrl(s.src);
        if (url?.startsWith("blob:")) objectUrls.push(url);
        return { ...s, src: url || s.src };
      }));
      if (alive) setResolved(out);
    })();
    return () => { alive = false; objectUrls.forEach((u) => URL.revokeObjectURL(u)); };
  }, [key]);
  return resolved;
}

const QUICK_ACTIONS: readonly {
  key: "explore" | "plan" | "dictionary" | "saved";
  page: Page;
  icon: typeof IconCompass;
  tone: string;
}[] = [
  { key: "explore", page: "explorar", icon: IconCompass, tone: "sky" },
  { key: "plan", page: "plan", icon: IconSparkles, tone: "sun" },
  { key: "dictionary", page: "diccionario", icon: IconBook, tone: "coral" },
  { key: "saved", page: "mi-ruta", icon: IconHeart, tone: "rose" },
];

const ROUTE_IDEAS: readonly {
  id: 1 | 2 | 3;
  slugs: readonly string[];
  tone: "sky" | "sun" | "coral";
}[] = [
  { id: 1, slugs: ["basilica-chiquinquira", "calle-carabobo", "plaza-baralt", "teatro-baralt"], tone: "sky" },
  { id: 2, slugs: ["vereda-del-lago", "paseo-del-lago", "mi-vaquita", "calle-72-bella-vista"], tone: "sun" },
  {
    id: 3,
    slugs: ["jardin-botanico-maracaibo", "ruta-dulces-santa-lucia", "galerias-mall", "parque-universitario-luz"],
    tone: "coral",
  },
];

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function HomePage({
  places,
  loading,
  onOpenPlace,
  onNavigate,
  onSearch,
  onOpenChat,
}: Props) {
  const { t, lang } = useI18n();
  const [query, setQuery] = useState("");
  const [heroSlide, setHeroSlide] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [homeCfg, setHomeCfg] = useState(readHomeConfig());
  useEffect(() => {
    const on = () => setHomeCfg(readHomeConfig());
    window.addEventListener("maratour-admin-change", on);
    window.addEventListener("storage", on);
    return () => { window.removeEventListener("maratour-admin-change", on); window.removeEventListener("storage", on); };
  }, []);
  const featuredRef = useRef<HTMLElement>(null);
  const [featProgress, setFeatProgress] = useState(0);
  const quickRef = useRef<HTMLElement>(null);
  const [quickVisible, setQuickVisible] = useState(false);
  const [quickReveal, setQuickReveal] = useState(true);
  const toolsRef = useRef<HTMLElement>(null);
  const [toolsVisible, setToolsVisible] = useState(false);
  const [toolsReveal, setToolsReveal] = useState(true);

  useEffect(() => {
    const el = quickRef.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const visible = entry.isIntersecting;
        setQuickVisible(visible);
        setQuickReveal(!visible);
      });
    }, { threshold: 0.28, rootMargin: "0px 0px -10% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = toolsRef.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const visible = entry.isIntersecting;
        setToolsVisible(visible);
        setToolsReveal(!visible);
      });
    }, { threshold: 0.35, rootMargin: "0px 0px -12% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    let raf = 0;
    let last = -1;
    const update = () => {
      raf = 0;
      const el = featuredRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const total = el.offsetHeight - vh * 0.82;
      const scrolled = clamp(-rect.top + vh * 0.18, 0, Math.max(1, total));
      const p = total > 0 ? scrolled / total : (rect.top < vh * 0.35 ? 1 : 0);
      const next = clamp(p, 0, 1);
      if (Math.abs(next - last) < 0.01) return;
      last = next;
      setFeatProgress(next);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { if (raf) cancelAnimationFrame(raf); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
  }, []);
  const heroSlidesInput = useMemo(() => (
    (homeCfg.heroSlides && homeCfg.heroSlides.length ? homeCfg.heroSlides : FALLBACK_HERO_DESTINATIONS).map((s: any) => ({
      slug: s.slug,
      fallbackTitle: s.title ?? s.fallbackTitle ?? s.slug,
      src: s.image ?? s.src,
      objectPosition: s.objectPosition || "50% 50%",
    }))
  ), [homeCfg.heroSlides]);
  const heroSlides = useResolvedSlides(heroSlidesInput);
  const highlights = useMemo(() => sortPlaces(places, "popular").slice(0, 8), [places]);
  useEffect(() => {
    if (heroPaused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ms = Math.max(2000, Number((homeCfg as any).homeHeroIntervalMs || loadAdminState().ui.homeHeroIntervalMs || 5200));
    const id = window.setInterval(() => setHeroSlide((v) => (v + 1) % Math.max(1, heroSlides.length)), ms);
    return () => window.clearInterval(id);
  }, [heroPaused, heroSlides.length, homeCfg]);
  const placeBySlug = useMemo(() => new Map(places.map((place) => [place.slug, place])), [places]);

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    onSearch(query);
    onNavigate("explorar");
  };

  const scrollToNextSection = () => {
    const target = document.getElementById("mth-home-next");
    if (!target) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  };

  const safeHeroSlide = heroSlides.length ? heroSlide % heroSlides.length : 0;
  const activeIndexText = String(safeHeroSlide + 1).padStart(2, "0");
  const totalIndexText = String(heroSlides.length).padStart(2, "0");

  return (
    <main className="mth-home mt-page-enter">
      {/* ===== Hero editorial inspirado en viajes & vidrio ===== */}
      <section
        className="mth-hero mth-hero--editorial"
        aria-label="Maracaibo"
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
        onFocusCapture={() => setHeroPaused(true)}
        onBlurCapture={() => setHeroPaused(false)}
      >
        <div className="mth-hero__art" aria-hidden="true">
          {heroSlides.map((dest, index) => (
            <img
              key={dest.slug}
              className={`mth-hero__photo${index === safeHeroSlide ? " is-active" : ""}`}
              src={dest.src}
              alt=""
              style={{ objectPosition: dest.objectPosition }}
              loading={index === 0 ? "eager" : "lazy"}
              fetchPriority={index === 0 ? "high" : undefined}
              decoding="async"
            />
          ))}
          <span className="mth-hero__shade" />
        </div>

        <div className="mth-hero__frame">
          <div className="mth-hero__bar">
            <span className="mth-hero__kicker">{homeCfg.heroKicker || t("home.hero.kicker")}</span>
            <span className="mth-hero__counter" aria-live="polite">
              {activeIndexText} / {totalIndexText}
            </span>
          </div>

          <div className="mth-hero__stage">
            <div className="mth-hero__rail-left" aria-label={t("home.carousel.dots")}>
              <div className="mth-hero__dots">
                {heroSlides.map((dest: HeroDest, index: number) => {
                  const placeName = placeBySlug.get(dest.slug)?.name ?? dest.fallbackTitle;
                  const active = index === safeHeroSlide;
                  return (
                    <button
                      key={dest.slug}
                      type="button"
                      className={active ? "is-active" : undefined}
                      onClick={() => setHeroSlide(index)}
                      aria-label={t("home.carousel.goTo", { name: placeName })}
                      aria-pressed={active}
                    />
                  );
                })}
              </div>

              <button
                type="button"
                className="mth-hero__scroll"
                onClick={scrollToNextSection}
                aria-label={t("home.chinita.title")}
              >
                <span className="mth-hero__scroll-text">SCROLL</span>
                <span className="mth-hero__scroll-mouse" aria-hidden="true" />
              </button>
            </div>

            <div className="mth-hero__copy">
              <h1 className="mth-hero__title mth-anim mth-anim--2">
                <span className="mth-hero__title-line">{homeCfg.heroTitle || "Maracaibo"}</span>
              </h1>
              <p className="mth-hero__subtitle mth-anim mth-anim--3">{homeCfg.heroSubtitle || t("home.hero.pill")}</p>

              <div className="mth-hero__actions mth-anim mth-anim--5">
                <button
                  type="button"
                  className="mth-hero__cta"
                  onClick={() => onNavigate("explorar")}
                >
                  <span>{t("home.hero.searchButton")}</span>
                  <IconArrowRight width={16} height={16} />
                </button>

                <form className="mth-hero__search" onSubmit={submitSearch} role="search">
                  <IconSearch width={18} height={18} aria-hidden="true" />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={t("home.hero.searchPlaceholder")}
                    aria-label={t("explore.search")}
                    autoComplete="off"
                  />
                  {query.trim() ? (
                    <button
                      type="submit"
                      className="mth-hero__search-go"
                      aria-label={t("home.hero.searchButton")}
                    >
                      <IconArrowRight width={16} height={16} />
                    </button>
                  ) : null}
                </form>
              </div>
            </div>

            <aside className="mth-hero__rail-right" aria-label={t("home.tools.kicker")}>
              <div className="mth-hero__rail-icons">
                <button
                  type="button"
                  className="mth-hero__rail-btn"
                  onClick={() => onNavigate("explorar")}
                  aria-label={t("nav.explore")}
                  title={t("nav.explore")}
                >
                  <IconCompass width={18} height={18} />
                </button>
                <button
                  type="button"
                  className="mth-hero__rail-btn"
                  onClick={() => onNavigate("plan")}
                  aria-label={t("nav.planner")}
                  title={t("nav.planner")}
                >
                  <IconSparkles width={18} height={18} />
                </button>
                <button
                  type="button"
                  className="mth-hero__rail-btn"
                  onClick={onOpenChat}
                  aria-label={t("nav.chat")}
                  title={t("nav.chat")}
                >
                  <IconChat width={18} height={18} />
                </button>
              </div>
              <span className="mth-hero__lang-tag" aria-hidden="true">
                {lang.toUpperCase()}
              </span>
            </aside>
          </div>

          <div className="mth-hero__dock-wrap mth-anim mth-anim--6">
            <div className="mth-dock" role="region" aria-label={t("home.carousel.aria")}>
              {heroSlides.map((dest: HeroDest, index: number) => {
                const place = placeBySlug.get(dest.slug);
                const title = place?.name ?? dest.fallbackTitle;
                const cat = place ? categoryBySlug(primaryCategory(place)) : undefined;
                const catLabel = cat ? (cat.label || t(cat.nameKey)) : "Maracaibo";
                const active = index === safeHeroSlide;
                return (
                  <div key={dest.slug} className={`mth-dock__card${active ? " is-active" : ""}`}>
                    <button
                      type="button"
                      className="mth-dock__trigger"
                      onClick={() => {
                        if (active) {
                          onOpenPlace(dest.slug);
                        } else {
                          setHeroSlide(index);
                        }
                      }}
                      aria-pressed={active}
                      aria-label={active ? t("home.carousel.seeAria", { name: title }) : t("home.carousel.goTo", { name: title })}
                    >
                      <img
                        className="mth-dock__thumb"
                        src={dest.src}
                        alt=""
                        loading={index === 0 ? "eager" : "lazy"}
                        decoding="async"
                      />
                      <span className="mth-dock__meta">
                        <strong>{title}</strong>
                        <small>{catLabel}</small>
                      </span>
                    </button>
                    {active && (
                      <button
                        type="button"
                        className="mth-dock__see"
                        onClick={() => onOpenPlace(dest.slug)}
                        aria-label={t("home.carousel.seeAria", { name: title })}
                      >
                        <span>{t("home.carousel.see")}</span>
                        <IconArrowRight width={13} height={13} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ===== La Chinita, maracas y cuatro ===== */}
      <div id="mth-home-next">
        <HomeChinita showDate={homeCfg.chinitaShowDate} ambient={homeCfg.chinitaAmbient} sound={homeCfg.chinitaSound} particleScale={homeCfg.chinitaParticleScale} />
      </div>

      {/* ===== Sitios destacados (scroll-linked) ===== */}
      <section ref={featuredRef} className="mth-section mth-featured mth-featured--scrolly">
        <div className="mth-featured__sticky">
          <div className="mt-container">
            <div className="mth-featured__head">
              <h2 className="mth-featured__title">
                <span className="mth-featured__star" aria-hidden="true">
                  <IconStar width={24} height={24} />
                </span>
                {t("home.featured.title")}
                <small>{t("home.featured.lead")}</small>
              </h2>
              <button
                type="button"
                className="mth-link"
                onClick={() => onNavigate("explorar")}
                aria-label={t("home.featured.allAria", { n: places.length })}
              >
                {t("home.featured.all")}
                <IconArrowRight width={15} height={15} />
              </button>
            </div>

            <div className="mth-feat-stage">
              {/* Línea/espiral celeste que baja con el scroll */}
              <svg className="mth-feat-spiral" viewBox="0 0 120 1000" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <linearGradient id="mthSpiralGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#7DD3FC" />
                    <stop offset="50%" stopColor="#38BDF8" />
                    <stop offset="100%" stopColor="#0EA5E9" />
                  </linearGradient>
                  <filter id="mthSpiralGlow">
                    <feGaussianBlur stdDeviation="4" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                <path
                  className="mth-feat-spiral__base"
                  d="M60 0 C 95 60, 20 120, 60 180 C 100 240, 25 300, 60 360 C 95 420, 20 480, 60 540 C 100 600, 25 660, 60 720 C 95 780, 20 840, 60 900 C 85 945, 45 980, 60 1000"
                />
                <path
                  className="mth-feat-spiral__fill"
                  d="M60 0 C 95 60, 20 120, 60 180 C 100 240, 25 300, 60 360 C 95 420, 20 480, 60 540 C 100 600, 25 660, 60 720 C 95 780, 20 840, 60 900 C 85 945, 45 980, 60 1000"
                  style={{ strokeDasharray: 1600, strokeDashoffset: 1600 * (1 - featProgress) }}
                  filter="url(#mthSpiralGlow)"
                />
              </svg>

              <ul className="mth-feat-list">
                {loading
                  ? Array.from({ length: 8 }, (_, index) => <li key={index} className="mth-feat mth-feat--skeleton mt-skeleton" />)
                  : highlights.map((place, index) => {
                      const category = categoryBySlug(primaryCategory(place));
                      const threshold = 0.08 + (index / Math.max(1, highlights.length)) * 0.82;
                      const flipped = featProgress >= threshold;
                      return (
                        <li key={place.slug}>
                          <div
                            className={`mth-featflip${flipped ? " is-flipped" : ""}`}
                            style={{
                              ["--c-from" as string]: category?.from ?? "var(--mt-sun-500)",
                              ["--c-soft" as string]: category?.soft ?? "rgba(255,224,138,0.35)",
                            }}
                          >
                            <div className="mth-featflip__inner">
                              <button
                                type="button"
                                className="mth-featflip__face mth-featflip__front"
                                onClick={() => onOpenPlace(place.slug)}
                                aria-label={place.name}
                              >
                                <PlaceImage place={place} ratio="thumb" decorative className="mth-feat__img" />
                                <span className="mth-feat__body">
                                  <strong>
                                    <IconMapPin width={15} height={15} />
                                    {place.name}
                                  </strong>
                                  {category ? <span className="mth-feat__pill">{(category.label || t(category.nameKey))}</span> : null}
                                </span>
                              </button>
                              <button
                                type="button"
                                className="mth-featflip__face mth-featflip__back"
                                onClick={() => onOpenPlace(place.slug)}
                                aria-label={`${lang === "es" ? "Abrir" : "Open"} ${place.name}`}
                              >
                                <span className="mth-featflip__back-top">
                                  {category ? <span className="mth-feat__pill">{(category.label || t(category.nameKey))}</span> : <span />}
                                  <span className="mth-featflip__num">{String(index + 1).padStart(2, "0")}</span>
                                </span>
                                <strong className="mth-featflip__name">
                                  <IconMapPin width={15} height={15} />
                                  {place.name}
                                </strong>
                                <span className="mth-feat__desc">{place.shortDescription}</span>
                                <span className="mth-featflip__cta">
                                  {lang === "es" ? "Ver lugar" : "View place"}
                                  <IconArrowRight width={15} height={15} />
                                </span>
                              </button>
                            </div>
                          </div>
                        </li>
                      );
                    })}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ===== Accesos rápidos ===== */}
      <section ref={quickRef} className={`mth-section mth-quick${quickVisible ? " is-visible" : ""}${quickReveal ? " mth-quick--reveal" : ""}`}>
        <div className="mt-container">
          <div className="mth-section__head">
            <div>
              <p className="mth-kicker">
                <IconCompass width={14} height={14} />
                {t("home.quick.kicker")}
              </p>
              <h2 className="mth-section__title">{t("home.quick.title")}</h2>
              <p className="mth-section__lead">{t("home.quick.lead")}</p>
            </div>
          </div>

          <div className="mth-quick__grid">
            {QUICK_ACTIONS.map((action, index) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.page}
                  type="button"
                  className={`mth-quick__card mth-quick__card--${action.tone}`}
                  style={{ ["--i" as string]: index }}
                  onClick={() => onNavigate(action.page)}
                >
                  <span className="mth-quick__icon">
                    <Icon width={24} height={24} />
                  </span>
                  <strong>{t(`home.quick.${action.key}.title`)}</strong>
                  <span>{t(`home.quick.${action.key}.text`, { n: action.key === "explore" ? places.length : DICTIONARY.length })}</span>
                  <span className="mth-quick__go">
                    {t("home.quick.go")}
                    <IconArrowRight width={15} height={15} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===== Rutas sugeridas ===== */}
      <section className="mth-section mth-section--sun">
        <div className="mt-container">
          <div className="mth-section__head">
            <div>
              <p className="mth-kicker">
                <IconBulb width={14} height={14} />
                {t("home.routes.kicker")}
              </p>
              <h2 className="mth-section__title">{t("home.routes.title")}</h2>
              <p className="mth-section__lead">{t("home.routes.lead")}</p>
            </div>
            <button type="button" className="mt-btn mt-btn--soft" onClick={() => onNavigate("plan")}>
              {t("home.routes.customize")}
              <IconArrowRight width={16} height={16} />
            </button>
          </div>

          <div className="mth-routes">
            {ROUTE_IDEAS.map((route, index) => {
              const stops = route.slugs
                .map((slug) => placeBySlug.get(slug))
                .filter((place): place is Place => place !== undefined);
              return (
                <article
                  key={route.id}
                  className={`mth-route mth-route--${route.tone}`}
                  style={{ ["--i" as string]: index }}
                >
                  <div className="mth-route__top">
                    <span className="mth-route__tag">{t(`home.routes.${route.id}.days`)}</span>
                    <span className="mth-route__vibe">{t(`home.routes.${route.id}.vibe`)}</span>
                  </div>
                  <h3>{t(`home.routes.${route.id}.title`)}</h3>
                  <p>{t(`home.routes.${route.id}.text`)}</p>
                  <ol className="mth-route__stops">
                    {stops.map((stop, stopIndex) => {
                      const profile = profileFor(stop);
                      return (
                        <li key={stop.slug}>
                          <span className="mth-route__num">{stopIndex + 1}</span>
                          <button type="button" onClick={() => onOpenPlace(stop.slug)}>
                            <span
                              className="mth-route__emblem"
                              style={{
                                ["--from" as string]: profile.colors.from,
                                ["--to" as string]: profile.colors.to,
                                ["--accent" as string]: profile.colors.accent,
                              }}
                            >
                              <PlaceEmblem name={profile.emblem} width={15} height={15} />
                            </span>
                            <span>
                              <strong>{stop.name}</strong>
                              <small>{profile.essence}</small>
                            </span>
                            <IconArrowRight width={14} height={14} />
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                  <button
                    type="button"
                    className="mth-route__cta"
                    onClick={() => onNavigate("plan")}
                  >
                    {t("home.routes.build")}
                    <IconSparkles width={16} height={16} />
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===== Herramientas ===== */}
      <section ref={toolsRef} className={`mth-section mth-section--sky mth-section--tools${toolsVisible ? " is-visible" : ""}${toolsReveal ? " mth-tools--reveal" : ""}`}>
        <div className="mt-container">
          <div className="mth-section__head">
            <div>
              <p className="mth-kicker">
                <IconSparkles width={14} height={14} />
                {t("home.tools.kicker")}
              </p>
              <h2 className="mth-section__title">{t("home.tools.title")}</h2>
              <p className="mth-section__lead">{t("home.tools.lead")}</p>
            </div>
          </div>

          <div className="mth-tools">
            <article className="mth-tool mth-tool--planner" style={{ ["--i" as string]: 0 }}>
              <span className="mth-tool__icon">
                <IconSparkles width={25} height={25} />
              </span>
              <p className="mth-kicker">{t("home.tools.planner.kicker")}</p>
              <h3>{t("home.tools.planner.title")}</h3>
              <p>{t("home.tools.planner.text")}</p>
              <button type="button" className="mt-btn mt-btn--sun" onClick={() => onNavigate("plan")}>
                {t("home.tools.planner.cta")}
                <IconArrowRight width={16} height={16} />
              </button>
            </article>

            <article className="mth-tool mth-tool--dictionary" style={{ ["--i" as string]: 1 }}>
              <span className="mth-tool__icon">
                <IconBook width={25} height={25} />
              </span>
              <p className="mth-kicker">{t("home.tools.dictionary.kicker")}</p>
              <h3>{t("home.tools.dictionary.title")}</h3>
              <p>{t("home.tools.dictionary.text", { n: Math.floor(DICTIONARY.length / 10) * 10 })}</p>
              <button
                type="button"
                className="mt-btn mt-btn--soft"
                onClick={() => onNavigate("diccionario")}
              >
                {t("home.tools.dictionary.cta")}
                <IconArrowRight width={16} height={16} />
              </button>
            </article>

            <article className="mth-tool mth-tool--chat" style={{ ["--i" as string]: 2 }}>
              <span className="mth-tool__icon">
                <IconChat width={25} height={25} />
              </span>
              <p className="mth-kicker">{t("home.tools.chat.kicker")}</p>
              <h3>{t("home.tools.chat.title")}</h3>
              <p>{t("home.tools.chat.text")}</p>
              <button type="button" className="mt-btn mt-btn--soft" onClick={onOpenChat}>
                {t("home.tools.chat.cta")}
                <IconChat width={16} height={16} />
              </button>
            </article>
          </div>
        </div>
      </section>

    </main>
  );
}
