// Fondo de partículas (Three.js). Se carga con import() dinámico desde ThreeScene.astro
// cuando el navegador queda libre, para no competir con el contenido de la página.
//
// Todo el movimiento de cada partícula se calcula en la tarjeta gráfica (vertex shader):
//   - cambio de figura: explosión hacia afuera y rearmado elástico, con dos uniforms de progreso
//   - repulsión del mouse: el rayo del cursor (suavizado) se pasa como uniform
// El procesador solo actualiza unos pocos uniforms por cuadro y sube posiciones
// únicamente al empezar un cambio de figura.
//
// Detalles visuales (también en el shader): tamaño, tono y parpadeo distintos por partícula,
// una leve "respiración" de la figura y las partículas lejanas más tenues.
// La figura cambia según la sección visible (transición en onda, de abajo hacia arriba)
// y explota hacia la siguiente con un clic en el fondo.

import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { crearFiguras } from "./figuras";

// --- Configuración ---
const PARTICLE_COUNT = 500;
const PARTICLE_SIZE1 = 0.08;
const PARTICLE_SIZE2 = 0.06;
const COLOR_ACENTO = 0xff3914;
const COLOR_BLANCO = 0xffffff;

const REPULSION_RADIO = 0.5;
const REPULSION_FUERZA = 0.6;
const DURACION_EXPLOSION = 0.8; // s
const DURACION_REARMADO = 1.2; // s
const DURACION_VUELTA_REPULSION = 0.4; // s: la repulsión reaparece suave tras el rearmado
const DURACION_ONDA = 1.6; // s: cambio de figura al pasar de sección
const ESPERA_SECCION = 350; // ms: se espera a que el scroll se asiente antes de cambiar

// Figura por sección (índices en el orden de crearFiguras(), src/scripts/figuras.ts):
// 0 esfera (bajo el agujero negro), 1 gafas de RV, 2 trayectoria, 3 capas, 4 trofeo,
// 5 bento, 6 avión de papel, 7 nudo, 8 icosaedro
const FIGURA_POR_SECCION: Record<string, number> = {
    "sobre-mi": 0, // + agujero negro (ver AGUJERO_EN)
    servicios: 1, // lo que hago: experiencias XR
    experiencia: 2, // una trayectoria que sube y se abre, un hito por trabajo
    educacion: 3, // capas que se apilan sobre los fundamentos
    honores: 4, // trofeo
    proyectos: 5, // la cuadrícula de proyectos
    contacto: 6, // avión de papel: un mensaje enviado
};
// Sección donde las partículas dejan la figura y forman un agujero negro
const AGUJERO_EN = "sobre-mi";
const DURACION_AGUJERO = 1.4; // s: transición entre figura y agujero negro

// --- Lado libre: la figura ocupa el espacio que deja el contenido de cada sección ---
// -1 = contenido a la derecha (figura a la izquierda), 1 = contenido a la izquierda
// (figura a la derecha), 0 = figura centrada detrás del contenido.
// La posición y el tamaño se calculan midiendo el contenido real (.glass-wrapper) y siguen
// al scroll de forma continua entre una sección y la siguiente.
const LADO_POR_SECCION: Record<string, number> = {
    "sobre-mi": 0,
    servicios: 1,
    experiencia: -1,
    educacion: 1,
    honores: -1,
    proyectos: 0,
    contacto: 1,
};
const RADIO_FIGURA = 3; // radio aproximado de las figuras (unidades de la escena)
const SOLAPE = 1.2; // la figura puede ser un 20% más ancha que el hueco y meterse un poco bajo el texto
const ESCALA_MIN = 0.55;
const ESCALA_MAX = 0.9;
const ASPECTO_MIN_LATERAL = 1.15; // en pantallas más angostas la figura queda centrada (igual que rediseno.css)

// --- Curvas de animación (las mismas que usaba GSAP) ---
const expoOut = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
// elastic.out(1, 0.3)
const elasticOut = (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    const p = 0.3;
    return Math.pow(2, -10 * t) * Math.sin(((t - p / 4) * (2 * Math.PI)) / p) + 1;
};
const suave = (t: number) => t * t * (3 - 2 * t);

// --- Shaders ---
const vertexShader = /* glsl */ `
    attribute vec3 aTo;
    attribute float aRand;      // cambia en cada explosión (distancia de dispersión)
    attribute float aSeed;      // fijo por partícula (tamaño, tono, parpadeo)
    attribute vec4 aOrb;        // fijo por partícula: papel y órbita dentro del agujero negro

    uniform float uE1;          // progreso de la explosión (0 → 1)
    uniform float uE2;          // progreso del rearmado (0 → 1, con rebote elástico)
    uniform float uOnda;        // progreso del cambio en onda (0 → 1); < 0 = inactivo
    uniform float uTime;
    uniform float uRepulsion;   // 0..1: intensidad de la repulsión del mouse
    uniform float uRadio;
    uniform float uFuerza;
    uniform vec3 uRayO;         // rayo del mouse en espacio local
    uniform vec3 uRayD;
    uniform float uSize;
    uniform float uScale;
    uniform float uAgujero;     // 0 = figura, 1 = agujero negro
    uniform float uLuz;         // 1 en el sistema blanco: hace de luz; 0 = materia
    uniform mat4 uSinRot;       // deshace el giro del grupo para que el agujero no rote

    const float TAU = 6.28318;
    const float HORIZONTE = 0.85;

    // Agujero negro visto casi de canto (como desde fuera del horizonte de eventos).
    // Materia (naranja): disco de acreción que cae en espiral, su imagen curvada por la
    // gravedad sobre y bajo la sombra, y escombros que caen desde lejos.
    // Luz (blanco): el anillo de fotones y rayos que se desvían al pasar o quedan atrapados.
    vec3 agujeroNegro(out float brillo) {
        float tipo = aOrb.x, s1 = aOrb.y, s2 = aOrb.z, s3 = aOrb.w;
        float t = uTime;
        vec3 b;
        brillo = 1.0;
        float inclinacion = 0.22; // se ve el disco un poco desde arriba
        if (uLuz < 0.5) {
            if (tipo < 0.68) {
                // Disco de acreción: cada partícula baja en espiral y reaparece afuera
                float vida = fract(t * (0.025 + s3 * 0.03) + s1);
                float r = mix(3.8, 1.2, pow(vida, 1.3));
                float a = s2 * TAU + t * 0.25 + 3.2 / r;
                b = vec3(cos(a) * r, (s3 - 0.5) * 0.05 * r, sin(a) * r);
                b.yz = mat2(cos(inclinacion), sin(inclinacion), -sin(inclinacion), cos(inclinacion)) * b.yz;
                float caliente = mix(0.55, 1.7, smoothstep(3.8, 1.3, r));
                float doppler = 1.0 + 0.55 * cos(a); // más brillante el lado que se acerca
                brillo = caliente * doppler * smoothstep(0.0, 0.08, vida) * (1.0 - smoothstep(0.9, 1.0, vida));
            } else if (tipo < 0.92) {
                // Imagen del lado lejano del disco, curvada por encima y por debajo de la sombra
                float r = 1.3 + pow(s1, 1.8) * 1.2;
                float a = s2 * TAU + t * 0.6 / r;
                b = vec3(cos(a) * r * 1.08, sin(a) * r * 0.9, -0.4);
                brillo = mix(1.4, 0.35, s1);
            } else {
                // Escombros que caen desde lejos y se estiran al acercarse
                float vida = fract(t * 0.07 + s1);
                float r = mix(7.5, HORIZONTE, vida * vida);
                float a = s2 * TAU + 2.4 / r;
                b = vec3(cos(a) * r, sin(a) * r * (s3 - 0.5) * 0.9, sin(a) * r);
                b.yz = mat2(cos(inclinacion), sin(inclinacion), -sin(inclinacion), cos(inclinacion)) * b.yz;
                brillo = 0.8 * smoothstep(0.0, 0.15, vida) * (1.0 - smoothstep(0.8, 1.0, vida));
            }
        } else {
            if (tipo < 0.45) {
                // Anillo de fotones: luz orbitando justo afuera del horizonte
                float r = 1.1 + (s1 - 0.5) * 0.08;
                float a = s2 * TAU + t * 1.4;
                b = vec3(cos(a) * r, sin(a) * r, 0.3);
                brillo = 1.5;
            } else {
                // Rayos de luz: llegan rectos y se curvan; los que pasan muy cerca caen
                float vida = fract(t * 0.1 + s1);
                float impacto = mix(0.6, 3.2, s2);
                float giro = s3 * TAU;
                vec2 q;
                if (impacto < 1.4) {
                    float r = mix(7.0, HORIZONTE, vida * vida);
                    float a = 2.0 / r;
                    q = vec2(cos(a), sin(a)) * r * vec2(-1.0, 1.0);
                } else {
                    float x = mix(-7.0, 7.0, vida);
                    float desvio = 2.2 / impacto;
                    q = vec2(x, impacto - desvio * 0.5 * (x + sqrt(x * x + 1.0)));
                }
                q = mat2(cos(giro), sin(giro), -sin(giro), cos(giro)) * q;
                b = vec3(q, 0.15);
                brillo = 0.9 * smoothstep(0.0, 0.1, vida) * (1.0 - smoothstep(0.85, 1.0, vida));
            }
        }
        // Nada se ve dentro del horizonte
        // (lo que queda detrás de la sombra se oculta; lo que pasa por delante sí se ve)
        float detras = (1.0 - step(0.0, b.z)) * (1.0 - smoothstep(HORIZONTE * 0.9, HORIZONTE * 1.2, length(b.xy)));
        brillo *= (1.0 - detras) * smoothstep(HORIZONTE * 0.8, HORIZONTE, length(b));
        // Más compacto y con poca profundidad, para que las partículas cercanas no se vean enormes
        b *= vec3(0.9, 0.9, 0.55);
        return (uSinRot * vec4(b, 1.0)).xyz;
    }

    varying float vBrillo;
    varying float vTono;

    void main() {
        // Explosión: hacia afuera desde la figura actual, a una distancia aleatoria (5 a 10)
        vec3 dir = normalize(position + vec3(1e-5));
        vec3 disperso = dir * (5.0 + aRand * 5.0);

        float e2 = uE2;
        float abombado = 0.0;
        if (uOnda >= 0.0) {
            // Onda: cada partícula empieza con un retraso según su altura (de abajo hacia arriba)
            float retraso = clamp((position.y + 3.5) / 7.0, 0.0, 1.0) * 0.6 + aSeed * 0.15;
            float k = clamp(uOnda * 1.75 - retraso, 0.0, 1.0);
            e2 = k * k * (3.0 - 2.0 * k);
            abombado = sin(3.14159 * e2) * 0.35; // se abre un poco a mitad del viaje
        }
        vec3 p = mix(mix(position, disperso, uE1), aTo, e2) + dir * abombado;

        // Respiración: un vaivén leve y desfasado por partícula
        p += dir * sin(uTime * 0.8 + aSeed * 6.2832 + position.y * 1.5) * 0.04 * (1.0 - uAgujero);

        float brilloAgujero = 1.0;
        if (uAgujero > 0.0) {
            vec3 bh = agujeroNegro(brilloAgujero);
            // cada partícula llega con un pequeño retraso, como absorbida
            float k = clamp(uAgujero * 1.4 - aSeed * 0.4, 0.0, 1.0);
            p = mix(p, bh, k * k * (3.0 - 2.0 * k));
            brilloAgujero = mix(1.0, brilloAgujero, k);
        }

        // Repulsión: apartar de la recta del cursor
        vec3 rel = p - uRayO;
        float t = max(dot(rel, uRayD), 0.0);
        vec3 e = rel - uRayD * t;
        float d = length(e);
        if (uRepulsion > 0.0 && d < uRadio && d > 1e-4) {
            p += (e / d) * (1.0 - d / uRadio) * uFuerza * uRepulsion;
        }

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;

        // Tamaño variado (0.6× a 1.4×), con atenuación por distancia como PointsMaterial
        float tam = 0.6 + aSeed * 0.8;
        gl_PointSize = uSize * tam * (uScale / -mv.z);

        // Parpadeo suave y profundidad: las lejanas se ven más tenues
        float parpadeo = 0.78 + 0.22 * sin(uTime * (0.8 + aSeed * 1.6) + aSeed * 40.0);
        float profundidad = mix(0.45, 1.0, smoothstep(-9.5, -3.5, mv.z));
        vBrillo = parpadeo * profundidad * brilloAgujero;
        vTono = fract(aSeed * 7.13);
    }
`;

const fragmentShader = /* glsl */ `
    uniform sampler2D uMap;
    uniform vec3 uColor;
    uniform vec3 uColor2;   // tono secundario para algunas partículas
    uniform float uOpacity;

    varying float vBrillo;
    varying float vTono;

    void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        float a = tex.a * uOpacity * vBrillo;
        if (a < 0.01) discard;
        // ~1 de cada 4 partículas va hacia el tono secundario
        vec3 color = mix(uColor, uColor2, smoothstep(0.7, 1.0, vTono));
        gl_FragColor = vec4(color * tex.rgb, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
    }
`;

// --- Utilidades ---
function crearTexturaParticula() {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d")!;
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255, 255, 255, 1)");
    g.addColorStop(0.3, "rgba(255, 255, 255, 0.9)");
    g.addColorStop(0.7, "rgba(255, 255, 255, 0.4)");
    g.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(canvas);
}

function muestrear(geometry: THREE.BufferGeometry, count: number): Float32Array {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial());
    const sampler = new MeshSurfaceSampler(mesh).build();
    const out = new Float32Array(count * 3);
    const v = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
        sampler.sample(v);
        out[i * 3] = v.x;
        out[i * 3 + 1] = v.y;
        out[i * 3 + 2] = v.z;
    }
    return out;
}

function aleatorios(count: number) {
    const a = new Float32Array(count);
    for (let i = 0; i < count; i++) a[i] = Math.random();
    return a;
}

// Tono secundario de cada sistema (naranja → durazno claro; blanco → naranja suave)
const TONO2: Record<number, number> = { [0xff3914]: 0xffa07a, [0xffffff]: 0xffd2c4 };

interface Sistema {
    points: THREE.Points;
    material: THREE.ShaderMaterial;
    figuras: Float32Array[];
    size: number;
}

export function iniciarParticulas(container: HTMLElement) {
    // En celular (táctil o angosto) se dibuja con menos resolución y el bloom a la mitad
    const esMovil = matchMedia("(pointer: coarse), (max-width: 768px)").matches;
    const PIXEL_RATIO_MAX = esMovil ? 1.5 : 2;
    const ESCALA_BLOOM = esMovil ? 0.5 : 1;

    // --- Escena ---
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 1000);
    camera.position.z = 6;

    // antialias no sirve con EffectComposer: la escena se dibuja en texturas intermedias sin MSAA
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false });
    renderer.setPixelRatio(Math.min(devicePixelRatio, PIXEL_RATIO_MAX));
    renderer.setSize(innerWidth, innerHeight);
    const canvas = renderer.domElement;
    canvas.style.opacity = "0";
    canvas.style.transition = "opacity 1.2s ease";
    container.appendChild(canvas);

    // --- Postproceso: bloom ---
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 1.2, 0.4, 0.6);
    // El bloom es lo más costoso del cuadro: en celular trabaja a menor resolución
    if (ESCALA_BLOOM !== 1) {
        const setSizeOriginal = bloomPass.setSize.bind(bloomPass);
        bloomPass.setSize = (w: number, h: number) =>
            setSizeOriginal(Math.round(w * ESCALA_BLOOM), Math.round(h * ESCALA_BLOOM));
        bloomPass.setSize(innerWidth * renderer.getPixelRatio(), innerHeight * renderer.getPixelRatio());
    }
    composer.addPass(bloomPass);

    // --- Grupos que giran ---
    const mainGroup = new THREE.Group();
    const group1 = new THREE.Group();
    const group2 = new THREE.Group();
    scene.add(mainGroup);
    mainGroup.add(group1, group2);

    // --- Figuras ---
    const geometrias = Object.values(crearFiguras());
    const textura = crearTexturaParticula();

    function crearSistema(group: THREE.Group, count: number, color: number, size: number): Sistema {
        const figuras = geometrias.map((g) => muestrear(g, count));
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(figuras[0]), 3));
        geometry.setAttribute("aTo", new THREE.BufferAttribute(Float32Array.from(figuras[0]), 3));
        geometry.setAttribute("aRand", new THREE.BufferAttribute(aleatorios(count), 1));
        geometry.setAttribute("aSeed", new THREE.BufferAttribute(aleatorios(count), 1));
        geometry.setAttribute("aOrb", new THREE.BufferAttribute(aleatorios(count * 4), 4));

        const material = new THREE.ShaderMaterial({
            vertexShader,
            fragmentShader,
            transparent: true,
            depthWrite: false,
            uniforms: {
                uE1: { value: 0 },
                uE2: { value: 0 },
                uOnda: { value: -1 },
                uTime: { value: 0 },
                uRepulsion: { value: 1 },
                uRadio: { value: REPULSION_RADIO },
                uFuerza: { value: REPULSION_FUERZA },
                uRayO: { value: new THREE.Vector3(0, 0, 1000) },
                uRayD: { value: new THREE.Vector3(0, 0, -1) },
                uSize: { value: size * renderer.getPixelRatio() },
                uScale: { value: innerHeight / 2 },
                uMap: { value: textura },
                uColor: { value: new THREE.Color(color) },
                uColor2: { value: new THREE.Color(TONO2[color] ?? color) },
                uOpacity: { value: 0.95 },
                uAgujero: { value: 0 },
                uLuz: { value: color === COLOR_BLANCO ? 1 : 0 },
                uSinRot: { value: new THREE.Matrix4() },
            },
        });

        const points = new THREE.Points(geometry, material);
        points.frustumCulled = false; // las posiciones finales las decide el shader
        group.add(points);
        return { points, material, figuras, size };
    }

    const sistemas = [
        crearSistema(group1, PARTICLE_COUNT, COLOR_ACENTO, PARTICLE_SIZE1),
        crearSistema(group2, Math.floor(PARTICLE_COUNT / 2), COLOR_BLANCO, PARTICLE_SIZE2),
    ];

    // Modelo externo como figura adicional
    new GLTFLoader().load("/models/Susan.glb", (gltf) => {
        gltf.scene.traverse((child) => {
            const mesh = child as THREE.Mesh;
            if (!mesh.isMesh) return;
            sistemas.forEach((s) => s.figuras.push(muestrear(mesh.geometry, s.points.geometry.attributes.position.count)));
        });
    });

    // --- Cambio de figura ---
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    type Modo = "explosion" | "onda";
    let figuraActual = 0;
    // false desde que empieza un cambio de figura hasta que termina (bloquea clics y repulsión)
    let isStable = true;
    let modo: Modo = "explosion";
    let inicioMorph = -1; // ms
    let finMorph = -Infinity; // ms: para devolver la repulsión con suavidad
    let pendiente: number | null = null; // figura pedida por el scroll mientras otra animaba

    function cambiarA(indice: number, m: Modo) {
        if (indice === figuraActual) return;
        if (!isStable) { pendiente = indice; return; }
        figuraActual = indice;
        // Sin animación si la persona pidió reducir el movimiento
        if (reduce.matches) {
            sistemas.forEach((s) => {
                const pos = s.points.geometry.attributes.position as THREE.BufferAttribute;
                pos.copyArray(s.figuras[indice]).needsUpdate = true;
            });
            return;
        }
        isStable = false;
        modo = m;
        sistemas.forEach((s) => {
            const g = s.points.geometry;
            (g.attributes.aTo as THREE.BufferAttribute).copyArray(s.figuras[indice]).needsUpdate = true;
            if (m === "explosion") {
                (g.attributes.aRand as THREE.BufferAttribute).copyArray(aleatorios(g.attributes.aRand.count)).needsUpdate = true;
            }
        });
        inicioMorph = performance.now();
    }

    const explotarYRearmar = () => cambiarA((figuraActual + 1) % sistemas[0].figuras.length, "explosion");

    function terminarMorph() {
        sistemas.forEach((s) => {
            const g = s.points.geometry;
            (g.attributes.position as THREE.BufferAttribute).copyArray(s.figuras[figuraActual]).needsUpdate = true;
            s.material.uniforms.uE1.value = 0;
            s.material.uniforms.uE2.value = 0;
            s.material.uniforms.uOnda.value = -1;
        });
        inicioMorph = -1;
        finMorph = performance.now();
        isStable = true;
        if (pendiente !== null) {
            const p = pendiente;
            pendiente = null;
            cambiarA(p, "onda");
        }
    }

    // Figura según la sección que ocupa el centro de la pantalla
    let timerSeccion = 0;
    let seccionVisible = "sobre-mi";
    let agujero = 0; // 0..1, se acerca al objetivo en cada cuadro

    // Destino de la figura por sección (x en unidades de la escena y escala), medido del DOM
    const secciones = Object.keys(LADO_POR_SECCION)
        .map((id) => ({ id, el: document.getElementById(id), x: 0, escala: 1 }))
        .filter((s): s is { id: string; el: HTMLElement; x: number; escala: number } => !!s.el);
    function medirSecciones() {
        // unidades de la escena por píxel en el plano z = 0
        const altoMedio = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
        const uPorPx = (altoMedio * 2) / innerHeight;
        const lateral = innerWidth / innerHeight >= ASPECTO_MIN_LATERAL;
        for (const s of secciones) {
            const lado = LADO_POR_SECCION[s.id];
            const contenido = s.el.querySelector<HTMLElement>(":scope > .glass-wrapper, :scope > .glass-container");
            if (!lateral || !lado || !contenido) { s.x = 0; s.escala = 1; continue; }
            // offsetLeft/offsetWidth no incluyen la animación de entrada (transform)
            const izq = contenido.offsetLeft;
            const der = izq + contenido.offsetWidth;
            const hueco = lado > 0 ? [der, innerWidth] : [0, izq];
            const anchoHueco = Math.max(hueco[1] - hueco[0], 0);
            s.x = ((hueco[0] + hueco[1]) / 2 - innerWidth / 2) * uPorPx;
            s.escala = THREE.MathUtils.clamp((anchoHueco * SOLAPE * uPorPx) / (RADIO_FIGURA * 2), ESCALA_MIN, ESCALA_MAX);
        }
    }
    medirSecciones();
    addEventListener("load", medirSecciones);
    document.fonts?.ready.then(medirSecciones);

    // Interpola el destino según cuánto se ha recorrido de cada sección
    const destino = { x: 0, escala: 1 };
    function destinoPorScroll() {
        const cy = innerHeight / 2;
        const usar = (a: (typeof secciones)[number], b = a, k = 0) => {
            destino.x = a.x + (b.x - a.x) * k;
            destino.escala = a.escala + (b.escala - a.escala) * k;
        };
        for (let i = 0; i < secciones.length; i++) {
            const r = secciones[i].el.getBoundingClientRect();
            if (i === 0 && cy < r.top) return usar(secciones[0]);
            if (cy >= r.top && cy < r.bottom) {
                const sig = secciones[i + 1];
                if (!sig) return usar(secciones[i]);
                const p = (cy - r.top) / Math.max(r.height, 1);
                return usar(secciones[i], sig, suave(THREE.MathUtils.clamp((p - 0.6) / 0.4, 0, 1)));
            }
        }
        if (secciones.length) usar(secciones[secciones.length - 1]);
    }

    const observador = new IntersectionObserver(
        (entradas) => {
            const visible = entradas.find((e) => e.isIntersecting);
            if (!visible) return;
            const figura = FIGURA_POR_SECCION[visible.target.id];
            if (figura === undefined) return;
            seccionVisible = visible.target.id;
            clearTimeout(timerSeccion);
            timerSeccion = window.setTimeout(() => cambiarA(figura, "onda"), ESPERA_SECCION);
        },
        { rootMargin: "-45% 0px -45% 0px" },
    );
    Object.keys(FIGURA_POR_SECCION).forEach((id) => {
        const el = document.getElementById(id);
        if (el) observador.observe(el);
    });

    // --- Interacción ---
    const mouse = new THREE.Vector2();
    const mouseSuave = new THREE.Vector2();
    addEventListener(
        "mousemove",
        (e) => {
            mouse.x = (e.clientX / innerWidth) * 2 - 1;
            mouse.y = -(e.clientY / innerHeight) * 2 + 1;
        },
        { passive: true },
    );

    // Solo explota con un clic o toque sobre el fondo: no sobre botones, enlaces, tarjetas,
    // el menú ni modales. "click" en táctil solo se dispara con un toque, no al hacer scroll.
    const NO_FONDO = [
        "a", "button", "input", "textarea", "select", "label", "summary", "dialog",
        "[role='button']", "[tabindex]", "header", "nav", "aside",
        ".glass-wrapper", ".glass-container", ".project-card",
    ].join(",");
    addEventListener("click", (e) => {
        if (!isStable || e.button !== 0 || agujero > 0.5) return;
        if ((e.target as Element | null)?.closest?.(NO_FONDO)) return;
        if (String(getSelection() ?? "").length > 0) return; // estaba seleccionando texto
        explotarYRearmar();
    });

    // En celular la barra de direcciones cambia el alto al hacer scroll: se espera a que termine
    let resizeTimer = 0;
    addEventListener("resize", () => {
        clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(() => {
            camera.aspect = innerWidth / innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(innerWidth, innerHeight);
            composer.setSize(innerWidth, innerHeight);
            sistemas.forEach((s) => (s.material.uniforms.uScale.value = innerHeight / 2));
            medirSecciones();
        }, 150);
    });

    // --- Bucle ---
    const raycaster = new THREE.Raycaster();
    const matrizInversa = new THREE.Matrix4();
    const rayoLocal = new THREE.Ray();
    const rotSpeed = 0.002;
    let ultimo = performance.now();
    let tiempo = 0; // s de animación (se congela con "reducir movimiento")
    let primerCuadro = true;

    function animar() {
        const ahora = performance.now();
        const dt = Math.min((ahora - ultimo) / 1000, 0.1);
        ultimo = ahora;

        const quieto = reduce.matches;
        if (!quieto) {
            tiempo += dt;
            // Ambos sistemas giran juntos y despacio para que la figura se reconozca
            group1.rotation.y += rotSpeed * 1.5;
            group1.rotation.z = Math.sin(tiempo * 0.3) * 0.12;
            group2.rotation.copy(group1.rotation);
        }

        // Progreso del cambio de figura
        let e1 = 0, e2 = 0, onda = -1;
        if (inicioMorph >= 0) {
            const t = (ahora - inicioMorph) / 1000;
            let fin = false;
            if (modo === "explosion") {
                e1 = expoOut(Math.min(t / DURACION_EXPLOSION, 1));
                e2 = t > DURACION_EXPLOSION ? elasticOut((t - DURACION_EXPLOSION) / DURACION_REARMADO) : 0;
                if (t >= DURACION_EXPLOSION + DURACION_REARMADO) fin = true;
            } else {
                onda = Math.min(t / DURACION_ONDA, 1);
                if (t >= DURACION_ONDA) fin = true;
            }
            if (fin) {
                terminarMorph();
                // Si terminarMorph arrancó la figura pendiente, este cuadro es su inicio
                e1 = 0; e2 = 0;
                onda = inicioMorph >= 0 && modo === "onda" ? 0 : -1;
            }
        }

        // Repulsión: apagada durante el cambio de figura y vuelve con suavidad
        const repulsion = !isStable
            ? 0
            : suave(Math.min((ahora - finMorph) / 1000 / DURACION_VUELTA_REPULSION, 1));

        // Cursor suavizado: las partículas se apartan y vuelven a su lugar sin saltos
        mouseSuave.lerp(mouse, 1 - Math.exp(-dt * 12));
        raycaster.setFromCamera(mouseSuave, camera);

        // Agujero negro: aparece en su sección y se deshace al salir
        const objetivoAgujero = seccionVisible === AGUJERO_EN ? 1 : 0;
        agujero = quieto
            ? objetivoAgujero
            : agujero + Math.sign(objetivoAgujero - agujero) * Math.min(Math.abs(objetivoAgujero - agujero), dt / DURACION_AGUJERO);
        const agujeroSuave = suave(agujero);

        mainGroup.updateMatrixWorld();
        sistemas.forEach((s) => {
            const u = s.material.uniforms;
            u.uAgujero.value = agujeroSuave;
            u.uSinRot.value.copy(s.points.parent!.matrix).invert();
            matrizInversa.copy(s.points.matrixWorld).invert();
            rayoLocal.copy(raycaster.ray).applyMatrix4(matrizInversa);
            u.uRayO.value.copy(rayoLocal.origin);
            u.uRayD.value.copy(rayoLocal.direction);
            u.uRepulsion.value = repulsion;
            u.uTime.value = tiempo;
            if (inicioMorph >= 0) {
                u.uE1.value = e1;
                u.uE2.value = e2;
                u.uOnda.value = onda;
            }
        });

        // Posición lateral: la figura se desliza hacia el espacio libre de la sección
        destinoPorScroll();
        const kLado = quieto ? 1 : 1 - Math.exp(-dt * 6);
        mainGroup.position.x += (destino.x - mainGroup.position.x) * kLado;
        mainGroup.scale.setScalar(mainGroup.scale.x + (destino.escala - mainGroup.scale.x) * kLado);

        // Inclinación hacia el mouse
        if (isStable) {
            mainGroup.rotation.x += (mouse.y * 0.5 - mainGroup.rotation.x) * 0.05;
            mainGroup.rotation.y += (mouse.x * 0.5 - mainGroup.rotation.y) * 0.05;
        }

        composer.render();
        if (primerCuadro) {
            primerCuadro = false;
            requestAnimationFrame(() => (canvas.style.opacity = "1"));
        }
    }
    renderer.setAnimationLoop(animar);

    // Solo en desarrollo: acceso para depurar desde la consola (se elimina del build)
    if (import.meta.env.DEV) {
        (window as any).__particulas = {
            sistemas: sistemas.map((s) => s.points),
            estable: () => isStable,
            figura: () => figuraActual,
            renderer,
        };
    }
}
