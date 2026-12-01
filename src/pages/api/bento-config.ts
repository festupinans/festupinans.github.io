// Guarda la configuración del bento de Proyectos. Solo funciona en `npm run dev`;
// en producción responde 404 y no escribe nada.
import type { APIRoute } from "astro";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";

export const prerender = false;

const TAMANOS = ["sm", "md", "lg"];
const DIRECCIONES = ["h", "v"];

export const POST: APIRoute = async ({ request }) => {
  if (!import.meta.env.DEV) return new Response(null, { status: 404 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new Response("JSON inválido", { status: 400 });
  }

  // Validación básica para no dejar el archivo en un estado roto
  const b = body as { orden?: unknown; proyectos?: Record<string, any> };
  const ok =
    Array.isArray(b.orden) &&
    b.orden.every((s) => typeof s === "string") &&
    b.proyectos &&
    typeof b.proyectos === "object" &&
    Object.values(b.proyectos).every(
      (c) =>
        c &&
        TAMANOS.includes(c.tamano) &&
        DIRECCIONES.includes(c.direccion) &&
        (c.portada === undefined || (typeof c.portada === "string" && c.portada.startsWith("/"))),
    );
  if (!ok) return new Response("Configuración inválida", { status: 400 });

  const destino = join(process.cwd(), "src/data/bento-config.json");
  await writeFile(destino, JSON.stringify({ orden: b.orden, proyectos: b.proyectos }, null, 2) + "\n");
  return new Response(JSON.stringify({ ok: true }), { headers: { "Content-Type": "application/json" } });
};
