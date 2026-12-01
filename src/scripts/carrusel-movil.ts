// Carrusel horizontal para celular usado por Experiencia, Educación y Honores.
// Avance automático con barra de progreso en el punto activo, puntos de navegación
// y "Leer más" animado (una tarjeta abierta a la vez; se cierra al salir de pantalla
// o al hacer clic fuera de la sección).
//
// Marcado esperado dentro de la sección:
//   - el contenedor que se desliza (o.track) con sus elementos (o.item)
//   - .timeline-dots > .timeline-dot (uno por elemento)
//   - opcional por tarjeta (o.card): la descripción (o.descripcion) y un botón .leer-mas

export interface OpcionesCarruselMovil {
    track: string;
    item: string;
    card: string;
    descripcion?: string;
}

export function iniciarCarruselMovil(section: HTMLElement, o: OpcionesCarruselMovil) {
    const track = section.querySelector<HTMLElement>(o.track);
    const dotsBox = section.querySelector<HTMLElement>(".timeline-dots");
    if (!track || !dotsBox) return;
    const items = [...section.querySelectorAll<HTMLElement>(o.item)];
    const dots = [...section.querySelectorAll<HTMLButtonElement>(".timeline-dot")];
    const cards = [...section.querySelectorAll<HTMLElement>(o.card)];
    if (!items.length) return;
    const mobile = matchMedia("(max-width: 768px)");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const N = items.length;

    // ── Índice activo y navegación ──
    const offset = (i: number) => items[i].offsetLeft - items[0].offsetLeft;
    let idx = 0;
    const actualizarActivo = () => {
        const ref = track.scrollLeft + track.clientWidth * 0.35;
        let i = 0;
        items.forEach((_, k) => { if (offset(k) <= ref) i = k; });
        if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 4) i = N - 1;
        if (i !== idx) { idx = i; elapsed = 0; progreso(0); }
        dots.forEach((d, k) => d.classList.toggle("active", k === i));
    };
    const irA = (i: number) => track.scrollTo({ left: offset(i), behavior: reduce.matches ? "auto" : "smooth" });

    // ── Avance automático (como Servicios) ──
    const INTERVAL = 7000;
    let elapsed = 0;
    let hover = false;
    let tocando = false;
    let visible = false;
    const progreso = (v: number) => dotsBox.style.setProperty("--progress", String(v));
    const pausado = () =>
        !mobile.matches || reduce.matches || hover || tocando || document.hidden || !visible ||
        !!section.querySelector(".timeline-content.expandida") ||
        !!track.querySelector(":focus-visible") || track.matches(":focus-visible");
    const interaccion = () => { elapsed = 0; progreso(0); };
    let last = performance.now();
    setInterval(() => {
        const now = performance.now();
        const dt = Math.min(now - last, 500);
        last = now;
        if (pausado()) return;
        elapsed += dt;
        if (elapsed >= INTERVAL) { elapsed = 0; irA((idx + 1) % N); }
        progreso(Math.min(1, elapsed / INTERVAL));
    }, 100);
    new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.4 }).observe(track);
    section.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") hover = true; });
    section.addEventListener("pointerleave", () => (hover = false));
    track.addEventListener("touchstart", () => { tocando = true; interaccion(); }, { passive: true });
    track.addEventListener("touchend", () => (tocando = false), { passive: true });
    track.addEventListener("touchcancel", () => (tocando = false), { passive: true });
    track.addEventListener("wheel", interaccion, { passive: true });
    track.addEventListener("scroll", () => requestAnimationFrame(actualizarActivo), { passive: true });
    dots.forEach((d, k) => d.addEventListener("click", () => { interaccion(); irA(k); }));
    track.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); interaccion(); irA(Math.min(idx + 1, N - 1)); }
        if (e.key === "ArrowLeft") { e.preventDefault(); interaccion(); irA(Math.max(idx - 1, 0)); }
    });

    // ── "Leer más" / "Leer menos" ──
    const DURACION = 380;
    const EASING = "cubic-bezier(0.22, 1, 0.36, 1)";
    const desc = (c: HTMLElement) => c.querySelector<HTMLElement>(o.descripcion ?? ".descripcion");
    const boton = (c: HTMLElement) => c.querySelector<HTMLButtonElement>(".leer-mas");

    const conLeerMas = cards.filter((c) => desc(c) && boton(c));
    const marcar = (c: HTMLElement, abierta: boolean) => {
        c.classList.toggle("expandida", abierta);
        const b = boton(c)!;
        b.textContent = abierta ? "Leer menos" : "Leer más";
        b.setAttribute("aria-expanded", String(abierta));
    };

    // Alto de la descripción recortada / completa
    const altoRecortado = (c: HTMLElement) => {
        const abierta = c.classList.contains("expandida");
        c.classList.remove("expandida");
        const h = desc(c)!.offsetHeight;
        if (abierta) c.classList.add("expandida");
        return h;
    };

    const animar = (c: HTMLElement, abrir: boolean) => {
        const p = desc(c)!;
        p.getAnimations().forEach((a) => a.cancel());
        const desde = p.offsetHeight;
        const hasta = abrir ? (marcar(c, true), p.scrollHeight) : altoRecortado(c);
        if (reduce.matches || desde === hasta) { marcar(c, abrir); return; }
        // Al cerrar, el texto sigue completo mientras se encoge y se recorta al final
        marcar(c, true);
        boton(c)!.textContent = abrir ? "Leer menos" : "Leer más";
        const anim = p.animate([{ height: `${desde}px` }, { height: `${hasta}px` }], { duration: DURACION, easing: EASING });
        p.style.overflow = "hidden";
        anim.finished.then(() => { p.style.overflow = ""; if (!abrir) marcar(c, false); }).catch(() => {});
    };

    // Cerrar sin animación (cuando ya no se ve). Si estaba por encima de la pantalla,
    // se compensa el scroll para que el contenido no salte.
    const cerrarSinAnimar = (c: HTMLElement) => {
        desc(c)!.getAnimations().forEach((a) => a.cancel());
        desc(c)!.style.overflow = "";
        const ref = section.nextElementSibling as HTMLElement | null;
        const antes = ref?.getBoundingClientRect().top ?? 0;
        const root = document.documentElement;
        const anchor = root.style.overflowAnchor;
        root.style.overflowAnchor = "none";
        marcar(c, false);
        if (ref && section.getBoundingClientRect().bottom < 0) {
            const despues = ref.getBoundingClientRect().top;
            scrollBy({ top: despues - antes, behavior: "instant" as ScrollBehavior });
        }
        requestAnimationFrame(() => (root.style.overflowAnchor = anchor));
    };

    const cerrar = (c: HTMLElement) => {
        if (!c.classList.contains("expandida")) return;
        const r = section.getBoundingClientRect();
        const seccionVisible = r.bottom > 0 && r.top < innerHeight;
        seccionVisible ? animar(c, false) : cerrarSinAnimar(c);
    };

    // Si la tarjeta que se abre no se ve entera, se desliza la línea (y la página) hasta ella
    const NAV = 80; // alto de la barra de navegación fija + margen
    const mostrarCompleta = (c: HTMLElement) => {
        const k = items.findIndex((it) => it.contains(c));
        const t = track.getBoundingClientRect();
        const r = c.getBoundingClientRect();
        if (r.left < t.left - 1 || r.right > t.right + 1) irA(k);
        if (r.top < NAV) {
            scrollBy({ top: r.top - NAV, behavior: reduce.matches ? "auto" : "smooth" });
        }
    };

    conLeerMas.forEach((c) =>
        boton(c)!.addEventListener("click", () => {
            const abrir = !c.classList.contains("expandida");
            // Solo una ampliada a la vez
            if (abrir) conLeerMas.forEach((x) => x !== c && cerrar(x));
            animar(c, abrir);
            if (abrir) mostrarCompleta(c);
            interaccion();
        }),
    );

    // Si la tarjeta ampliada sale de la pantalla (en vertical o deslizando la línea), se encoge
    const vigia = new IntersectionObserver(
        (entradas) => entradas.forEach((e) => { if (!e.isIntersecting) cerrar(e.target as HTMLElement); }),
        { threshold: 0 },
    );
    conLeerMas.forEach((c) => vigia.observe(c));

    // Clic fuera de la sección de experiencia: se encoge la ampliada
    document.addEventListener("pointerdown", (e) => {
        if (section.contains(e.target as Node)) return;
        conLeerMas.forEach(cerrar);
    });

    // "Leer más" solo aparece si la descripción está recortada
    // (se compara el alto del texto completo con el recortado; scrollHeight no es fiable con line-clamp)
    const revisarRecortes = () =>
        conLeerMas.forEach((c) => {
            if (c.classList.contains("expandida")) return;
            const p = desc(c)!;
            c.classList.add("expandida");
            const completo = p.offsetHeight;
            c.classList.remove("expandida");
            boton(c)!.hidden = completo <= p.offsetHeight + 2;
        });
    mobile.addEventListener("change", () => { conLeerMas.forEach((c) => marcar(c, false)); revisarRecortes(); });
    revisarRecortes();
    // con la fuente de respaldo el texto ocupa más líneas: se vuelve a medir al cargar Inter
    document.fonts?.ready.then(revisarRecortes);
    addEventListener("resize", revisarRecortes);
}
