// Panel de configuración del bento de Proyectos. SOLO DESARROLLO:
// Proyectos.astro lo importa dinámicamente dentro de `if (import.meta.env.DEV)`,
// así que no llega al build de producción.
//
// Permite cambiar en vivo el orden, el tamaño, la dirección y la foto de portada
// de cada proyecto, y guardar el resultado en src/data/bento-config.json.

type Tamano = "sm" | "md" | "lg";
type Direccion = "h" | "v";
interface TileConfig { tamano: Tamano; direccion: Direccion; portada?: string }
interface ProyectoPanel { slug: string; titulo: string; imagenes: string[]; config: TileConfig }

const ABIERTO_KEY = "bento-panel-abierto";

const claseTile = (c: TileConfig) =>
  c.tamano === "sm" ? "tile-sq" : c.tamano === "lg" ? "tile-xl" : c.direccion === "v" ? "tile-tall" : "tile-wide";

const CSS = `
#bento-panel-toggle {
  position: fixed; right: 0; top: 50%; z-index: 10001;
  transform: translateY(-50%);
  writing-mode: vertical-rl; rotate: 180deg;
  padding: 14px 8px; border: 1px solid #ff3914; border-right: none;
  border-radius: 0 10px 10px 0; background: #111; color: #ff3914;
  font: 600 12px/1 Inter, system-ui, sans-serif; letter-spacing: .12em; text-transform: uppercase;
  cursor: pointer; box-shadow: 0 8px 24px rgba(0,0,0,.5);
  transition: right .3s cubic-bezier(.2,.7,.2,1), background .2s;
}
#bento-panel-toggle:hover { background: #ff3914; color: #fff; }
#bento-panel-toggle.abierto { right: 360px; }

#bento-panel {
  position: fixed; top: 76px; right: 0; bottom: 12px; z-index: 10000;
  width: 360px; display: flex; flex-direction: column;
  background: rgba(14, 14, 16, .96); backdrop-filter: blur(14px);
  border: 1px solid rgba(255,255,255,.12); border-right: none; border-radius: 14px 0 0 14px;
  box-shadow: -20px 0 60px rgba(0,0,0,.55);
  color: #eee; font: 13px/1.4 Inter, system-ui, sans-serif;
  transform: translateX(105%); transition: transform .3s cubic-bezier(.2,.7,.2,1);
}
#bento-panel.abierto { transform: none; }
#bento-panel * { box-sizing: border-box; }
.bp-head { padding: 14px 16px 12px; border-bottom: 1px solid rgba(255,255,255,.08); }
.bp-titulo { display: flex; align-items: center; justify-content: space-between; margin: 0 0 4px; font-size: 14px; font-weight: 700; color: #fff; }
.bp-dev { font-size: 10px; font-weight: 700; color: #ff3914; border: 1px solid #ff3914; border-radius: 999px; padding: 1px 7px; letter-spacing: .08em; }
.bp-ayuda { margin: 0; font-size: 11.5px; color: #9a9792; }
.bp-acciones { display: flex; gap: 8px; margin-top: 10px; align-items: center; }
.bp-btn { border: 1px solid rgba(255,255,255,.18); background: rgba(255,255,255,.05); color: #eee; border-radius: 8px; padding: 6px 12px; font: inherit; font-weight: 600; cursor: pointer; }
.bp-btn:hover:not(:disabled) { border-color: #ff3914; }
.bp-btn:disabled { opacity: .35; cursor: default; }
.bp-btn.primario { background: #ff3914; border-color: #ff3914; color: #fff; }
.bp-estado { margin-left: auto; font-size: 11.5px; color: #9a9792; }
.bp-estado.ok { color: #5fd38a; } .bp-estado.error { color: #ff6b6b; }
.bp-lista { list-style: none; margin: 0; padding: 8px 10px 16px; overflow-y: auto; flex: 1; }
.bp-item { border: 1px solid rgba(255,255,255,.08); border-radius: 10px; padding: 9px; margin-bottom: 8px; background: rgba(255,255,255,.03); }
.bp-item:hover { border-color: rgba(255,57,20,.5); }
.bp-item.arrastrando { opacity: .4; }
.bp-item.sobre-arriba { box-shadow: 0 -3px 0 #ff3914; }
.bp-item.sobre-abajo { box-shadow: 0 3px 0 #ff3914; }
.bp-fila { display: flex; align-items: center; gap: 8px; }
.bp-asa { cursor: grab; color: #77736e; font-size: 16px; line-height: 1; user-select: none; padding: 2px; }
.bp-num { width: 18px; text-align: center; font-weight: 700; color: #ff3914; }
.bp-mini { width: 46px; height: 30px; object-fit: cover; border-radius: 5px; flex: none; }
.bp-nombre { flex: 1; font-weight: 600; color: #fff; font-size: 12px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.bp-flechas { display: flex; flex-direction: column; gap: 2px; }
.bp-flecha { border: none; background: rgba(255,255,255,.06); color: #ddd; width: 22px; height: 16px; border-radius: 4px; cursor: pointer; font-size: 9px; line-height: 1; }
.bp-flecha:hover:not(:disabled) { background: #ff3914; color: #fff; }
.bp-flecha:disabled { opacity: .25; cursor: default; }
.bp-controles { display: flex; gap: 12px; margin: 9px 0 0 28px; }
.bp-grupo { display: flex; flex-direction: column; gap: 4px; }
.bp-etq { font-size: 10px; text-transform: uppercase; letter-spacing: .1em; color: #8a8782; }
.bp-seg { display: inline-flex; border: 1px solid rgba(255,255,255,.14); border-radius: 7px; overflow: hidden; }
.bp-seg button { border: none; background: transparent; color: #ccc; font: inherit; font-size: 11.5px; font-weight: 600; padding: 4px 9px; cursor: pointer; }
.bp-seg button + button { border-left: 1px solid rgba(255,255,255,.14); }
.bp-seg button.on { background: #ff3914; color: #fff; }
.bp-seg button:disabled { opacity: .3; cursor: default; }
.bp-portadas { display: flex; gap: 5px; margin: 9px 0 0 28px; overflow-x: auto; padding-bottom: 4px; }
.bp-portadas { scrollbar-width: thin; scrollbar-color: rgba(255,255,255,.25) transparent; }
.bp-portadas::-webkit-scrollbar, .bp-lista::-webkit-scrollbar { width: 6px; height: 4px; }
.bp-portadas::-webkit-scrollbar-thumb, .bp-lista::-webkit-scrollbar-thumb { background: rgba(255,255,255,.25); border-radius: 4px; }
.bp-portadas::-webkit-scrollbar-track, .bp-lista::-webkit-scrollbar-track { background: transparent; }
.bp-seg button.on:disabled { background: rgba(255,57,20,.25); }
.bp-portadas button { flex: none; padding: 0; border: 2px solid transparent; border-radius: 6px; background: none; cursor: pointer; opacity: .55; }
.bp-portadas button:hover { opacity: 1; }
.bp-portadas button.on { border-color: #ff3914; opacity: 1; }
.bp-portadas img { display: block; width: 44px; height: 30px; object-fit: cover; border-radius: 4px; }
.project-card.bp-resaltado { outline: 3px solid #ff3914; outline-offset: 3px; }
`;

export function iniciarPanelBento() {
  const dataEl = document.getElementById("bento-panel-data");
  const grid = document.querySelector<HTMLElement>(".projects-grid.bento");
  if (!dataEl || !grid || document.getElementById("bento-panel")) return;

  const datos = JSON.parse(dataEl.textContent || "{}") as { orden: string[]; proyectos: ProyectoPanel[] };
  const porSlug = new Map(datos.proyectos.map((p) => [p.slug, p]));
  const copiar = () => ({
    orden: datos.proyectos.map((p) => p.slug),
    config: Object.fromEntries(datos.proyectos.map((p) => [p.slug, { ...p.config }])) as Record<string, TileConfig>,
  });
  const guardado = copiar(); // estado en disco
  let estado = copiar(); // estado en edición

  const card = (slug: string) => grid.querySelector<HTMLElement>(`.project-card[data-slug="${slug}"]`);

  // ── Aplicar al DOM en vivo ──────────────────────────────────────────────
  const aplicar = () => {
    estado.orden.forEach((slug) => {
      const el = card(slug);
      if (!el) return;
      grid.appendChild(el); // reordena
      el.dataset.tile = claseTile(estado.config[slug]);
      el.classList.remove("tile-sq", "tile-wide", "tile-tall", "tile-xl");
      el.classList.add(el.dataset.tile);
      const img = el.querySelector<HTMLImageElement>(".project-image-img");
      const portada = estado.config[slug].portada ?? porSlug.get(slug)?.imagenes[0];
      if (img && portada && img.getAttribute("src") !== portada) img.src = portada;
    });
    // Proyectos.astro recalcula la distribución si hay un filtro activo
    grid.dispatchEvent(new CustomEvent("bento:cambio"));
  };

  // ── Estructura ──────────────────────────────────────────────────────────
  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.appendChild(style);

  const toggle = document.createElement("button");
  toggle.id = "bento-panel-toggle";
  toggle.type = "button";
  toggle.textContent = "Bento ⚙";
  toggle.title = "Mostrar u ocultar el panel (Alt+B)";

  const panel = document.createElement("aside");
  panel.id = "bento-panel";
  panel.setAttribute("aria-label", "Configuración del bento de proyectos");
  panel.innerHTML = `
    <div class="bp-head">
      <p class="bp-titulo">Bento de proyectos <span class="bp-dev">SOLO DEV</span></p>
      <p class="bp-ayuda">Arrastra o usa las flechas para ordenar. S = 1×1, M = 2×1 o 1×2 según la dirección, L = 2×2.</p>
      <div class="bp-acciones">
        <button type="button" class="bp-btn primario" data-accion="guardar" disabled>Guardar</button>
        <button type="button" class="bp-btn" data-accion="deshacer" disabled>Deshacer</button>
        <span class="bp-estado" aria-live="polite">Sin cambios</span>
      </div>
    </div>
    <ul class="bp-lista"></ul>`;
  document.body.append(panel, toggle);

  const lista = panel.querySelector<HTMLUListElement>(".bp-lista")!;
  const btnGuardar = panel.querySelector<HTMLButtonElement>('[data-accion="guardar"]')!;
  const btnDeshacer = panel.querySelector<HTMLButtonElement>('[data-accion="deshacer"]')!;
  const estadoEl = panel.querySelector<HTMLElement>(".bp-estado")!;

  const setAbierto = (v: boolean) => {
    panel.classList.toggle("abierto", v);
    toggle.classList.toggle("abierto", v);
    localStorage.setItem(ABIERTO_KEY, v ? "1" : "0");
  };
  setAbierto(localStorage.getItem(ABIERTO_KEY) === "1");
  toggle.addEventListener("click", () => setAbierto(!panel.classList.contains("abierto")));
  addEventListener("keydown", (e) => {
    if (e.altKey && e.key.toLowerCase() === "b") setAbierto(!panel.classList.contains("abierto"));
  });

  const sucio = () => JSON.stringify(estado) !== JSON.stringify(guardado);
  const marcar = (texto?: string, tipo = "") => {
    const d = sucio();
    btnGuardar.disabled = !d;
    btnDeshacer.disabled = !d;
    estadoEl.className = `bp-estado ${tipo}`;
    estadoEl.textContent = texto ?? (d ? "Cambios sin guardar" : "Sin cambios");
  };

  const cambiar = () => { aplicar(); render(); marcar(); };
  const mover = (desde: number, hasta: number) => {
    if (hasta < 0 || hasta >= estado.orden.length || desde === hasta) return;
    const [s] = estado.orden.splice(desde, 1);
    estado.orden.splice(hasta, 0, s);
    cambiar();
  };

  // ── Lista ───────────────────────────────────────────────────────────────
  let arrastrado = -1;
  const render = () => {
    lista.innerHTML = "";
    estado.orden.forEach((slug, i) => {
      const p = porSlug.get(slug);
      if (!p) return;
      const c = estado.config[slug];
      const portada = c.portada ?? p.imagenes[0];
      const li = document.createElement("li");
      li.className = "bp-item";
      li.draggable = true;
      li.dataset.i = String(i);
      li.innerHTML = `
        <div class="bp-fila">
          <span class="bp-asa" title="Arrastrar">⋮⋮</span>
          <span class="bp-num">${i + 1}</span>
          <img class="bp-mini" src="${portada}" alt="" />
          <span class="bp-nombre"></span>
          <span class="bp-flechas">
            <button type="button" class="bp-flecha" data-mover="-1" title="Subir" ${i === 0 ? "disabled" : ""}>▲</button>
            <button type="button" class="bp-flecha" data-mover="1" title="Bajar" ${i === estado.orden.length - 1 ? "disabled" : ""}>▼</button>
          </span>
        </div>
        <div class="bp-controles">
          <div class="bp-grupo"><span class="bp-etq">Tamaño</span>
            <span class="bp-seg">${(["sm", "md", "lg"] as Tamano[]).map((t) =>
              `<button type="button" data-tamano="${t}" class="${c.tamano === t ? "on" : ""}">${{ sm: "S", md: "M", lg: "L" }[t]}</button>`).join("")}</span>
          </div>
          <div class="bp-grupo"><span class="bp-etq">Dirección</span>
            <span class="bp-seg">${(["h", "v"] as Direccion[]).map((d) =>
              `<button type="button" data-direccion="${d}" class="${c.direccion === d ? "on" : ""}" ${c.tamano !== "md" ? "disabled" : ""} title="${d === "h" ? "Horizontal (2×1)" : "Vertical (1×2)"}">${d === "h" ? "↔ Horiz." : "↕ Vert."}</button>`).join("")}</span>
          </div>
        </div>
        <div class="bp-portadas" title="Foto de portada">${p.imagenes.map((src) =>
          `<button type="button" data-portada="${src}" class="${src === portada ? "on" : ""}"><img src="${src}" alt="" loading="lazy" /></button>`).join("")}</div>`;
      li.querySelector(".bp-nombre")!.textContent = p.titulo;

      li.addEventListener("click", (e) => {
        const b = (e.target as HTMLElement).closest("button");
        if (!b) return;
        if (b.dataset.mover) mover(i, i + Number(b.dataset.mover));
        else if (b.dataset.tamano) { c.tamano = b.dataset.tamano as Tamano; cambiar(); }
        else if (b.dataset.direccion) { c.direccion = b.dataset.direccion as Direccion; cambiar(); }
        else if (b.dataset.portada) {
          // La primera foto de la galería es la portada por defecto: no hace falta guardarla
          if (b.dataset.portada === p.imagenes[0]) delete c.portada;
          else c.portada = b.dataset.portada;
          cambiar();
        }
      });

      // Resaltar el tile correspondiente en la página
      li.addEventListener("mouseenter", () => card(slug)?.classList.add("bp-resaltado"));
      li.addEventListener("mouseleave", () => card(slug)?.classList.remove("bp-resaltado"));

      // Arrastrar para reordenar
      li.addEventListener("dragstart", (e) => {
        arrastrado = i;
        li.classList.add("arrastrando");
        e.dataTransfer?.setData("text/plain", String(i));
      });
      li.addEventListener("dragend", () => {
        arrastrado = -1;
        lista.querySelectorAll(".bp-item").forEach((x) => x.classList.remove("arrastrando", "sobre-arriba", "sobre-abajo"));
      });
      li.addEventListener("dragover", (e) => {
        if (arrastrado < 0) return;
        e.preventDefault();
        const r = li.getBoundingClientRect();
        const arriba = e.clientY < r.top + r.height / 2;
        li.classList.toggle("sobre-arriba", arriba);
        li.classList.toggle("sobre-abajo", !arriba);
      });
      li.addEventListener("dragleave", () => li.classList.remove("sobre-arriba", "sobre-abajo"));
      li.addEventListener("drop", (e) => {
        e.preventDefault();
        if (arrastrado < 0) return;
        const r = li.getBoundingClientRect();
        const arriba = e.clientY < r.top + r.height / 2;
        let destino = arriba ? i : i + 1;
        if (arrastrado < destino) destino -= 1;
        card(slug)?.classList.remove("bp-resaltado");
        mover(arrastrado, destino);
      });

      lista.appendChild(li);
    });
  };

  // ── Guardar / deshacer ──────────────────────────────────────────────────
  btnDeshacer.addEventListener("click", () => {
    estado = JSON.parse(JSON.stringify(guardado));
    cambiar();
  });

  btnGuardar.addEventListener("click", async () => {
    btnGuardar.disabled = true;
    marcar("Guardando…");
    try {
      const res = await fetch("/api/bento-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orden: estado.orden, proyectos: estado.config }),
      });
      if (!res.ok) throw new Error(await res.text());
      Object.assign(guardado, JSON.parse(JSON.stringify(estado)));
      marcar("Guardado en bento-config.json ✓", "ok");
    } catch (err) {
      marcar(`No se pudo guardar: ${(err as Error).message}`, "error");
      btnGuardar.disabled = false;
    }
  });

  render();
  marcar();
}
