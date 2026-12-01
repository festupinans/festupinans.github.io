// Configuración del diseño bento de Proyectos (orden, tamaño, dirección y portada).
// Se edita con el panel que aparece solo en `npm run dev` y se guarda en bento-config.json.
import config from "./bento-config.json";
import type { Proyecto } from "./proyectos";

export type Tamano = "sm" | "md" | "lg";
export type Direccion = "h" | "v";
export interface TileConfig {
  tamano: Tamano;
  direccion: Direccion;
  portada?: string;
}
export interface BentoConfig {
  orden: string[];
  proyectos: Record<string, TileConfig>;
}

export const bentoConfig = config as BentoConfig;

export const slugProyecto = (p: Proyecto) =>
  p.titulo
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** sm = 1×1, md = 2×1 (h) o 1×2 (v), lg = 2×2 */
export const claseTile = (c?: TileConfig) => {
  if (!c || c.tamano === "sm") return "tile-sq";
  if (c.tamano === "lg") return "tile-xl";
  return c.direccion === "v" ? "tile-tall" : "tile-wide";
};

/** Las animaciones de la galería se guardan como .mp4 (con .webm y un póster .webp al lado). */
export const esVideo = (src: string) => src.endsWith(".mp4");
export const posterDe = (src: string) => src.replace(/\.mp4$/, ".webp");

/** Fotos del proyecto que sirven como portada (sin videos). */
export const galeria = (p: Proyecto) =>
  [...new Set([p.imagen, ...(p.imagenes ?? [])])].filter((src) => !esVideo(src));

/** Proyectos en el orden configurado; los que no estén en la lista van al final. */
export const ordenarProyectos = (lista: Proyecto[]) => {
  const pos = new Map(bentoConfig.orden.map((s, i) => [s, i]));
  return [...lista].sort(
    (a, b) => (pos.get(slugProyecto(a)) ?? 999) - (pos.get(slugProyecto(b)) ?? 999),
  );
};

export const portadaDe = (p: Proyecto) => {
  const c = bentoConfig.proyectos[slugProyecto(p)];
  return c?.portada && galeria(p).includes(c.portada) ? c.portada : p.imagen;
};
