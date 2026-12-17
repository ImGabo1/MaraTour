import { useMemo, useState } from "react";
import { getCategories, categoryBySlug, type CategorySlug } from "../data/categories";
import { formatUsdRange, type Diet } from "../data/food";
import { useI18n } from "../i18n/I18nProvider";
import type { MessageKey } from "../i18n/messages";
import {
  buildPlan,
  planSlugs,
  type Budget,
  type Companion,
  type Pace,
  type PlanResult,
} from "../lib/planner";
import type { Page } from "../hooks/usePageRoute";
import type { AuthSession } from "../lib/auth";
import type { Place } from "../types";
import { PlaceImage } from "../components/PlaceImage";
import "./PlanPages.css";
import { CategoryIcon, IconArrowRight, IconBulb, IconCalendar, IconCheck, IconClock, IconHeart, IconHome, IconLeaf, IconRotate, IconRoute, IconSparkles, IconStar, IconUser, IconUsers, IconWallet, type CategoryIconName } from "../components/icons";

interface Props {
  places: readonly Place[];
  saved: readonly string[];
  session?: AuthSession | null;
  onOpenPlace: (slug: string) => void;
  onSavePlan: (slugs: readonly string[]) => void;
  onNavigate: (page: Page) => void;
}

const COMPANIONS: readonly { value: Companion; icon: typeof IconUser }[] = [
  { value: "solo", icon: IconUser },
  { value: "pareja", icon: IconHeart },
  { value: "familia", icon: IconHome },
  { value: "amigos", icon: IconUsers },
];

const PACES: readonly Pace[] = ["relajado", "equilibrado", "intenso"];

const BUDGETS: readonly Budget[] = ["$", "$$", "$$$"];

const DIETS: readonly { value: Diet; icon: CategoryIconName }[] = [
  { value: "todos", icon: "utensils" },
  { value: "vegetariano", icon: "leaf" },
  { value: "mariscos", icon: "waves" },
];

const FOOD_KEYS = ["breakfast", "lunch", "dinner", "sweet"] as const;

/** Sistema experto: convierte gustos, días y compañía en un plan completo con comidas. */
export function PlannerPage({ places, saved, session, onOpenPlace, onSavePlan, onNavigate }: Props) {
  const { t, lang } = useI18n();
  const isGuest = !session || session.kind === "guest";
  const [step, setStep] = useState<0 | 1>(0);
  const [days, setDays] = useState(2);
  const [companion, setCompanion] = useState<Companion>("pareja");
  const [pace, setPace] = useState<Pace>("equilibrado");
  const [interests, setInterests] = useState<CategorySlug[]>(["historia", "gastronomia", "lago"]);
  const [budget, setBudget] = useState<Budget>("$$");
  const [budgetLimit, setBudgetLimit] = useState<number | null>(100);
  const [diet, setDiet] = useState<Diet>("todos");
  const [want360, setWant360] = useState(true);
  const [wantNightlife, setWantNightlife] = useState(false);
  const [plan, setPlan] = useState<PlanResult | null>(null);

  const savedSet = useMemo(() => new Set(saved), [saved]);
  const planSaved = plan ? planSlugs(plan).every((slug) => savedSet.has(slug)) : false;

  const toggleInterest = (slug: CategorySlug) => {
    setInterests((current) =>
      current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug]
    );
  };

  const generate = () => {
    const result = buildPlan(places, {
      days,
      companion,
      pace,
      interests: interests.length > 0 ? interests : ["cultura"],
      budget,
      budgetLimit,
      diet,
      want360,
      wantNightlife,
    });
    setPlan(result);
    window.requestAnimationFrame(() => {
      document.getElementById("plan-resultado")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const reset = () => {
    setPlan(null);
    setStep(0);
  };

  return (
    <main className="mtn mt-page-enter">
      <section className="mtn-hero">
        <div className="mt-container">
          <p className="mtn-kicker">
            <IconSparkles width={15} height={15} />
            {t("plan.kicker")}
          </p>
          <h1 className="mtn-hero__title">
            {t("plan.title1")}<span>{t("plan.title2")}</span>
          </h1>
          <p className="mtn-hero__lead">
            {t("plan.lead")}
          </p>
        </div>
      </section>

      <div className="mt-container mtn-planner__layout">
        {!plan ? (
          <div className="mtn-planner__grid">
          <div className="mtn-wizard">
            {isGuest && (
              <div className="mtn-banner">
                <span>
                  <IconBulb width={16} height={16} aria-hidden="true" style={{ verticalAlign: "-3px" }} />{" "}
                  <strong>{t("plan.guest.title")}</strong> {t("plan.guest.body")}{" "}
                  <button type="button" className="mtn-link" onClick={() => onNavigate("registro")}>
                    {t("plan.guest.cta")}
                  </button>.
                </span>
              </div>
            )}
            <div className="mtn-wizard__steps" aria-label={t("plan.steps.aria")}>
              <span className={step >= 0 ? "is-active" : undefined}>
                <b>1</b> {t("plan.steps.trip")}
              </span>
              <span className={step >= 1 ? "is-active" : undefined}>
                <b>2</b> {t("plan.steps.taste")}
              </span>
              <span>
                <b>3</b> {t("plan.steps.plan")}
              </span>
            </div>

            {step === 0 ? (
              <section className="mtn-wizard__panel">
                <div className="mtn-wizard__head">
                  <p className="mtn-kicker">{t("plan.step1")}</p>
                  <h2>{t("plan.s1.title")}</h2>
                  <p>{t("plan.s1.lead")}</p>
                </div>

                <div className="mtn-field">
                  <span className="mtn-field__label">
                    <IconCalendar width={17} height={17} />
                    {t("plan.days.q")}
                  </span>
                  <div className="mtn-daypick">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        type="button"
                        className={days === value ? "is-active" : undefined}
                        onClick={() => setDays(value)}
                      >
                        <b>{value}</b>
                        <span>{value === 1 ? t("plan.day.one") : t("plan.day.many")}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mtn-field">
                  <span className="mtn-field__label">
                    <IconUsers width={17} height={17} />
                    {t("plan.with.q")}
                  </span>
                  <div className="mtn-options mtn-options--four">
                    {COMPANIONS.map((option) => {
                      const Icon = option.icon;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          className={`mtn-option${companion === option.value ? " is-active" : ""}`}
                          onClick={() => setCompanion(option.value)}
                        >
                          <span className="mtn-option__icon" aria-hidden="true">
                            <Icon width={20} height={20} />
                          </span>
                          <strong>{t(`plan.with.${option.value}` as MessageKey)}</strong>
                          <small>{t(`plan.with.${option.value}.hint` as MessageKey)}</small>
                          {companion === option.value && <IconCheck width={15} height={15} />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mtn-field">
                  <span className="mtn-field__label">
                    <IconClock width={17} height={17} />
                    {t("plan.pace.q")}
                  </span>
                  <div className="mtn-options mtn-options--three">
                    {PACES.map((option) => (
                      <button
                        key={option}
                        type="button"
                        className={`mtn-option mtn-option--compact${pace === option ? " is-active" : ""}`}
                        onClick={() => setPace(option)}
                      >
                        <strong>{t(`plan.pace.${option}` as MessageKey)}</strong>
                        <small>{t(`plan.pace.${option}.hint` as MessageKey)}</small>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mtn-wizard__actions">
                  <span />
                  <button type="button" className="mt-btn mt-btn--primary" onClick={() => setStep(1)}>
                    {t("plan.next")}
                    <IconArrowRight width={17} height={17} />
                  </button>
                </div>
              </section>
            ) : (
              <section className="mtn-wizard__panel">
                <div className="mtn-wizard__head">
                  <p className="mtn-kicker">{t("plan.step2")}</p>
                  <h2>{t("plan.s2.title")}</h2>
                  <p>{t("plan.s2.lead")}</p>
                </div>

                <div className="mtn-field">
                  <span className="mtn-field__label">
                    <IconHeart width={17} height={17} />
                    {t("plan.interests")}
                  </span>
                  <div className="mtn-interest-grid">
                    {getCategories().map((category) => (
                      <button
                        key={category.slug}
                        type="button"
                        className={`mtn-interest${interests.includes(category.slug) ? " is-active" : ""}`}
                        style={{
                          ["--from" as string]: category.from,
                          ["--to" as string]: category.to,
                          ["--soft" as string]: category.soft,
                        }}
                        onClick={() => toggleInterest(category.slug)}
                        aria-pressed={interests.includes(category.slug)}
                      >
                        <span className="mtn-interest__icon">
                          <CategoryIcon name={category.icon} width={18} height={18} />
                        </span>
                        <span className="mtn-interest__copy">
                          <strong>{(category.label || t(category.nameKey))}</strong>
                          <small>{t(`plan.blurb.${category.slug}` as MessageKey)}</small>
                        </span>
                        {interests.includes(category.slug) && <IconCheck width={14} height={14} />}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mtn-field">
                  <span className="mtn-field__label">
                    <IconWallet width={17} height={17} />
                    {t("plan.budget")}
                  </span>
                  <div className="mtn-options mtn-options--three">
                    {BUDGETS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        className={`mtn-option mtn-option--compact${budget === option ? " is-active" : ""}`}
                        onClick={() => {
                          setBudget(option);
                          if (option === "$") setBudgetLimit(20);
                          else if (option === "$$") setBudgetLimit(100);
                          else setBudgetLimit(null);
                        }}
                      >
                        <strong>
                          {option === "$" ? (lang === "es" ? "Económico" : "Budget") : option === "$$" ? (lang === "es" ? "Cómodo" : "Comfort") : (lang === "es" ? "Sin límite" : "No limit")}
                        </strong>
                        <small>{t(`plan.budget.${option}.hint` as MessageKey)}</small>
                      </button>
                    ))}
                  </div>
                  {budget !== "$$$" && (
                    <div className="mtn-budget-limit">
                      <p className="mtn-budget-limit__label">{lang === "es" ? "Presupuesto aprox. por persona / día" : "Approx. budget per person / day"}</p>
                      <div className="mtn-budget-limit__options">
                        {(budget === "$" ? [5,10,15,20,30,40,50] : [50,75,100,150,200,300]).map((amount) => (
                          <button
                            key={amount}
                            type="button"
                            className={`mtn-budget-pill${budgetLimit === amount ? " is-active" : ""}`}
                            onClick={() => setBudgetLimit(amount)}
                          >
                            ${amount}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="mtn-field">
                  <span className="mtn-field__label">
                    <IconLeaf width={17} height={17} />
                    {t("plan.diet.q")}
                  </span>
                  <div className="mtn-options mtn-options--three">
                    {DIETS.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        className={`mtn-option mtn-option--compact${diet === option.value ? " is-active" : ""}`}
                        onClick={() => setDiet(option.value)}
                      >
                        <strong className="mtn-option__inline">
                          <CategoryIcon name={option.icon} width={17} height={17} />
                          <span>{t(`plan.diet.${option.value}` as MessageKey)}</span>
                        </strong>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mtn-toggles">
                  <button
                    type="button"
                    className={`mtn-toggle${want360 ? " is-active" : ""}`}
                    aria-pressed={want360}
                    onClick={() => setWant360((value) => !value)}
                  >
                    <IconRotate width={18} height={18} />
                    <span>
                      <strong>{t("plan.want360")}</strong>
                      <small>{t("plan.want360.hint")}</small>
                    </span>
                    <i aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={`mtn-toggle${wantNightlife ? " is-active" : ""}`}
                    aria-pressed={wantNightlife}
                    onClick={() => setWantNightlife((value) => !value)}
                  >
                    <IconStar width={18} height={18} />
                    <span>
                      <strong>{t("plan.nightlife")}</strong>
                      <small>{t("plan.nightlife.hint")}</small>
                    </span>
                    <i aria-hidden="true" />
                  </button>
                </div>

                <div className="mtn-wizard__actions">
                  <button type="button" className="mt-btn mt-btn--soft" onClick={() => setStep(0)}>
                    {t("plan.back")}
                  </button>
                  <button type="button" className="mt-btn mt-btn--primary" onClick={generate}>
                    <IconSparkles width={17} height={17} />
                    {t("plan.create")}
                  </button>
                </div>
              </section>
            )}
          </div>

          <aside className="mtn-preview" aria-label={lang === "es" ? "Resumen de tu viaje" : "Trip summary"}>
            <div className="mtn-preview__card">
              <p className="mtn-kicker"><IconSparkles width={14} height={14} /> {lang === "es" ? "Tu viaje a la medida" : "Your custom trip"}</p>
              <h3 className="mtn-preview__title">{lang === "es" ? "Así va tu plan" : "Your plan so far"}</h3>
              <div className="mtn-preview__stats">
                <div className="mtn-preview__stat"><span className="mtn-preview__icon"><IconCalendar width={18} height={18} /></span><div><b>{days}</b><small>{days === 1 ? (lang==="es"?"día":"day") : (lang==="es"?"días":"days")}</small></div></div>
                <div className="mtn-preview__stat"><span className="mtn-preview__icon">{(() => { const CIcon = COMPANIONS.find(c=>c.value===companion)?.icon || IconUsers; return <CIcon width={18} height={18} />; })()}</span><div><b>{t(`plan.with.${companion}` as MessageKey)}</b><small>{lang==="es"?"compañía":"companions"}</small></div></div>
                <div className="mtn-preview__stat"><span className="mtn-preview__icon"><IconClock width={18} height={18} /></span><div><b>{t(`plan.pace.${pace}` as MessageKey)}</b><small>{lang==="es"?"ritmo":"pace"}</small></div></div>
                <div className="mtn-preview__stat"><span className="mtn-preview__icon"><IconWallet width={18} height={18} /></span><div><b>{budgetLimit ? `$${budgetLimit}` : (lang === "es" ? "Libre" : "Free")}</b><small>{lang === "es" ? "por persona / día" : "per person / day"}</small></div></div>
              </div>

              <div className="mtn-preview__block">
                <p className="mtn-preview__label">{lang === "es" ? "Tus intereses" : "Your interests"}</p>
                <div className="mtn-preview__chips">
                  {(interests.length ? interests : ["cultura"]).map((slug) => {
                    const cat = categoryBySlug(slug);
                    if (!cat) return null;
                    return <span key={slug} className="mtn-preview__chip" style={{ ["--from" as string]: cat.from, ["--soft" as string]: cat.soft }}><CategoryIcon name={cat.icon} width={13} height={13} />{(cat.label || t(cat.nameKey))}</span>;
                  })}
                </div>
              </div>

              <div className="mtn-preview__block">
                <p className="mtn-preview__label">{lang === "es" ? "Extras" : "Extras"}</p>
                <ul className="mtn-preview__list">
                  <li className={want360 ? "is-on" : undefined}><IconRotate width={15} height={15} /> {t("plan.want360")}</li>
                  <li className={wantNightlife ? "is-on" : undefined}><IconStar width={15} height={15} /> {t("plan.nightlife")}</li>
                  <li className="is-on"><CategoryIcon name={DIETS.find((d) => d.value === diet)?.icon || "utensils"} width={15} height={15} /> {t(`plan.diet.${diet}` as MessageKey)}</li>
                </ul>
              </div>

              <div className="mtn-preview__mini">
                <div className="mtn-preview__mini-art" aria-hidden="true">
                  <svg className="mtn-preview__scene" viewBox="0 0 320 120" xmlns="http://www.w3.org/2000/svg" role="presentation">
                    <defs>
                      <linearGradient id="psky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#BEEBFF"/><stop offset="100%" stopColor="#FFF1C9"/></linearGradient>
                      <linearGradient id="psea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7DD3F7"/><stop offset="100%" stopColor="#3BA7D8"/></linearGradient>
                      <linearGradient id="psand" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#F7E2A6"/><stop offset="100%" stopColor="#EBCB7A"/></linearGradient>
                    </defs>
                    <rect width="320" height="120" rx="18" fill="url(#psky)"/>
                    <circle cx="252" cy="38" r="22" fill="#FFD86A"/>
                    <circle cx="252" cy="38" r="28" fill="#FFD86A" opacity=".18"/>
                    <path d="M0 78 C40 68, 70 88, 110 76 C150 64, 180 86, 220 74 C260 62, 290 80, 320 72 L320 120 L0 120 Z" fill="url(#psea)" opacity=".9"/>
                    <path d="M0 92 C45 86, 80 98, 130 90 C180 82, 220 98, 270 90 C295 86, 310 90, 320 88 L320 120 L0 120 Z" fill="url(#psea)" opacity=".55"/>
                    <path d="M0 98 C50 96, 90 106, 140 100 C190 94, 240 108, 320 98 L320 120 L0 120 Z" fill="url(#psand)"/>
                    <g fill="#fff" opacity=".75">
                      <ellipse cx="58" cy="30" rx="22" ry="8"/><ellipse cx="74" cy="26" rx="14" ry="7"/><ellipse cx="42" cy="28" rx="12" ry="6"/>
                    </g>
                    <g stroke="#8A5A2B" strokeWidth="3" strokeLinecap="round"><line x1="56" y1="58" x2="56" y2="98"/><line x1="82" y1="60" x2="82" y2="98"/><line x1="36" y1="72" x2="102" y2="68"/></g>
                    <path d="M28 72 C40 58, 62 56, 70 68 C82 56, 104 60, 112 74 C98 76, 84 74, 70 76 C56 74, 42 76, 28 72 Z" fill="#D95F6A"/>
                    <path d="M28 72 C40 78, 56 80, 70 78 C84 80, 100 78, 112 74" fill="none" stroke="#F2A7B0" strokeWidth="2"/>
                    <g transform="translate(250 52)"><path d="M20 46c-2-10-2-20 2-32" stroke="#9A6A3A" strokeWidth="4" strokeLinecap="round"/><path d="M22 14c-10-8-18-8-28-4 8 4 14 10 18 18" fill="#4FAE6A"/><path d="M22 14c10-8 18-8 28-4-8 4-14 10-18 18" fill="#6CC985"/><path d="M22 14c-2-10 0-18 6-26 2 10 0 18-6 26" fill="#5FBE7A"/><path d="M22 14c-12 0-20 4-28 12 10 0 18-2 28-12" fill="#3F9D5D"/><path d="M22 14c12 0 20 4 28 12-10 0-18-2-28-12" fill="#58B874"/></g>
                    <path d="M126 52h58l-5 10H131l-5-10Z" fill="#FFFFFF" stroke="#D8DDE5" strokeWidth="1.5"/>
                    <path d="M131 52l5-10h48l5 10" fill="#FFF7E6" stroke="#E8DCC5" strokeWidth="1.5"/>
                    <path d="M150 30v12M160 30v12" stroke="#8A5A2B" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                </div>
                <p>{lang === "es" ? "Arma tu ruta y descubre Maracaibo a tu ritmo." : "Build your route and discover Maracaibo your way."}</p>
              </div>
            </div>
          </aside>
          </div>
        ) : (
          <PlanResultView
            plan={plan}
            planSaved={planSaved}
            isGuest={isGuest}
            onOpenPlace={onOpenPlace}
            onSave={() => onSavePlan(planSlugs(plan))}
            onReset={reset}
            onNavigate={onNavigate}
          />
        )}
      </div>
    </main>
  );
}

function PlanResultView({
  plan,
  planSaved,
  isGuest,
  onOpenPlace,
  onSave,
  onReset,
  onNavigate,
}: {
  plan: PlanResult;
  planSaved: boolean;
  isGuest: boolean;
  onOpenPlace: (slug: string) => void;
  onSave: () => void;
  onReset: () => void;
  onNavigate: (page: Page) => void;
}) {
  const { t, lang } = useI18n();
  return (
    <section id="plan-resultado" className="mtn-result">
      {isGuest && (
        <div className="mtn-notice">
          <span className="mtn-notice__icon" aria-hidden="true">
            <IconBulb width={22} height={22} />
          </span>
          <div className="mtn-notice__text">
            <strong>{t("plan.guest.title")}</strong>
            <p>{t("plan.guest.body")}</p>
          </div>
          <button
            type="button"
            className="mt-btn mt-btn--primary"
            onClick={() => onNavigate("registro")}
          >
            {t("plan.guest.cta")}
          </button>
        </div>
      )}
      <header className="mtn-result__hero">
        <div className="mtn-result__score">
          <span style={{ ["--score" as string]: plan.score }}>
            <b>{plan.score}%</b>
          </span>
          <small>{t("plan.score")}</small>
        </div>
        <div className="mtn-result__copy">
          <p className="mtn-kicker">{t("plan.ready")}</p>
          <h2>{plan.days.length === 1 ? t("plan.oneday") : t("plan.ndays", { n: plan.days.length })}</h2>
          <p>{plan.summary}</p>
          <div className="mtn-result__estimate" aria-label={lang === "es" ? "Presupuesto estimado" : "Estimated budget"}>
            <div className="mtn-result__estimate-main">
              <IconWallet width={18} height={18} />
              <div>
                <strong>{lang === "es" ? "Presupuesto estimado" : "Estimated budget"}: ${plan.estimate.total[0]}–${plan.estimate.total[1]} USD</strong>
                <small>{lang === "es" ? "por persona · aprox." : "per person · approx."} ({`$${plan.estimate.perDay[0]}–$${plan.estimate.perDay[1]}/${lang === "es" ? "día" : "day"}`})</small>
              </div>
            </div>
            <p className="mtn-result__estimate-note">{plan.estimate.note} {lang === "es" ? "Los precios pueden variar." : "Prices may vary."}</p>
          </div>
          <div className="mtn-result__tags">
            {plan.tags.map((tag) => {
              const category = categoryBySlug(tag);
              if (!category) return null;
              return (
                <span key={tag} style={{ ["--from" as string]: category.from, ["--to" as string]: category.to }}>
                  <CategoryIcon name={category.icon} width={13} height={13} />
                  {(category.label || t(category.nameKey))}
                </span>
              );
            })}
          </div>
        </div>
        <div className="mtn-result__actions">
          <button type="button" className="mt-btn mt-btn--primary" onClick={onSave} disabled={planSaved}>
            <IconHeart width={17} height={17} />
            {planSaved ? t("plan.saved") : t("plan.save")}
          </button>
          <button type="button" className="mt-btn mt-btn--soft" onClick={() => onNavigate("mi-ruta")}>
            <IconRoute width={17} height={17} />
            {t("plan.openroute")}
          </button>
          <button type="button" className="mt-btn mt-btn--soft" onClick={onReset}>
            {t("plan.adjust")}
          </button>
        </div>
      </header>

      <div className="mtn-days">
        {plan.days.map((day) => (
          <article key={day.day} className="mtn-day">
            <header className="mtn-day__head">
              <span className="mtn-day__number">{String(day.day).padStart(2, "0")}</span>
              <div>
                <p className="mtn-kicker">{t("plan.dayn", { n: day.day })}</p>
                <h3>{day.title}</h3>
              </div>
              <span className="mtn-day__count">
                {day.stops.length} {day.stops.length === 1 ? t("plan.stop.one") : t("plan.stop.many")}
              </span>
            </header>

            <div className="mtn-day__timeline">
              {day.stops.map((stop) => {
                const category = categoryBySlug(stop.place.category);
                return (
                  <button
                    key={stop.place.slug}
                    type="button"
                    className="mtn-stop"
                    onClick={() => onOpenPlace(stop.place.slug)}
                  >
                    <span className="mtn-stop__time">
                      <IconClock width={13} height={13} />
                      {t(`plan.slot.${stop.slot}` as MessageKey)}
                    </span>
                    <span className="mtn-stop__media">
                      <PlaceImage place={stop.place} ratio="thumb" decorative />
                    </span>
                    <span className="mtn-stop__body">
                      <strong>{stop.place.name}</strong>
                      <small>{stop.reason}</small>
                      <span className="mtn-stop__meta">
                        {category && (
                          <span
                            className="mtn-stop__cat"
                            style={{ ["--from" as string]: category.from, ["--to" as string]: category.to }}
                          >
                            {stop.place.categoryName}
                          </span>
                        )}
                        {stop.place.panoUrl && (
                          <span className="mtn-stop__pano">
                            <IconRotate width={12} height={12} />
                            360°
                          </span>
                        )}
                      </span>
                    </span>
                    <IconArrowRight width={17} height={17} />
                  </button>
                );
              })}
            </div>

            <div className="mtn-day__food">
              <p className="mtn-day__food-title">
                <IconSparkles width={15} height={15} />
                {t("plan.flavors")}
              </p>
              <div className="mtn-food-grid">
                {Object.entries(day.food).map(([key, spot]) => (
                  <div key={key} className="mtn-food">
                    <span>{(FOOD_KEYS as readonly string[]).includes(key) ? t(`plan.food.${key}` as MessageKey) : key}</span>
                    <strong>{spot.dish}</strong>
                    <small>{spot.where}</small>
                    <b className="mtn-food__price">{formatUsdRange(spot.approxUsd)} <small>aprox.</small></b>
                  </div>
                ))}
              </div>
            </div>

            <p className="mtn-day__tip">
              <IconBulb width={16} height={16} />
              {day.tip}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
