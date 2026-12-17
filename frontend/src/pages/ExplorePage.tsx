import { lazy, Suspense, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { getCategories } from "../data/categories";
import { useI18n } from "../i18n/I18nProvider";
import { PlaceCard, PlaceCardSkeleton, PlaceGrid } from "../components/PlaceCard";
import {
  CategoryIcon,
  IconClose,
  IconGrid,
  IconMap,
  IconSearch,
} from "../components/icons";
import {
  countByCategory,
  filterPlaces,
  primaryCategory,
  sortPlaces,
  type CategoryFilter,
  type SortMode,
} from "../lib/places";
import type { Place } from "../types";
import "./ExplorePage.css";

const MapView = lazy(() =>
  import("../components/MapView").then((module) => ({ default: module.MapView }))
);

interface Props {
  places: readonly Place[];
  saved: readonly string[];
  loading: boolean;
  initialQuery: string;
  initialCategory: CategoryFilter;
  initialView?: "grid" | "map";
  onOpenPlace: (slug: string) => void;
  onToggleSave: (slug: string) => void;
}

const ALL_LIMIT = 12;

function readExploreAnim() {
  try {
    const raw = localStorage.getItem("maratour-admin-v1");
    if (!raw) return { anim: "fade-up" as const, stagger: 80, duration: 420 };
    const ui = JSON.parse(raw)?.ui || {};
    return {
      anim: (ui.exploreAnim || "fade-up") as "fade-up" | "fade" | "zoom" | "slide" | "none",
      stagger: Number(ui.exploreStaggerMs ?? 80),
      duration: Number(ui.exploreDurationMs ?? 420),
    };
  } catch {
    return { anim: "fade-up" as const, stagger: 80, duration: 420 };
  }
}

export function ExplorePage({
  places,
  saved,
  loading,
  initialQuery,
  initialCategory,
  initialView = "grid",
  onOpenPlace,
  onToggleSave,
}: Props) {
  const { t, lang } = useI18n();
  const [query, setQuery] = useState(initialQuery);
    const [activeCat, setActiveCat] = useState<CategoryFilter>(initialCategory || null);
  const [sort, setSort] = useState<SortMode>("popular");
  const [view, setView] = useState<"grid" | "map">(initialView);
  const [mapFocus, setMapFocus] = useState<string | null>(null);
  const [sector, setSector] = useState<"todos" | "publico" | "privado">("todos");
  const [visibleCount, setVisibleCount] = useState(ALL_LIMIT);
  const deferredQuery = useDeferredValue(query.trim());
  const barRef = useRef<HTMLDivElement | null>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const savedSet = useMemo(() => new Set(saved), [saved]);
  const [cols, setCols] = useState(() => {
    if (typeof window === "undefined") return 4;
    const w = window.innerWidth;
    if (w < 980) return 2;
    if (w < 1280) return 3;
    return 4;
  });

  useEffect(() => {
    const calc = () => {
      const w = window.innerWidth;
      setCols(w < 980 ? 2 : w < 1280 ? 3 : 4);
    };
    calc();
    window.addEventListener("resize", calc);
    return () => window.removeEventListener("resize", calc);
  }, []);

  useEffect(() => { setQuery(initialQuery); }, [initialQuery]);
    useEffect(() => { setActiveCat(initialCategory || null); }, [initialCategory]);
  useEffect(() => { setView(initialView); }, [initialView]);

  const counts = useMemo(() => countByCategory(places), [places]);
  const hasSector = useMemo(() => places.some((p) => p.sector === "publico" || p.sector === "privado"), [places]);

  const baseForSector = useMemo(() => {
    const base = filterPlaces(places, activeCat || null, deferredQuery);
    return base;
  }, [places, deferredQuery, activeCat]);

  const sectorCounts = useMemo(() => ({
    todos: baseForSector.length,
    publico: baseForSector.filter((p) => p.sector === "publico").length,
    privado: baseForSector.filter((p) => p.sector === "privado").length,
  }), [baseForSector]);

  const visibleAll = useMemo(() => {
    const bySector = sector === "todos" ? baseForSector : baseForSector.filter((p) => p.sector === sector);
    return sortPlaces(bySector, sort, lang);
  }, [baseForSector, sector, sort, lang]);

  const visible = useMemo(() => {
    if (activeCat || deferredQuery || sector !== "todos") return visibleAll;
    return visibleAll.slice(0, visibleCount);
  }, [visibleAll, activeCat, deferredQuery, sector, visibleCount]);

  useEffect(() => {
    if (sector !== "todos" && sectorCounts[sector] === 0 && sectorCounts.todos > 0) setSector("todos");
  }, [sector, sectorCounts]);

  useEffect(() => { setMapFocus(null); }, [activeCat, deferredQuery, sort, sector]);
  useEffect(() => { setVisibleCount(ALL_LIMIT); }, [activeCat, deferredQuery, sector, sort]);

  // Auto-center active medallion on mobile
  useEffect(() => {
    const key = activeCat ?? "all";
    const el = btnRefs.current[key];
    const bar = barRef.current;
    if (!el || !bar) return;
    const left = el.offsetLeft - (bar.clientWidth / 2) + (el.clientWidth / 2);
    bar.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [activeCat]);

  const clearAll = () => {
    setActiveCat(null);
    setQuery("");
    setSector("todos");
    setView("grid");
  };

  const selectCat = (slug: CategoryFilter) => {
    setActiveCat((cur) => (cur === slug ? null : slug));
    setView("grid");
  };

  const scrollBar = (dir: -1 | 1) => {
    const bar = barRef.current;
    if (!bar) return;
    bar.scrollBy({ left: dir * Math.max(260, bar.clientWidth * 0.6), behavior: "smooth" });
  };

  const totalCount = places.length;
  const mapList = useMemo(() => visible.slice(0, 24), [visible]);
  const categories = getCategories();
  const activeDef = activeCat ? categories.find((c) => c.slug === activeCat) : null;
  const isHotelEmpty = activeCat === "hospedaje" && (counts["hospedaje"] ?? 0) === 0 && !loading;

  const pageStyle = activeDef
    ? ({ ["--cat-from" as string]: activeDef.from, ["--cat-to" as string]: activeDef.to, ["--cat-soft" as string]: activeDef.soft, ["--cat-accent" as string]: activeDef.from } as React.CSSProperties)
    : undefined;

  return (
    <main className={`mte-page mt-page-enter${view === "map" ? " mte-page--map" : ""}`} style={pageStyle}>
      <section className="mte-hero">
        <div className="mt-container">
          <p className="mte-kicker">{t("explore.heroKicker")}</p>
          <h1 className="mte-hero__title">
            {t("explore.heroTitleA")} <span className="mte-hero__title-accent">{t("explore.heroTitleB")}</span>
          </h1>
        </div>
      </section>

      <div className="mt-container mte-layout">
        <div className="mte-toolbar">
          <div className="mte-search glass glass--pill">
            <IconSearch width={20} height={20} />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("explore.search")}
              aria-label={t("explore.search")}
              autoComplete="off"
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} aria-label={t("explore.clear")}>
                <IconClose width={16} height={16} />
              </button>
            )}
          </div>

          <div className="mte-segment" role="group" aria-label={t("explore.viewLabel")}>
            <button type="button" className={view === "grid" ? "is-active" : undefined} onClick={() => setView("grid")}>
              <IconGrid width={16} height={16} />
              {t("explore.viewGrid")}
            </button>
            <button type="button" className={view === "map" ? "is-active" : undefined} onClick={() => setView("map")}>
              <IconMap width={16} height={16} />
              {t("nav.map")}
            </button>
          </div>

          {hasSector && (sectorCounts.publico > 0 || sectorCounts.privado > 0) && (
            <div className="mte-segment mte-segment--sector" role="group" aria-label={t("explore.sectorLabel")}>
              {(["todos", "publico", "privado"] as const).filter((opt) => opt === "todos" || sectorCounts[opt] > 0).map((opt) => {
                const label = opt === "todos" ? t("explore.sectorAll") : opt === "publico" ? t("explore.sectorPublic") : t("explore.sectorPrivate");
                return (
                  <button key={opt} type="button" className={sector === opt ? "is-active" : undefined} onClick={() => setSector(opt)}>
                    {label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <section className="mte-cats" aria-label={t("explore.topicsAria")}>
          <div className="mte-cats__head">
            <h2 className="mte-cats__title">{t("explore.topicsTitle")}</h2>
            <div className="mte-cats__head-actions">
              {(activeCat || query.trim() || sector !== "todos") && (
                <button type="button" className="mte-clear" onClick={clearAll}>{t("explore.clearFilters")}</button>
              )}
              <div className="mte-cats__nav">
                <button type="button" className="mte-cats__arrow" aria-label={lang === "es" ? "Ver categorías anteriores" : "See previous categories"} onClick={() => scrollBar(-1)}>
                  <span aria-hidden="true">‹</span>
                </button>
                <button type="button" className="mte-cats__arrow" aria-label={lang === "es" ? "Ver más categorías" : "See more categories"} onClick={() => scrollBar(1)}>
                  <span aria-hidden="true">›</span>
                </button>
              </div>
            </div>
          </div>

          <div className="mte-cats__bar" ref={barRef}>
            <button
              ref={(el) => { btnRefs.current["all"] = el; }}
              type="button"
              className={`mte-medal${activeCat === null ? " is-active" : ""}`}
              onClick={clearAll}
              aria-pressed={activeCat === null}
            >
              <span className="mte-medal__icon" aria-hidden="true"><CategoryIcon name="compass" width={18} height={18} /></span>
              <span className="mte-medal__name">{t("explore.allMaracaibo")}</span>
              <span className="mte-medal__count">{totalCount}</span>
            </button>

            {categories.map((cat) => {
              const count = counts[cat.slug] ?? 0;
              const active = activeCat === cat.slug;
              const comingSoon = count === 0;
              return (
                <button
                  key={cat.slug}
                  ref={(el) => { btnRefs.current[cat.slug] = el; }}
                  type="button"
                  className={`mte-medal${active ? " is-active" : ""}${comingSoon ? " is-soon" : ""}`}
                  style={{ ["--cat-from" as string]: cat.from, ["--cat-to" as string]: cat.to, ["--cat-soft" as string]: cat.soft }}
                  aria-pressed={active}
                  onClick={() => selectCat(cat.slug)}
                >
                  <span className="mte-medal__icon" aria-hidden="true"><CategoryIcon name={cat.icon} width={18} height={18} /></span>
                  <span className="mte-medal__name">{(cat.label || t(cat.nameKey))}</span>
                  <span className={`mte-medal__count${comingSoon ? " is-soon" : ""}`}>{comingSoon ? (lang === "es" ? "Pronto" : "Soon") : count}</span>
                </button>
              );
            })}
          </div>
        </section>

        <div className="mte-results-head">
          <div className="mte-results-head__left">
            <p className="mte-results-count" aria-live="polite">
              {visibleAll.length === 1 ? t("explore.countOne") : t("explore.countMany").replace("{n}", String(visibleAll.length))}
            </p>
          </div>

          <div className="mte-sort" role="group" aria-label={lang === "es" ? "Orden" : "Sort"}>
            <button type="button" className={sort === "popular" ? "is-active" : undefined} onClick={() => setSort("popular")}>{t("explore.sortPopular")}</button>
            <button type="button" className={sort === "az" ? "is-active" : undefined} onClick={() => setSort("az")}>{t("explore.sortAz")}</button>
          </div>
        </div>

        {view === "map" ? (
          <div className="mte-map-layout">
            <div className="mte-map-card">
              <Suspense fallback={<div className="mte-map-skeleton mt-skeleton" aria-hidden="true" />}>
                <MapView
                  places={mapList}
                  selectedSlug={mapFocus}
                  overview={activeCat === null && !deferredQuery}
                  onSelect={setMapFocus}
                  onOpenPlace={onOpenPlace}
                />
              </Suspense>
            </div>
            <div className="mte-map-list">
              {mapList.map((place) => (
                <button key={place.slug} type="button" className={`mte-map-item${mapFocus === place.slug ? " is-active" : ""}`} onClick={() => setMapFocus(place.slug)} onDoubleClick={() => onOpenPlace(place.slug)}>
                  <span className="mte-map-item__name">{place.name}</span>
                  <span className="mte-map-item__addr">{place.address}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div key={`${activeCat ?? "all"}-${deferredQuery}-${sector}-${sort}`} className="mte-results mte-results--swap">
              {isHotelEmpty ? (
                <div className="mte-empty mte-empty--soon">
                  <div className="mte-empty__icon" aria-hidden="true"><CategoryIcon name="bed" width={56} height={56} /></div>
                  <p className="mte-empty__title">{lang === "es" ? "Próximamente en Maracaibo" : "Coming soon to Maracaibo"}</p>
                  <p className="mte-empty__text">{lang === "es" ? "Estamos preparando los mejores lugares para hospedarte en Maracaibo." : "We are preparing the best places to stay in Maracaibo."}</p>
                  <button type="button" className="mte-clear mte-clear--solid" onClick={clearAll}>{t("explore.allMaracaibo")}</button>
                </div>
              ) : (
                <PlaceGrid busy={loading}>
                  {loading
                    ? Array.from({ length: cols * 2 }, (_, index) => <PlaceCardSkeleton key={index} />)
                    : (() => { const anim = readExploreAnim(); return visible.map((place, index) => {
                        const c = categories.find((x) => x.slug === primaryCategory(place));
                        const delay = anim.anim === "none" ? 0 : Math.min(index, 11) * anim.stagger;
                        return (
                          <div
                            key={place.slug}
                            className={`mte-card-reveal mte-card-reveal--${anim.anim}`}
                            style={{ animationDelay: `${delay}ms`, animationDuration: `${anim.duration}ms`, ["--cat-from" as string]: c?.from, ["--cat-to" as string]: c?.to, ["--cat-soft" as string]: c?.soft }}
                          >
                            <PlaceCard
                              place={place}
                              saved={savedSet.has(place.slug)}
                              onOpen={onOpenPlace}
                              onToggleSave={onToggleSave}
                              eager={index < cols}
                            />
                          </div>
                        );
                      }); })()}
                </PlaceGrid>
              )}
            </div>

            {!loading && !isHotelEmpty && visibleAll.length === 0 && (
              <div className="mte-empty">
                <p className="mte-empty__title">{t("explore.empty")}</p>
                <p className="mte-empty__text">{t("explore.emptyBody")}</p>
                <button type="button" className="mte-clear mte-clear--solid" onClick={clearAll}>{t("explore.seeAllCta")}</button>
              </div>
            )}

            {!loading && activeCat === null && !deferredQuery && sector === "todos" && visibleAll.length > visibleCount && (
              <div className="mte-more">
                <button type="button" className="mte-clear mte-clear--solid" onClick={() => setVisibleCount((n) => n + 12)}>
                  {lang === "es" ? "Ver más lugares" : "See more places"}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
