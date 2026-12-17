import { useMemo, useState } from "react";
import { CategoryIcon, IconCalendar, IconFlame, IconMapPin, IconSparkles, IconArrowRight, IconSun } from "../components/icons";
import { useI18n } from "../i18n/I18nProvider";
import "./EssencePage.css";

interface Props {
  onOpenPlace: (slug: string) => void;
}

type EventItem = {
  id: string;
  day: number;
  month: number; // 1-12
  monthShort: string;
  title: string;
  text: string;
  placeSlug?: string;
  placeLabel?: string;
  accent: string;
};

const EVENTS: EventItem[] = [
  { id: "paz", day: 24, month: 1, monthShort: "Ene", title: "Día de Nuestra Señora de la Paz", text: "Celebración religiosa y cultural con encuentros comunitarios y muestras de fe marabina.", placeSlug: "catedral-maracaibo", placeLabel: "Catedral de Maracaibo", accent: "#A7D8A0" },
  { id: "udon", day: 28, month: 1, monthShort: "Ene", title: "Natalicio de Udón Pérez", text: "Homenaje al poeta zuliano autor de versos que acompañan la identidad regional.", placeSlug: "plaza-bolivar", placeLabel: "Plaza Bolívar", accent: "#C9B3FF" },
  { id: "candelaria", day: 2, month: 2, monthShort: "Feb", title: "Día de la Candelaria", text: "Misa y procesión en honor a la Virgen de la Candelaria, patrona espiritual de Maracaibo.", placeSlug: "catedral-maracaibo", placeLabel: "Centro histórico / Catedral", accent: "#FFC83D" },
  { id: "chinita-dia", day: 8, month: 9, monthShort: "Sep", title: "Día de la Virgen de la Chinita", text: "La gran celebración marabina: misa, procesión y gaitas en honor a la Chinita.", placeSlug: "basilica-chiquinquira", placeLabel: "Basílica de la Chinita", accent: "#FFC83D" },
  { id: "aniversario", day: 24, month: 10, monthShort: "Oct", title: "Aniversario de Maracaibo", text: "Conmemoración de la ciudad con actos culturales, música y orgullo zuliano.", placeSlug: "plaza-bolivar", placeLabel: "Plaza Bolívar", accent: "#7DD3C7" },
  { id: "amanecer", day: 31, month: 10, monthShort: "Oct", title: "Amanecer Piperil", text: "Gaitas y gaiteros despiertan Maracaibo en el inicio oficial de la temporada.", placeSlug: "basilica-chiquinquira", placeLabel: "Basílica de la Chinita", accent: "#8BC7FF" },
  { id: "bajada", day: 17, month: 11, monthShort: "Nov", title: "Bajada de la Chinita", text: "Bajada de la tablita de la Virgen. Miles de fieles acompañan el acto en un ambiente de fe y fiesta.", placeSlug: "basilica-chiquinquira", placeLabel: "Basílica de la Chinita", accent: "#FFB067" },
  { id: "feria", day: 18, month: 11, monthShort: "Nov", title: "Feria de la Chinita", text: "Inicio de la feria con amanecer gaitero, música y devoción popular por toda la ciudad.", placeSlug: "basilica-chiquinquira", placeLabel: "Basílica de la Chinita", accent: "#F59AB2" },
  { id: "bella-vista", day: 1, month: 12, monthShort: "Dic", title: "Encendido de Bella Vista", text: "Luces, gaitas y ambiente navideño en una de las avenidas más emblemáticas de la ciudad.", placeLabel: "Avenida Bella Vista", accent: "#FFD36E" },
  { id: "nochebuena", day: 24, month: 12, monthShort: "Dic", title: "Nochebuena y gaitas", text: "La gaita zuliana suena en casas, templos y plazas. Diciembre en Maracaibo tiene su propio ritmo.", placeSlug: "plaza-bolivar", placeLabel: "Plaza Bolívar", accent: "#9FD8A5" },
];

const MONTHS = [
  { n: 1, name: "Enero" }, { n: 2, name: "Febrero" }, { n: 3, name: "Marzo" }, { n: 4, name: "Abril" },
  { n: 5, name: "Mayo" }, { n: 6, name: "Junio" }, { n: 7, name: "Julio" }, { n: 8, name: "Agosto" },
  { n: 9, name: "Septiembre" }, { n: 10, name: "Octubre" }, { n: 11, name: "Noviembre" }, { n: 12, name: "Diciembre" },
];

const FOOD_FIGURES = [
  { name: "Patacón", desc: "Plátano frito crujiente relleno de carne, pollo, queso y salsas.", kind: "patacon" },
  { name: "Tumbarancho", desc: "Arepa frita rellena y bañada en salsa, clásica de la noche marabina.", kind: "arepa" },
  { name: "Pabellón criollo", desc: "Arroz, caraotas, plátano maduro y carne mechada. El plato más querido.", kind: "pabellon" },
  { name: "Mandocas", desc: "Rosquitas fritas de plátano y papelón, perfectas con queso.", kind: "mandoca" },
  { name: "Yoyos", desc: "Plátano maduro con queso, frito y dorado. Dulce y salado.", kind: "yoyo" },
  { name: "Cepillado", desc: "Hielo raspado con siropes de colores para vencer el sol zuliano.", kind: "cepillado" },
] as const;

const MUSIC: readonly { name: string; desc: string; tone: string; kind: "music" | "flame" | "sparkles" | "sun" }[] = [
  { name: "Gaita zuliana", desc: "El sonido que define la Navidad marabina. Tamborera, furruco, cuatro y charrasca en pura fiesta.", tone: "#FFF1BF", kind: "music" },
  { name: "Guaracha", desc: "Ritmo alegre y bailable que enciende cualquier reunión con sabor zuliano.", tone: "#FDE3F0", kind: "flame" },
  { name: "Salsa", desc: "Clave, brass y pista llena. Maracaibo la baila con orgullo en cada fiesta.", tone: "#DFF3FF", kind: "sparkles" },
  { name: "Merengue", desc: "Rápido, tropical y contagioso. Imposible quedarse quieto cuando suena.", tone: "#E7F7E6", kind: "sun" },
];

const TRADITIONS = [
  { title: "La Gaita Zuliana", text: "Ritmo navideño y patrimonio sonoro de Maracaibo. Tamborera, furruco, charrasca y cuatro le dan vida.", color: "#FFF1BF" },
  { title: "La Feria de la Chinita", text: "Temporada de fe, música, béisbol y encuentros que llena la ciudad de alegría.", color: "#FBE4EC" },
  { title: "El Habla Maracucha", text: "Voseo, humor rápido y palabras propias. Hablar maracucho es hablar con cariño y ritmo.", color: "#E2F4FB" },
  { title: "Atardecer en el Lago", text: "Ver caer el sol sobre el Lago de Maracaibo es un ritual cotidiano y hermoso.", color: "#E7F4EA" },
];


function InstrumentFigure({ kind }: { kind: "cuatro" | "tambora" | "charrasca" | "furruco" }) {
  const common = { width: 160, height: 170, viewBox: "0 0 160 170", fill: "none" as const, xmlns: "http://www.w3.org/2000/svg" };
  if (kind === "cuatro") return (
    <svg {...common} aria-hidden="true">
      <defs>
        <linearGradient id="cuerpo4" x1="40" y1="50" x2="120" y2="150" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F2C989"/><stop offset=".45" stopColor="#E2A85A"/><stop offset="1" stopColor="#B86A2E"/>
        </linearGradient>
        <linearGradient id="mango4" x1="72" y1="10" x2="92" y2="70" gradientUnits="userSpaceOnUse">
          <stop stopColor="#8A5A32"/><stop offset="1" stopColor="#5A3318"/>
        </linearGradient>
        <radialGradient id="boca4" cx="0" cy="0" r="1" gradientTransform="translate(78 112) rotate(90) scale(18 18)">
          <stop stopColor="#3A1E10"/><stop offset="1" stopColor="#1A0D07"/>
        </radialGradient>
        <filter id="sombra4" x="20" y="20" width="130" height="150" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feDropShadow dx="0" dy="6" stdDeviation="4" floodColor="#5A3318" floodOpacity=".22"/>
        </filter>
      </defs>
      <g filter="url(#sombra4)">
        <rect x="74" y="10" width="16" height="22" rx="5" fill="#6A4123"/>
        <rect x="72" y="28" width="20" height="10" rx="3" fill="#7A4A2A"/>
        <rect x="75" y="34" width="14" height="46" rx="5" fill="url(#mango4)"/>
        <path d="M82 72c-22 0-36 14-36 32 0 12 7 21 16 26-9 5-16 15-16 27 0 20 15 34 36 34s36-14 36-34c0-12-7-22-16-27 9-5 16-14 16-26 0-18-14-32-36-32Z" fill="url(#cuerpo4)" stroke="#9A5A2A" strokeWidth="2.4"/>
        <path d="M82 78c-16 0-26 10-26 24 0 8 4 14 10 18" stroke="#FBE3B8" strokeWidth="2.5" strokeLinecap="round" opacity=".8"/>
        <ellipse cx="70" cy="145" rx="10" ry="18" fill="#000" opacity=".06"/>
        <circle cx="82" cy="122" r="18" fill="#C9894A" stroke="#A86730" strokeWidth="2"/>
        <circle cx="82" cy="122" r="13" fill="url(#boca4)"/>
        <circle cx="82" cy="122" r="16" stroke="#F4D28A" strokeWidth="1.8" opacity=".9"/>
        <circle cx="82" cy="122" r="4" fill="#2A140C"/>
        <path d="M60 126l44 0M62 118l40 8M62 130l40-8" stroke="#2A140C" strokeWidth="1.2" opacity=".35"/>
        <g stroke="#FFF6DC" strokeWidth="1.1" opacity=".9">
          <line x1="76" y1="30" x2="72" y2="138"/><line x1="80" y1="30" x2="78" y2="140"/><line x1="84" y1="30" x2="86" y2="140"/><line x1="88" y1="30" x2="92" y2="138"/>
        </g>
        <rect x="74" y="52" width="16" height="3" rx="1.5" fill="#D8B07A"/>
        <rect x="74" y="60" width="16" height="3" rx="1.5" fill="#D8B07A"/>
        <rect x="74" y="68" width="16" height="3" rx="1.5" fill="#D8B07A"/>
      </g>
    </svg>
  );
  if (kind === "tambora") return (
    <svg {...common} aria-hidden="true">
      <defs>
        <linearGradient id="tamb1" x1="30" y1="30" x2="130" y2="130" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F0D6B5"/><stop offset="1" stopColor="#C98A58"/>
        </linearGradient>
        <linearGradient id="tamb2" x1="30" y1="55" x2="130" y2="130" gradientUnits="userSpaceOnUse">
          <stop stopColor="#D89A62"/><stop offset=".5" stopColor="#C27B45"/><stop offset="1" stopColor="#8E4E2E"/>
        </linearGradient>
        <linearGradient id="aro" x1="30" y1="30" x2="130" y2="50" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F7E7CF"/><stop offset="1" stopColor="#D8B98F"/>
        </linearGradient>
      </defs>
      <ellipse cx="80" cy="136" rx="44" ry="10" fill="#000" opacity=".08"/>
      <path d="M36 52v62c0 10 20 20 44 20s44-10 44-20V52" fill="url(#tamb2)" stroke="#7A452B" strokeWidth="2.5"/>
      <ellipse cx="80" cy="52" rx="44" ry="15" fill="url(#aro)" stroke="#8A5A3A" strokeWidth="2.5"/>
      <ellipse cx="80" cy="52" rx="36" ry="10" fill="#FBF1E2"/>
      <ellipse cx="80" cy="52" rx="30" ry="7" fill="#FFF9F1" stroke="#E8D5BC" strokeWidth="1"/>
      <path d="M40 64h80M40 82h80M40 100h80" stroke="#7A452B" strokeWidth="1.8" opacity=".35"/>
      <path d="M42 56c4 14 4 28 0 46M56 58c3 14 3 28 0 48M70 60c2 14 2 28 0 50M90 60c-2 14-2 28 0 50M104 58c-3 14-3 28 0 48M118 56c-4 14-4 28 0 46" stroke="#D8B089" strokeWidth="2" strokeLinecap="round"/>
      <path d="M36 52l8 10 10-12 10 12 10-12 10 12 10-12 10 12 10-12 8 10" stroke="#B07A55" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="44" cy="62" r="2.2" fill="#F2D8B0"/><circle cx="64" cy="64" r="2.2" fill="#F2D8B0"/><circle cx="84" cy="64" r="2.2" fill="#F2D8B0"/><circle cx="104" cy="64" r="2.2" fill="#F2D8B0"/><circle cx="124" cy="62" r="2.2" fill="#F2D8B0"/>
      <path d="M50 38c8-6 18-10 30-10s22 4 30 10" stroke="#EEDCC5" strokeWidth="2.5" strokeLinecap="round"/>
    </svg>
  );
  if (kind === "charrasca") return (
    <svg {...common} aria-hidden="true">
      <defs>
        <linearGradient id="metal" x1="45" y1="20" x2="85" y2="130" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F2F2F2"/><stop offset=".35" stopColor="#CFCFCF"/><stop offset=".7" stopColor="#A8A8A8"/><stop offset="1" stopColor="#D8D8D8"/>
        </linearGradient>
        <linearGradient id="madera" x1="95" y1="40" x2="125" y2="120" gradientUnits="userSpaceOnUse">
          <stop stopColor="#D39A67"/><stop offset="1" stopColor="#9A5A33"/>
        </linearGradient>
      </defs>
      <ellipse cx="80" cy="142" rx="38" ry="8" fill="#000" opacity=".07"/>
      <rect x="46" y="28" width="24" height="102" rx="10" fill="url(#metal)" stroke="#8A8A8A" strokeWidth="2.4"/>
      <rect x="50" y="34" width="6" height="90" rx="3" fill="#fff" opacity=".35"/>
      {Array.from({length:10}).map((_,i)=>{
        const y=38+i*9;
        return <g key={i}><path d={`M48 ${y}h20`} stroke="#7A7A7A" strokeWidth="1.8"/><path d={`M50 ${y+3}c4 3 8 3 16 0`} stroke="#9A9A9A" strokeWidth="1.2"/><circle cx="52" cy={y+1.5} r="1" fill="#8A8A8A"/><circle cx="64" cy={y+1.5} r="1" fill="#8A8A8A"/></g>;
      })}
      <path d="M58 24c0-4 3-7 7-7s7 3 7 7" fill="#BDBDBD" stroke="#8A8A8A" strokeWidth="2"/>
      <path d="M58 130c0 4 3 7 7 7s7-3 7-7" fill="#BDBDBD" stroke="#8A8A8A" strokeWidth="2"/>
      <g transform="translate(6 0)">
        <path d="M92 58l26 10-26 10 26 10-22 10" stroke="#A85E36" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M92 58l26 10-26 10 26 10-22 10" stroke="url(#madera)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>
        <rect x="84" y="52" width="14" height="56" rx="7" fill="url(#madera)" stroke="#8A4E2A" strokeWidth="2"/>
        <circle cx="91" cy="112" r="7" fill="#B06A3A" stroke="#8A4E2A" strokeWidth="2"/>
      </g>
      <path d="M74 70l10-4M74 86l10-4M74 102l10-4" stroke="#FFD27A" strokeWidth="1.8" strokeLinecap="round" opacity=".8"/>
    </svg>
  );
  return (
    <svg {...common} aria-hidden="true">
      <defs>
        <linearGradient id="fur1" x1="50" y1="20" x2="110" y2="140" gradientUnits="userSpaceOnUse">
          <stop stopColor="#EBC79A"/><stop offset="1" stopColor="#B87945"/>
        </linearGradient>
        <linearGradient id="fur2" x1="60" y1="20" x2="100" y2="90" gradientUnits="userSpaceOnUse">
          <stop stopColor="#D7A46A"/><stop offset="1" stopColor="#A86435"/>
        </linearGradient>
      </defs>
      <ellipse cx="80" cy="146" rx="40" ry="9" fill="#000" opacity=".08"/>
      <line x1="80" y1="14" x2="80" y2="126" stroke="#8A5A35" strokeWidth="6" strokeLinecap="round"/>
      <line x1="80" y1="14" x2="80" y2="126" stroke="#C89A6A" strokeWidth="2.5" strokeLinecap="round"/>
      <rect x="58" y="28" width="44" height="78" rx="8" fill="url(#fur2)" stroke="#7A4A2A" strokeWidth="2.5"/>
      <path d="M58 40h44M58 52h44M58 64h44M58 76h44M58 88h44" stroke="#7A4A2A" strokeWidth="1.5" opacity=".45"/>
      <path d="M64 28v78M72 28v78M80 28v78M88 28v78M96 28v78" stroke="#F0D8BC" strokeWidth="1" opacity=".35"/>
      <circle cx="80" cy="18" r="4" fill="#D8B07A" stroke="#8A5A35" strokeWidth="1.5"/>
      <path d="M48 122c0 16 14 26 32 26s32-10 32-26c0-12-10-20-32-20s-32 8-32 20Z" fill="url(#fur1)" stroke="#7A4A2A" strokeWidth="2.5"/>
      <path d="M58 122c0 8 9 14 22 14s22-6 22-14" fill="#F3DFC6" opacity=".75"/>
      <path d="M52 118h56" stroke="#8A5A35" strokeWidth="2.2"/>
      <path d="M80 126v12" stroke="#D8BFA3" strokeWidth="2" strokeLinecap="round"/>
      <ellipse cx="69" cy="136" rx="6" ry="3" fill="#000" opacity=".06"/>
    </svg>
  );
}

function FoodFigure({ kind }: { kind: "patacon" | "arepa" | "pabellon" | "mandoca" | "yoyo" | "cepillado" }) {
  const common = { width: 180, height: 130, viewBox: "0 0 180 130", fill: "none" as const, xmlns: "http://www.w3.org/2000/svg" };
  if (kind === "arepa") return (
    <svg {...common} aria-hidden="true">
      <defs>
        <linearGradient id="arepa1" x1="40" y1="35" x2="140" y2="105" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F9DFA8"/><stop offset=".5" stopColor="#F0C46A"/><stop offset="1" stopColor="#D79A3A"/>
        </linearGradient>
        <linearGradient id="arepa2" x1="40" y1="70" x2="140" y2="120" gradientUnits="userSpaceOnUse">
          <stop stopColor="#EFC06A"/><stop offset="1" stopColor="#C9852F"/>
        </linearGradient>
      </defs>
      <ellipse cx="90" cy="104" rx="62" ry="14" fill="#000" opacity=".08"/>
      <path d="M34 82c6 18 28 28 56 28s50-10 56-28" fill="url(#arepa2)" stroke="#C88732" strokeWidth="2.4"/>
      <path d="M34 82c0-20 24-38 56-38s56 18 56 38" fill="url(#arepa1)" stroke="#C88732" strokeWidth="2.4"/>
      <path d="M48 74c12-10 26-15 42-15s30 5 42 15" fill="#FBEBC2" opacity=".9"/>
      <path d="M46 78h88" stroke="#6FAF56" strokeWidth="10" strokeLinecap="round"/>
      <path d="M52 78h76" stroke="#8FC96F" strokeWidth="4" strokeLinecap="round" opacity=".9"/>
      <path d="M48 70h84" stroke="#C44A3A" strokeWidth="8" strokeLinecap="round"/>
      <path d="M54 70h70" stroke="#E06A5A" strokeWidth="3" strokeLinecap="round" opacity=".9"/>
      <path d="M50 86h80" stroke="#F4E8A8" strokeWidth="7" strokeLinecap="round"/>
      <path d="M58 86h62" stroke="#FFF7C9" strokeWidth="3" strokeLinecap="round"/>
      <path d="M66 54c6-4 14-6 24-6" stroke="#FFF3CC" strokeWidth="2.5" strokeLinecap="round"/>
    </svg>
  );
  if (kind === "pabellon") return (
    <svg {...common} aria-hidden="true">
      <defs>
        <linearGradient id="plato" x1="30" y1="30" x2="150" y2="120" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF"/><stop offset="1" stopColor="#EAE3D6"/>
        </linearGradient>
      </defs>
      <ellipse cx="90" cy="104" rx="68" ry="15" fill="#000" opacity=".08"/>
      <ellipse cx="90" cy="72" rx="66" ry="34" fill="url(#plato)" stroke="#D8D0C0" strokeWidth="2.5"/>
      <ellipse cx="90" cy="68" rx="56" ry="27" fill="#FFFCF7" stroke="#EFE8DA" strokeWidth="1.5"/>
      <path d="M52 66c10-10 28-14 40-8 10 2 18 10 18 18 0 10-12 18-28 18-16 0-34-10-30-28Z" fill="#F5F3EE"/>
      <path d="M58 70c8-8 22-10 34-4" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round"/>
      <path d="M88 78c10-8 24-10 34-4 8 4 10 12 4 18-8 8-24 10-36 4-6-4-8-12-2-18Z" fill="#7A3E2D"/>
      <path d="M94 76c10-6 20-6 28 0M92 84c10-4 22-2 30 4M98 90c8-2 16-2 22 2" stroke="#A65A45" strokeWidth="2" strokeLinecap="round"/>
      <path d="M48 82c6-8 18-10 28-6 8 4 10 12 4 18-6 6-20 8-30 2-6-4-6-10-2-14Z" fill="#3E2520"/>
      <g fill="#5A3730"><ellipse cx="56" cy="86" rx="3.5" ry="2.2"/><ellipse cx="64" cy="82" rx="3.5" ry="2.2"/><ellipse cx="72" cy="88" rx="3.5" ry="2.2"/><ellipse cx="62" cy="92" rx="3.5" ry="2.2"/></g>
      <path d="M108 52c10-6 22-6 28 2 4 6 0 12-8 14-10 2-22-2-26-10-2-4 0-4 6-6Z" fill="#F2B33D" stroke="#D9951F" strokeWidth="1.5"/>
      <path d="M112 68c10-6 22-6 28 2 4 6 0 12-8 14-10 2-22-2-26-10-2-4 0-4 6-6Z" fill="#F5C45A" stroke="#D9951F" strokeWidth="1.5"/>
      <path d="M114 56c6-3 12-3 16 0" stroke="#FBE08A" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  );
  if (kind === "patacon") return (
    <svg {...common} aria-hidden="true">
      <defs>
        <linearGradient id="pat1" x1="40" y1="45" x2="140" y2="100" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F4D07A"/><stop offset=".5" stopColor="#E3AE43"/><stop offset="1" stopColor="#C98A2A"/>
        </linearGradient>
        <linearGradient id="pat2" x1="40" y1="75" x2="140" y2="115" gradientUnits="userSpaceOnUse">
          <stop stopColor="#E0A43A"/><stop offset="1" stopColor="#B87420"/>
        </linearGradient>
      </defs>
      <ellipse cx="90" cy="104" rx="60" ry="14" fill="#000" opacity=".08"/>
      <ellipse cx="90" cy="78" rx="50" ry="18" fill="url(#pat2)" stroke="#B97A2A" strokeWidth="2.4"/>
      <ellipse cx="90" cy="60" rx="50" ry="18" fill="url(#pat1)" stroke="#B97A2A" strokeWidth="2.4"/>
      <path d="M52 60c10-6 24-9 38-9s28 3 38 9" fill="#FBE79D" opacity=".5"/>
      <path d="M50 64h80" stroke="#7FB069" strokeWidth="10" strokeLinecap="round"/>
      <path d="M52 56h76" stroke="#D65A4A" strokeWidth="7" strokeLinecap="round"/>
      <path d="M54 72h72" stroke="#FFF0A0" strokeWidth="6" strokeLinecap="round"/>
      <path d="M48 64c6-4 10-4 16 0s10 4 16 0 10-4 16 0 10 4 16 0 10-4 16 0" stroke="#6A9A55" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  );
  if (kind === "mandoca") return (
    <svg {...common} aria-hidden="true">
      <defs>
        <linearGradient id="man1" x1="40" y1="40" x2="140" y2="100" gradientUnits="userSpaceOnUse">
          <stop stopColor="#E2A05A"/><stop offset=".5" stopColor="#C9783A"/><stop offset="1" stopColor="#A85728"/>
        </linearGradient>
      </defs>
      <ellipse cx="90" cy="104" rx="58" ry="12" fill="#000" opacity=".08"/>
      <path d="M62 48c-12 0-22 10-22 22s10 22 22 22c7 0 13-3 18-8 5 5 11 8 18 8 12 0 22-10 22-22S110 48 98 48c-7 0-13 3-18 8-5-5-11-8-18-8Z" fill="url(#man1)" stroke="#9A5624" strokeWidth="2.4"/>
      <path d="M66 60c-5 0-10 5-10 10s5 10 10 10 10-5 10-10-5-10-10-10Zm36 0c-5 0-10 5-10 10s5 10 10 10 10-5 10-10-5-10-10-10Z" fill="#F6EBDD"/>
      <path d="M58 56c4-4 10-5 16-2M92 56c4-4 10-5 16-2" stroke="#F2C98A" strokeWidth="2" strokeLinecap="round"/>
      <g transform="translate(22 18) scale(.75)">
        <path d="M62 48c-12 0-22 10-22 22s10 22 22 22c7 0 13-3 18-8 5 5 11 8 18 8 12 0 22-10 22-22S110 48 98 48c-7 0-13 3-18 8-5-5-11-8-18-8Z" fill="#D88A4A" stroke="#9A5624" strokeWidth="2.4"/>
        <path d="M66 60c-5 0-10 5-10 10s5 10 10 10 10-5 10-10-5-10-10-10Zm36 0c-5 0-10 5-10 10s5 10 10 10 10-5 10-10-5-10-10-10Z" fill="#F6EBDD"/>
      </g>
    </svg>
  );
  if (kind === "yoyo") return (
    <svg {...common} aria-hidden="true">
      <defs>
        <linearGradient id="yoyo1" x1="30" y1="40" x2="120" y2="100" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F3C96A"/><stop offset="1" stopColor="#D9982E"/>
        </linearGradient>
      </defs>
      <ellipse cx="90" cy="104" rx="58" ry="12" fill="#000" opacity=".08"/>
      <ellipse cx="68" cy="70" rx="24" ry="20" fill="url(#yoyo1)" stroke="#C98928" strokeWidth="2.4"/>
      <ellipse cx="112" cy="70" rx="24" ry="20" fill="url(#yoyo1)" stroke="#C98928" strokeWidth="2.4"/>
      <ellipse cx="68" cy="70" rx="14" ry="12" fill="#FFF2C9" stroke="#E7CC74" strokeWidth="2"/>
      <ellipse cx="112" cy="70" rx="14" ry="12" fill="#FFF2C9" stroke="#E7CC74" strokeWidth="2"/>
      <path d="M58 64c4-4 10-5 16-2M102 64c4-4 10-5 16-2" stroke="#FFEAA0" strokeWidth="2.2" strokeLinecap="round"/>
      <path d="M86 66c2 4 2 8 0 12" stroke="#D89A30" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  );
  return (
    <svg {...common} aria-hidden="true">
      <defs>
        <linearGradient id="copo" x1="60" y1="70" x2="120" y2="120" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F4FBFF"/><stop offset="1" stopColor="#CFEAF6"/>
        </linearGradient>
        <linearGradient id="sirope1" x1="60" y1="20" x2="120" y2="90" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FF9CC0"/><stop offset="1" stopColor="#E85A8A"/>
        </linearGradient>
      </defs>
      <ellipse cx="90" cy="112" rx="44" ry="10" fill="#000" opacity=".08"/>
      <path d="M58 86h64l-10 24H68L58 86Z" fill="url(#copo)" stroke="#A9D0E2" strokeWidth="2.4"/>
      <path d="M60 48c0-12 13-22 30-22s30 10 30 22c0 8-4 14-10 18l-20 20-20-20c-6-4-10-10-10-18Z" fill="url(#sirope1)" stroke="#E06A93" strokeWidth="2.2"/>
      <path d="M72 56c6 10 18 16 30 14" fill="none" stroke="#FFE07A" strokeWidth="8" strokeLinecap="round"/>
      <path d="M66 66c10 10 28 12 44 6" fill="none" stroke="#8ED8FF" strokeWidth="7" strokeLinecap="round"/>
      <path d="M118 24l10 34" stroke="#D16B4C" strokeWidth="4" strokeLinecap="round"/>
      <path d="M128 20l8 5-10 4 2-9Z" fill="#E06A5A"/>
    </svg>
  );
}
export function EssencePage({ onOpenPlace }: Props) {
  const { lang } = useI18n();
  const [activeEvent, setActiveEvent] = useState(0);
  const [month, setMonth] = useState<number>(11); // noviembre por defecto (Feria/Bajada)
  const [showSections, setShowSections] = useState(false);
  const ev = EVENTS[activeEvent] ?? EVENTS[0]!;

  const monthEvents = useMemo(() => EVENTS.filter((e) => e.month === month).sort((a,b)=>a.day-b.day), [month]);
  const eventDays = useMemo(() => new Set(monthEvents.map((e) => e.day)), [monthEvents]);

  const daysInMonth = new Date(2026, month, 0).getDate();
  const firstDay = new Date(2026, month - 1, 1).getDay(); // 0 dom
  const cells = Array.from({ length: firstDay }, () => null as number | null).concat(
    Array.from({ length: daysInMonth }, (_, i) => i + 1)
  );

  const selectMonth = (m: number) => {
    setMonth(m);
    const idx = EVENTS.findIndex((e) => e.month === m);
    if (idx >= 0) setActiveEvent(idx);
  };

  const selectDay = (day: number) => {
    const idx = EVENTS.findIndex((e) => e.month === month && e.day === day);
    if (idx >= 0) setActiveEvent(idx);
  };

  const jumpTo = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  };

  return (
    <main className="mte2-page mt-page-enter">
      <section className="mte2-hero">
        <div className="mt-container mte2-hero__inner">
          <p className="mte2-kicker"><IconSparkles width={15} height={15} /> {lang === "es" ? "Esencia marabina" : "Maracaibo essence"}</p>
          <h1 className="mte2-title">{lang === "es" ? <>Lo que hace a Maracaibo <span>única</span></> : <>What makes Maracaibo <span>unique</span></>}</h1>
          <p className="mte2-lead">{lang === "es" ? "Música, fe, sabores y tradiciones que se sienten en cada calle. Descubre el alma zuliana." : "Music, faith, flavors and traditions felt in every street. Discover the Zulia soul."}</p>
          <div className="mte2-quicknav-wrap">
            <button type="button" className="mte2-quicknav-toggle" aria-expanded={showSections} aria-controls="mte2-quicknav" onClick={() => setShowSections((v) => !v)}>
              <IconSparkles width={15} height={15} />
              <span>{lang === "es" ? "Secciones" : "Sections"}</span>
              <span className={`mte2-quicknav-caret${showSections ? " is-open" : ""}`} aria-hidden="true">▾</span>
            </button>
            {showSections && (
              <nav id="mte2-quicknav" className="mte2-quicknav" aria-label={lang === "es" ? "Secciones de cultura" : "Culture sections"}>
                <button type="button" onClick={() => { jumpTo("cultura-calendario"); setShowSections(false); }}><IconCalendar width={15} height={15} /> {lang === "es" ? "Calendario" : "Calendar"}</button>
                <button type="button" onClick={() => { jumpTo("cultura-instrumentos"); setShowSections(false); }}><CategoryIcon name="music" width={15} height={15} /> {lang === "es" ? "Instrumentos" : "Instruments"}</button>
                <button type="button" onClick={() => { jumpTo("cultura-musica"); setShowSections(false); }}><IconSun width={15} height={15} /> {lang === "es" ? "Música" : "Music"}</button>
                <button type="button" onClick={() => { jumpTo("cultura-sabores"); setShowSections(false); }}><CategoryIcon name="utensils" width={15} height={15} /> {lang === "es" ? "Sabores" : "Flavors"}</button>
                <button type="button" onClick={() => { jumpTo("cultura-tradiciones"); setShowSections(false); }}><IconSparkles width={15} height={15} /> {lang === "es" ? "Tradiciones" : "Traditions"}</button>
              </nav>
            )}
          </div>
        </div>
      </section>

      {/* Calendario */}
      <section id="cultura-calendario" className="mt-container mte2-section">
        <div className="mte2-section__head mte2-section__head--center">
          <p className="mte2-kicker"><IconCalendar width={15} height={15} /> {lang === "es" ? "Calendario zuliano" : "Zulian calendar"}</p>
          <h2 className="mte2-h2">{lang === "es" ? "Fechas que Maracaibo celebra" : "Dates Maracaibo celebrates"}</h2>
        </div>
        <div className="mte2-cal">
          <div className="mte2-calendar">
            <div className="mte2-months">
              {MONTHS.map((m) => {
                const has = EVENTS.some((e) => e.month === m.n);
                return (
                  <button key={m.n} type="button" className={`mte2-month${month===m.n?" is-active":""}${has?" has-event":""}`} onClick={() => selectMonth(m.n)}>
                    {m.name.slice(0,3)}
                  </button>
                );
              })}
            </div>
            <div className="mte2-calgrid" aria-label="Calendario">
              {["D","L","M","M","J","V","S"].map((d,i)=>(<span key={i} className="mte2-calgrid__dow">{d}</span>))}
              {cells.map((day, i) => {
                if (day === null) return <span key={`e-${i}`} className="mte2-calgrid__cell is-empty" />;
                const hasEvent = eventDays.has(day);
                const selected = ev.month === month && ev.day === day;
                return (
                  <button
                    key={day}
                    type="button"
                    className={`mte2-calgrid__cell${hasEvent ? " has-event" : ""}${selected ? " is-selected" : ""}`}
                    onClick={() => (hasEvent ? selectDay(day) : undefined)}
                    aria-pressed={selected}
                    aria-label={hasEvent ? `${day} ${MONTHS[month-1]?.name}` : undefined}
                    disabled={!hasEvent}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
            <div className="mte2-event-pills">
              {monthEvents.length === 0 ? (
                <p className="mte2-noevents">{lang === "es" ? "Elige un mes con punto para ver su celebración." : "Pick a dotted month to see its celebration."}</p>
              ) : monthEvents.map((item) => {
                const idx = EVENTS.findIndex((e)=>e.id===item.id);
                return (
                  <button key={item.id} type="button" className={`mte2-pill${activeEvent===idx?" is-active":""}`} style={{ ["--accent" as string]: item.accent }} onClick={() => setActiveEvent(idx)}>
                    <b>{item.day}</b> {item.title}
                  </button>
                );
              })}
            </div>
          </div>

          <article className="mte2-cal__detail" style={{ ["--accent" as string]: ev.accent }}>
            <p className="mte2-cal__bigdate"><span>{ev.day}</span> {ev.monthShort}</p>
            <h3 className="mte2-cal__title">{ev.title}</h3>
            <p className="mte2-cal__text">{ev.text}</p>
            {ev.placeSlug ? (
              <button type="button" className="mte2-place-link" onClick={() => onOpenPlace(ev.placeSlug!)}>
                <IconMapPin width={16} height={16} />
                <span>{lang === "es" ? "Dónde se vive: " : "Where it happens: "}<strong>{ev.placeLabel}</strong></span>
                <IconArrowRight width={16} height={16} />
              </button>
            ) : ev.placeLabel ? (
              <p className="mte2-place-link is-static">
                <IconMapPin width={16} height={16} />
                <span>{lang === "es" ? "Dónde se vive: " : "Where it happens: "}<strong>{ev.placeLabel}</strong></span>
              </p>
            ) : null}
          </article>
        </div>
      </section>

      {/* Instrumentos */}
      <section id="cultura-instrumentos" className="mt-container mte2-section">
        <div className="mte2-section__head">
          <p className="mte2-kicker"><IconSun width={15} height={15} /> {lang === "es" ? "Sonido zuliano" : "Zulian sound"}</p>
          <h2 className="mte2-h2">{lang === "es" ? "Instrumentos que suenan a Maracaibo" : "Instruments that sound like Maracaibo"}</h2>
        </div>
        <div className="mte2-instruments">
          {([
            { kind: "cuatro", name: "Cuatro", desc: "El alma alegre de la gaita." },
            { kind: "tambora", name: "Tambora", desc: "El golpe que marca la fiesta." },
            { kind: "charrasca", name: "Charrasca", desc: "El ritmo que raspa y enciende." },
            { kind: "furruco", name: "Furruco", desc: "El sonido grave que late en la gaita." },
          ] as const).map((it) => (
            <article key={it.kind} className="mte2-instrument">
              <div className="mte2-instrument__fig"><InstrumentFigure kind={it.kind} /></div>
              <h3>{it.name}</h3>
              <p>{it.desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Música */}
      <section id="cultura-musica" className="mt-container mte2-section">
        <div className="mte2-section__head">
          <p className="mte2-kicker"><CategoryIcon name="music" width={15} height={15} /> {lang === "es" ? "Ritmos que se sienten" : "Rhythms you feel"}</p>
          <h2 className="mte2-h2">{lang === "es" ? "Música que mueve a Maracaibo" : "Music that moves Maracaibo"}</h2>
          <p className="mte2-sub">{lang === "es" ? "De la gaita a la pista de baile: lo mejor de lo mejor para sentir el Zulia." : "From gaita to the dance floor: the very best to feel Zulia."}</p>
        </div>
        <div className="mte2-music">
          {MUSIC.map((m) => (
            <article key={m.name} className="mte2-music__card" style={{ ["--tint" as string]: m.tone }}>
              <span className="mte2-music__icon" aria-hidden="true">
                {m.kind === "music" ? <CategoryIcon name="music" width={24} height={24} /> : m.kind === "flame" ? <IconFlame width={24} height={24} /> : m.kind === "sparkles" ? <IconSparkles width={24} height={24} /> : <IconSun width={24} height={24} />}
              </span>
              <h3>{m.name}</h3>
              <p>{m.desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Sabores */}
      <section id="cultura-sabores" className="mt-container mte2-section">
        <div className="mte2-section__head">
          <p className="mte2-kicker"><CategoryIcon name="utensils" width={15} height={15} /> {lang === "es" ? "Sabores de la tierra" : "Flavors of the land"}</p>
          <h2 className="mte2-h2">{lang === "es" ? "Platos típicos que hay que probar" : "Typical dishes you must try"}</h2>
        </div>
        <div className="mte2-foods">
          {FOOD_FIGURES.map((food) => (
            <article key={food.name} className="mte2-food">
              <div className="mte2-food__fig"><FoodFigure kind={food.kind} /></div>
              <h3>{food.name}</h3>
              <p>{food.desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Tradiciones */}
      <section id="cultura-tradiciones" className="mt-container mte2-section mte2-section--last">
        <div className="mte2-section__head">
          <p className="mte2-kicker"><IconSparkles width={15} height={15} /> {lang === "es" ? "Tradición viva" : "Living tradition"}</p>
          <h2 className="mte2-h2">{lang === "es" ? "Costumbres que nos definen" : "Traditions that define us"}</h2>
        </div>
        <div className="mte2-traditions">
          {TRADITIONS.map((tr) => (
            <article key={tr.title} className="mte2-tradition" style={{ ["--tint" as string]: tr.color }}>
              <h3>{tr.title}</h3>
              <p>{tr.text}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
