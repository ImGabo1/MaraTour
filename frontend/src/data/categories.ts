import type { MessageKey } from "../i18n/messages";
import type { CategoryIconName } from "../components/icons";

/** Las categorías que puede explorar un visitante. El orden es el de la parrilla. */
export type CategorySlug =
  | "plazas"
  | "historia"
  | "cultura"
  | "fe"
  | "museos"
  | "naturaleza"
  | "lago"
  | "gastronomia"
  | "compras"
  | "salud"
  | "educacion"
  | "deportes"
  | "noche"
  | "transporte"
  | "arquitectura"
  | "hospedaje";

/** Familias para agrupar los temas en la exploración. */
export type CategoryGroup = "cultura" | "sabores" | "aire" | "ciudad";

export interface CategoryDef {
  slug: CategorySlug;
  nameKey: MessageKey;
  /** Nombre directo (para categorías creadas desde admin). */
  label?: string;
  icon: CategoryIconName;
  /** Color principal (inicio del degradado). */
  from: string;
  /** Color final del degradado. */
  to: string;
  /** Tinte suave para fondos de burbujas y fichas. */
  soft: string;
  /** Una frase corta que invita a entrar. */
  blurb: string;
  group: CategoryGroup;
  hidden?: boolean;
}

export const CATEGORY_GROUPS: readonly {
  slug: CategoryGroup;
  label: string;
  hint: string;
  icon: CategoryIconName;
  /** Identidad cromática de la familia, usada por las tarjetas de Explorar. */
  from: string;
  to: string;
  soft: string;
}[] = [
  {
    slug: "cultura",
    label: "Cultura e historia",
    hint: "Para caminar y entender la ciudad",
    icon: "museum",
    from: "#7B4FD6",
    to: "#A06AE8",
    soft: "#F1ECFB",
  },
  {
    slug: "sabores",
    label: "Sabores y vida",
    hint: "Para comer, comprar y salir de noche",
    icon: "utensils",
    from: "#E4372E",
    to: "#F28A5B",
    soft: "#FDEBE8",
  },
  {
    slug: "aire",
    label: "Aire libre",
    hint: "Para respirar, caminar y ver el lago",
    icon: "leaf",
    from: "#1FA67A",
    to: "#4FC7A0",
    soft: "#E8F7F1",
  },
  {
    slug: "ciudad",
    label: "La ciudad práctica",
    hint: "Servicios y datos para moverte",
    icon: "tower",
    from: "#0B5FA5",
    to: "#12B5CB",
    soft: "#E7F2FA",
  },
];

export const CATEGORIES: readonly CategoryDef[] = [
  {
    slug: "plazas",
    nameKey: "category.plazas",
    icon: "tree",
    from: "#4FAF72",
    to: "#23775A",
    soft: "#E7F4EA",
    blurb: "Puntos de encuentro, sombra y vida de barrio.",
    group: "aire",
  },
  {
    slug: "historia",
    nameKey: "category.historia",
    icon: "scroll",
    from: "#B07A4A",
    to: "#7A5236",
    soft: "#F5EADF",
    blurb: "Calles y edificios que cuentan cómo nació la ciudad.",
    group: "cultura",
  },
  {
    slug: "cultura",
    nameKey: "category.cultura",
    icon: "palette",
    from: "#8B7BD8",
    to: "#D96AA6",
    soft: "#F2EEFB",
    blurb: "Arte, teatro y espacios para sentir el Zulia.",
    group: "cultura",
  },
  {
    slug: "fe",
    nameKey: "category.fe",
    icon: "church",
    from: "#D9A24A",
    to: "#B86A5A",
    soft: "#FBF1E3",
    blurb: "Templos y devociones que mueven a todo un pueblo.",
    group: "cultura",
  },
  {
    slug: "museos",
    nameKey: "category.museos",
    icon: "columns",
    from: "#5A8DE0",
    to: "#6B5CCB",
    soft: "#EAF0FB",
    blurb: "Colecciones y memoria para entender Maracaibo.",
    group: "cultura",
  },
  {
    slug: "naturaleza",
    nameKey: "category.naturaleza",
    icon: "leaf",
    from: "#57A96F",
    to: "#2E8B63",
    soft: "#E7F4EA",
    blurb: "Verde, brisa y rincones para respirar.",
    group: "aire",
  },
  {
    slug: "lago",
    nameKey: "category.lago",
    icon: "waves",
    from: "#2FAFBE",
    to: "#1F7FA6",
    soft: "#E0F3F5",
    blurb: "Atardeceres frente al lago más grande de Latinoamérica.",
    group: "aire",
  },
  {
    slug: "gastronomia",
    nameKey: "category.gastronomia",
    icon: "utensils",
    from: "#F08A3C",
    to: "#D4472F",
    soft: "#FDEBE0",
    blurb: "Arepas, patacones y sabores que se recuerdan.",
    group: "sabores",
  },
  {
    slug: "compras",
    nameKey: "category.compras",
    icon: "bag",
    from: "#E26AA8",
    to: "#9A49C2",
    soft: "#FAE9F3",
    blurb: "Mercados, artesanía y centros para llevar un recuerdo.",
    group: "sabores",
  },
  {
    slug: "salud",
    nameKey: "category.salud",
    icon: "heartPulse",
    from: "#E05B5B",
    to: "#C44B6A",
    soft: "#FBE8E8",
    blurb: "Centros de atención para viajar con tranquilidad.",
    group: "ciudad",
  },
  {
    slug: "educacion",
    nameKey: "category.educacion",
    icon: "cap",
    from: "#4C8BD6",
    to: "#2B5C9E",
    soft: "#E8F0FA",
    blurb: "Universidades y espacios de conocimiento.",
    group: "ciudad",
  },
  {
    slug: "deportes",
    nameKey: "category.deportes",
    icon: "trophy",
    from: "#3FA672",
    to: "#1B7350",
    soft: "#E6F4EC",
    blurb: "Estadios y canchas donde late la pasión zuliana.",
    group: "aire",
  },
  {
    slug: "noche",
    nameKey: "category.noche",
    icon: "martini",
    from: "#6A5ACD",
    to: "#3E3A8F",
    soft: "#ECEAF8",
    blurb: "Música, terrazas y la energía de Bella Vista.",
    group: "sabores",
  },
  {
    slug: "hospedaje",
    nameKey: "category.hospedaje",
    icon: "bed",
    from: "#7BA7D7",
    to: "#5C8E7A",
    soft: "#EAF2F7",
    blurb: "Hoteles y posadas para descansar en Maracaibo.",
    group: "ciudad",
  },
  {
    slug: "transporte",
    nameKey: "category.transporte",
    icon: "bus",
    from: "#6A7C8C",
    to: "#33475A",
    soft: "#EBEFF2",
    blurb: "Cómo moverte y llegar a cada rincón.",
    group: "ciudad",
  },
  {
    slug: "arquitectura",
    nameKey: "category.arquitectura",
    icon: "drafting",
    from: "#B48763",
    to: "#775538",
    soft: "#F5ECE3",
    blurb: "Fachadas, plazas y obras que marcaron época.",
    group: "cultura",
  },
];

/** Temas que aparecen primero en la portada: los más turísticos. */
export const FEATURED_CATEGORY_SLUGS: readonly CategorySlug[] = [
  "historia",
  "gastronomia",
  "lago",
  "cultura",
  "plazas",
  "fe",
  "naturaleza",
  "noche",
];

const BY_SLUG = new Map<string, CategoryDef>(CATEGORIES.map((category) => [category.slug, category]));

function adminCategories(): CategoryDef[] | null {
  try {
    const raw = localStorage.getItem("maratour-admin-v1");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const cats = parsed?.categories;
    if (Array.isArray(cats) && cats.length) return cats.filter((c: any) => !c.hidden) as CategoryDef[];
  } catch {}
  return null;
}

export function getCategories(): CategoryDef[] {
  return adminCategories() ?? [...CATEGORIES];
}

export function isCategorySlug(value: string): value is CategorySlug {
  const cats = adminCategories();
  if (cats) return cats.some((c) => c.slug === value);
  return BY_SLUG.has(value);
}

export function categoryBySlug(slug: string): CategoryDef | undefined {
  const cats = adminCategories();
  if (cats) return cats.find((c) => c.slug === slug) ?? BY_SLUG.get(slug);
  return BY_SLUG.get(slug);
}

/** Traduce el nombre de una categoría; si no existe en el catálogo, devuelve `fallback`. */
export function categoryLabelKey(slug: string): MessageKey | null {
  return categoryBySlug(slug)?.nameKey ?? BY_SLUG.get(slug)?.nameKey ?? null;
}

export interface CategoryMedia {
  /** Foto de portada de la categoría. */
  image: string;
  /** Crédito visible para cumplir la licencia de la foto. */
  credit: string;
  /** Enlace a la ficha original de la imagen. */
  source?: string;
}

/**
 * Foto que representa cada categoría en la portada.
 *
 * Para cambiar una imagen, reemplaza el archivo o apunta `image` a la ruta
 * nueva. Cuando el equipo envíe las fotos definitivas, basta con editar este
 * mapa: no hay que tocar el diseño de las tarjetas.
 */
export const CATEGORY_MEDIA: Record<CategorySlug, CategoryMedia> = {
  plazas: {
    image: "/media/galeria/optimized/IMG_20261103_091819.jpg",
    credit: "Foto: Equipo Maratour · CC BY 4.0",
  },
  historia: {
    image: "/media/galeria/optimized/IMG_20261102_151725.jpg",
    credit: "Foto: Equipo Maratour · CC BY 4.0",
  },
  cultura: {
    image: "/media/galeria/optimized/IMG_20261102_151730.jpg",
    credit: "Foto: Equipo Maratour · CC BY 4.0",
  },
  fe: {
    image: "/media/galeria/optimized/IMG_20261103_090135.jpg",
    credit: "Foto: Equipo Maratour · CC BY 4.0",
  },
  museos: {
    image: "/media/galeria/optimized/IMG_20261103_090136.jpg",
    credit: "Foto: Equipo Maratour · CC BY 4.0",
  },
  naturaleza: {
    image: "/media/galeria/optimized/IMG_20261103_090135.jpg",
    credit: "Foto: Equipo Maratour · CC BY 4.0",
  },
  lago: {
    image: "/media/galeria/optimized/IMG_20261102_160508.jpg",
    credit: "Foto: Equipo Maratour · CC BY 4.0",
  },
  gastronomia: {
    image: "/media/galeria/optimized/IMG_20261103_092240.jpg",
    credit: "Foto: Equipo Maratour · CC BY 4.0",
  },
  compras: {
    image: "/media/galeria/optimized/IMG_20261102_151730.jpg",
    credit: "Foto: Equipo Maratour · CC BY 4.0",
  },
  salud: {
    image: "/media/galeria/optimized/IMG_20261103_095026.jpg",
    credit: "Foto: Equipo Maratour · CC BY 4.0",
  },
  educacion: {
    image: "/media/galeria/optimized/IMG_20261103_095011.jpg",
    credit: "Foto: Equipo Maratour · CC BY 4.0",
  },
  deportes: {
    image: "/media/galeria/optimized/IMG_20261103_094027.jpg",
    credit: "Foto: Equipo Maratour · CC BY 4.0",
  },
  noche: {
    image: "/media/galeria/optimized/IMG_20261103_095026.jpg",
    credit: "Foto: Equipo Maratour · CC BY 4.0",
  },
  transporte: {
    image: "/media/galeria/optimized/IMG_20261102_160505.jpg",
    credit: "Foto: Equipo Maratour · CC BY 4.0",
  },
  arquitectura: {
    image: "/media/galeria/optimized/IMG_20261103_094027.jpg",
    credit: "Foto: Equipo Maratour · CC BY 4.0",
  },
  hospedaje: {
    image: "/media/galeria/optimized/IMG_20261103_095011.jpg",
    credit: "Foto: Equipo Maratour · CC BY 4.0",
  },
};
