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
// Muchas partículas pequeñas para que las figuras tengan detalle (todo el movimiento va en la
// tarjeta gráfica, así que el costo por partícula es bajo). En celular se usan menos.
const PARTICLE_COUNT_ESCRITORIO = 8000;
const PARTICLE_COUNT_MOVIL = 3000;
const PARTICLE_SIZE1 = 0.034;
const PARTICLE_SIZE2 = 0.028;
const COLOR_ACENTO = 0xff3914;
const COLOR_BLANCO = 0xffffff;

const REPULSION_RADIO = 0.5;
const REPULSION_FUERZA = 0.6;
const DURACION_EXPLOSION = 0.8; // s
const DURACION_REARMADO = 1.2; // s
const DURACION_VUELTA_REPULSION = 0.4; // s: la repulsión reaparece suave tras el rearmado
const DURACION_ONDA = 1.6; // s: cambio de figura al pasar de sección
const ESPERA_SECCION = 350; // ms: se espera a que el scroll se asiente antes de cambiar

// Figura por sección (nombres de crearFiguras(), src/scripts/figuras.ts)
type NombreFigura = keyof ReturnType<typeof crearFiguras>;
const FIGURA_POR_SECCION: Record<string, NombreFigura> = {
    "sobre-mi": "esfera", // debajo del agujero negro (ver AGUJERO_EN)
    servicios: "gafas", // cambia con la tarjeta activa (FIGURA_POR_SERVICIO)
    experiencia: "trayectoria", // una trayectoria que sube y se abre, un hito por trabajo
    educacion: "birrete", // birrete de graduación
    honores: "trofeo",
    proyectos: "bento", // la cuadrícula de proyectos
    contacto: "avion", // avión de papel: un mensaje enviado
};
// Servicios: la figura sigue a la tarjeta activa del carrusel (evento "servicio-activo")
const FIGURA_POR_SERVICIO: Record<string, NombreFigura> = {
    "realidad-aumentada": "celular",
    "realidad-virtual": "gafas",
    "realidad-mixta": "visor",
    "web-3d": "navegador",
    "desarrollo-unity": "control",
    "desarrollo-unreal": "paisaje",
    "inteligencia-artificial": "red",
    "backend-apis": "servidores",
};
// Etiqueta junto a la figura: qué representa y una invitación a leer el texto de al lado
interface Etiqueta {
    titulo: string;
    texto: string;
    cta?: { texto: string; accion: () => void };
}
const abrirServicio = (id: string) => () =>
    document.querySelector<HTMLElement>(`.servicio-card[data-servicio="${id}"]:not([data-clone])`)?.click();
const irAlFormulario = () => {
    const campo = document.querySelector<HTMLElement>("#contact-form select, #contact-form input");
    campo?.scrollIntoView({ behavior: "smooth", block: "center" });
    campo?.focus({ preventScroll: true });
};
const ETIQUETAS: Partial<Record<NombreFigura | "agujero", Etiqueta>> = {
    agujero: {
        titulo: "Un agujero negro",
        texto: "Devora una estrella: la gravedad curva la luz y la materia cae en espiral.",
    },
    celular: {
        titulo: "Realidad aumentada",
        texto: "Objetos 3D que salen de la pantalla del celular.",
        cta: { texto: "Leer sobre este servicio", accion: abrirServicio("realidad-aumentada") },
    },
    gafas: {
        titulo: "Realidad virtual",
        texto: "Mundos inmersivos para visores como Meta Quest.",
        cta: { texto: "Leer sobre este servicio", accion: abrirServicio("realidad-virtual") },
    },
    visor: {
        titulo: "Realidad mixta",
        texto: "Objetos virtuales que conviven con tu espacio real.",
        cta: { texto: "Leer sobre este servicio", accion: abrirServicio("realidad-mixta") },
    },
    navegador: {
        titulo: "Web 3D",
        texto: "Experiencias 3D que corren directo en el navegador.",
        cta: { texto: "Leer sobre este servicio", accion: abrirServicio("web-3d") },
    },
    control: {
        titulo: "Desarrollo en Unity",
        texto: "Videojuegos y experiencias interactivas.",
        cta: { texto: "Leer sobre este servicio", accion: abrirServicio("desarrollo-unity") },
    },
    paisaje: {
        titulo: "Desarrollo en Unreal",
        texto: "Mundos realistas con la máxima calidad visual.",
        cta: { texto: "Leer sobre este servicio", accion: abrirServicio("desarrollo-unreal") },
    },
    red: {
        titulo: "Inteligencia artificial",
        texto: "Agentes, RAG y herramientas con MCP, en la nube o en local.",
        cta: { texto: "Leer sobre este servicio", accion: abrirServicio("inteligencia-artificial") },
    },
    servidores: {
        titulo: "Backend y APIs",
        texto: "APIs y backends serverless en la nube.",
        cta: { texto: "Leer sobre este servicio", accion: abrirServicio("backend-apis") },
    },
    trayectoria: {
        titulo: "Mi trayectoria",
        texto: "Una espiral que sube y se abre: cada punto es uno de mis 5 trabajos.",
    },
    birrete: {
        titulo: "Formación",
        texto: "La base: diseño industrial, desarrollo de software y programación.",
    },
    trofeo: {
        titulo: "Reconocimientos",
        texto: "Premios y nominaciones por El Viajero.",
    },
    avion: {
        titulo: "Hablemos",
        texto: "Este avión de papel lleva tu mensaje. Cuéntame tu idea.",
        cta: { texto: "Escribir mensaje", accion: irAlFormulario },
    },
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
const SOLAPE = 1.15; // la figura puede ser un 15% más ancha que el hueco y meterse un poco bajo el texto
const HACIA_TEXTO = 0.12; // corre la figura hacia el texto (fracción del hueco) para que no se corte en el borde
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

    mat2 rot(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
    float hash(float n) { return fract(sin(n) * 43758.5453); }

    // Estrella que el agujero está devorando: arriba a la derecha, cerca del borde del disco
    const float ESTRELLA_RADIO = 0.42;
    vec3 centroEstrella(float t) {
        float a = 0.25 + 0.12 * sin(t * 0.05);
        return vec3(cos(a) * 3.7, 1.25, sin(a) * 3.7);
    }

    // Disco de acreción: radio y ángulo de una partícula que cae en espiral (Kepler: el interior gira más rápido)
    vec2 disco(float s1, float s2, float s3, float t, out float vida) {
        vida = fract(t * (0.02 + s3 * 0.025) + s1);
        float r = mix(4.2, 1.25, pow(vida, 1.25));
        // grumos y brazos: algo de turbulencia en el radio
        r += 0.12 * sin(s2 * 37.0 + t * 0.7) * (r - 1.2) * 0.4;
        float a = s2 * TAU + t * 0.2 + 3.6 / pow(r, 1.2);
        return vec2(r, a);
    }

    // Agujero negro visto casi de canto, desde fuera del horizonte de eventos (estilo Interstellar).
    // Materia (naranja): disco de acreción con brillo Doppler, su imagen curvada por encima de la
    // sombra (imagen primaria) y una más delgada por debajo (secundaria), una estrella destrozada
    // por la marea cuyo chorro cae al disco, y escombros que caen desde lejos.
    // Luz (blanco): anillo de fotones (dos anillos finos), estrellas del fondo deformadas por la
    // lente gravitacional y rayos de luz que se desvían o quedan atrapados.
    vec3 agujeroNegro(out float brillo, out float tam) {
        float tipo = aOrb.x, s1 = aOrb.y, s2 = aOrb.z, s3 = aOrb.w;
        float t = uTime;
        vec3 b;
        brillo = 1.0;
        tam = 1.0;
        float inclinacion = 0.16;
        if (uLuz < 0.5) {
            if (tipo < 0.44) {
                // Disco de acreción (plano casi de canto, con algo de grosor)
                float vida;
                vec2 ra = disco(s1, s2, s3, t, vida);
                float r = ra.x, a = ra.y;
                float grosor = (hash(s3 * 31.0) + hash(s2 * 17.0) - 1.0) * 0.07 * r;
                b = vec3(cos(a) * r, grosor, sin(a) * r);
                b.yz = rot(inclinacion) * b.yz;
                float caliente = mix(0.35, 1.9, smoothstep(4.2, 1.3, r));
                float doppler = pow(1.0 + 0.6 * cos(a), 1.6); // el lado que se acerca brilla más
                brillo = caliente * doppler * smoothstep(0.0, 0.06, vida) * (1.0 - smoothstep(0.93, 1.0, vida));
                tam = mix(0.7, 1.1, smoothstep(4.2, 1.3, r));
            } else if (tipo < 0.62) {
                // Imagen primaria del lado lejano del disco: un arco por encima de la sombra
                float vida;
                vec2 ra = disco(s1, s2, s3, t, vida);
                float r = ra.x;
                float phi = fract(ra.y / TAU) * 3.14159; // recorre el arco con la órbita
                float R = 1.22 + (r - 1.2) * 0.34;
                b = vec3(cos(phi) * R * 1.05, sin(phi) * R * 0.95, -0.6);
                float doppler = pow(1.0 + 0.5 * cos(phi), 1.4);
                brillo = 0.9 * doppler * mix(1.4, 0.4, smoothstep(1.2, 4.2, r)) * smoothstep(0.0, 0.06, vida) * (1.0 - smoothstep(0.93, 1.0, vida));
                tam = 0.8;
            } else if (tipo < 0.69) {
                // Imagen secundaria: arco delgado y tenue por debajo, pegado al anillo de fotones
                float vida;
                vec2 ra = disco(s1, s2, s3, t, vida);
                float phi = fract(ra.y / TAU) * 3.14159;
                float R = 1.12 + (ra.x - 1.2) * 0.1;
                b = vec3(cos(phi) * R, -sin(phi) * R * 0.95, -0.5);
                brillo = 0.55 * smoothstep(0.0, 0.06, vida) * (1.0 - smoothstep(0.93, 1.0, vida));
                tam = 0.7;
            } else if (tipo < 0.88) {
                // Estrella devorada por la marea: su superficie se estira hacia el agujero y pierde
                // materia por los dos lados: un chorro que cae en espiral al disco y una cola que escapa
                vec3 c = centroEstrella(t);
                vec3 haciaAgujero = normalize(-c);
                float u0 = (tipo - 0.69) / 0.19; // 0..1 dentro de este grupo
                if (u0 < 0.3) {
                    // corona de la estrella (superficie estirada por la marea, con algunas llamaradas)
                    vec3 n = normalize(vec3(hash(s1 * 91.7) - 0.5, hash(s2 * 53.3) - 0.5, hash(s3 * 27.1) - 0.5));
                    float llamarada = 1.0 + step(0.9, s3) * 0.6 * s2;
                    b = c + n * ESTRELLA_RADIO * llamarada;
                    b += haciaAgujero * dot(n, haciaAgujero) * 0.3; // forma alargada
                    brillo = 1.3;
                    tam = 0.9;
                } else if (u0 < 0.82) {
                    // chorro que cae: sale por el lado que mira al agujero y baja en espiral al disco
                    float u = fract((u0 - 0.3) / 0.52 + t * 0.05);
                    float r0 = length(c.xz);
                    float a0 = atan(c.z, c.x);
                    float r = mix(r0 - ESTRELLA_RADIO, 1.3, pow(u, 0.75));
                    float a = a0 + u * 4.8;
                    float ancho = (0.06 + 0.25 * u) * (s2 - 0.5);
                    b = vec3(cos(a) * (r + ancho), mix(c.y, 0.0, smoothstep(0.0, 0.8, u)) + (s3 - 0.5) * 0.08, sin(a) * (r + ancho));
                    b.yz = rot(inclinacion * smoothstep(0.0, 0.8, u)) * b.yz;
                    brillo = mix(1.3, 1.9, u) * (1.0 - smoothstep(0.92, 1.0, u));
                    tam = 0.75;
                } else {
                    // cola de marea que escapa hacia afuera por el lado opuesto
                    float u = fract((u0 - 0.82) / 0.18 + t * 0.03);
                    float r0 = length(c.xz);
                    float a0 = atan(c.z, c.x);
                    float r = r0 + ESTRELLA_RADIO + u * 2.6;
                    float a = a0 - u * 0.9;
                    b = vec3(cos(a) * r, c.y + u * 0.4 + (s3 - 0.5) * 0.1, sin(a) * r);
                    brillo = 1.0 * (1.0 - u);
                    tam = 0.7;
                }
            } else if (tipo < 0.95) {
                // Chorros relativistas: materia lanzada por los polos a casi la velocidad de la luz
                float vida = fract(t * 0.3 + s1);
                float h = vida * 5.5 * (s2 < 0.5 ? 1.0 : -1.0);
                float rad = 0.06 + abs(h) * 0.07 * hash(s3 * 11.0);
                float a = s3 * TAU + t;
                b = vec3(cos(a) * rad, h, sin(a) * rad);
                b.yz = rot(inclinacion) * b.yz;
                brillo = 1.2 * (1.0 - vida) * smoothstep(0.0, 0.05, vida);
                tam = 0.6;
            } else {
                // Escombros que caen desde lejos, cada vez más rápido
                float vida = fract(t * 0.06 + s1);
                float r = mix(8.0, HORIZONTE, vida * vida);
                float a = s2 * TAU + 2.4 / r;
                b = vec3(cos(a) * r, sin(a) * r * (s3 - 0.5) * 0.8, sin(a) * r);
                b.yz = rot(inclinacion) * b.yz;
                brillo = 0.7 * smoothstep(0.0, 0.15, vida) * (1.0 - smoothstep(0.85, 1.0, vida));
                tam = 0.8;
            }
        } else {
            if (tipo < 0.16) {
                // Anillo de fotones: dos anillos finos de luz orbitando justo fuera del horizonte
                float r = (s1 < 0.7 ? 1.08 : 1.17) + (s3 - 0.5) * 0.025;
                float a = s2 * TAU + t * (s1 < 0.7 ? 1.3 : -0.9);
                b = vec3(cos(a) * r, sin(a) * r * 0.97, 0.4);
                brillo = 1.7 * (1.0 + 0.4 * cos(a));
                tam = 0.75;
            } else if (tipo < 0.24) {
                // Núcleo brillante de la estrella que está siendo devorada
                vec3 n = normalize(vec3(hash(s1 * 71.3) - 0.5, hash(s2 * 33.9) - 0.5, hash(s3 * 19.7) - 0.5));
                b = centroEstrella(t) + n * ESTRELLA_RADIO * 0.8 * pow(s2, 0.4);
                brillo = 2.2;
                tam = 0.9;
            } else if (tipo < 0.72) {
                // Estrellas del fondo vistas a través de la lente gravitacional.
                // Cada estrella se desliza despacio; su imagen se aleja del centro con la fórmula de
                // la lente puntual: r' = (r + sqrt(r² + 4·θE²)) / 2. Cerca del anillo de Einstein se
                // estiran en arcos y se ven más brillantes; algunas muestran su segunda imagen.
                vec2 q = vec2(mod(s1 * 18.0 + t * 0.12, 18.0) - 9.0, (s2 - 0.5) * 10.0);
                float r = max(length(q), 1e-3);
                float thetaE = 1.5;
                float raiz = sqrt(r * r + 4.0 * thetaE * thetaE);
                bool segunda = s3 > 0.75;
                float rImg = segunda ? (raiz - r) * 0.5 : (r + raiz) * 0.5;
                vec2 dir = q / r * (segunda ? -1.0 : 1.0);
                b = vec3(dir * rImg, -2.5);
                float aumento = clamp(pow(thetaE / r, 2.0), 0.0, 3.0);
                brillo = (segunda ? 0.5 : 0.45) * (1.0 + aumento) * (0.5 + hash(s1 * 77.0));
                tam = 0.6 + 0.5 * aumento;
                // los bordes del campo de estrellas se desvanecen
                brillo *= 1.0 - smoothstep(6.5, 9.0, abs(q.x));
            } else {
                // Rayos de luz: llegan rectos y se curvan; los que pasan muy cerca caen en espiral
                float vida = fract(t * 0.1 + s1);
                float impacto = mix(0.7, 3.2, s2);
                float giro = s3 * TAU;
                vec2 q;
                if (impacto < 1.35) {
                    float r = mix(7.0, HORIZONTE, vida * vida);
                    float a = 2.2 / r;
                    q = vec2(-cos(a), sin(a)) * r;
                } else {
                    float x = mix(-7.0, 7.0, vida);
                    float desvio = 2.4 / impacto;
                    q = vec2(x, impacto - desvio * 0.5 * (x + sqrt(x * x + 1.0)));
                }
                q = rot(giro) * q;
                b = vec3(q, 0.2);
                brillo = 0.8 * smoothstep(0.0, 0.1, vida) * (1.0 - smoothstep(0.85, 1.0, vida));
                tam = 0.6;
            }
        }
        // La sombra: lo que queda detrás del horizonte (vista desde la cámara) no se ve
        float detras = (1.0 - step(0.0, b.z)) * (1.0 - smoothstep(HORIZONTE * 1.05, HORIZONTE * 1.25, length(b.xy)));
        brillo *= (1.0 - detras) * smoothstep(HORIZONTE * 0.8, HORIZONTE, length(b));
        // Compacto y con poca profundidad, para que las partículas cercanas no se vean enormes
        b *= vec3(0.95, 0.95, 0.5);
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
        float tamAgujero = 1.0;
        if (uAgujero > 0.0) {
            vec3 bh = agujeroNegro(brilloAgujero, tamAgujero);
            // cada partícula llega con un pequeño retraso, como absorbida
            float k = clamp(uAgujero * 1.4 - aSeed * 0.4, 0.0, 1.0);
            p = mix(p, bh, k * k * (3.0 - 2.0 * k));
            brilloAgujero = mix(1.0, brilloAgujero, k);
            tamAgujero = mix(1.0, tamAgujero, k);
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
        float tam = (0.6 + aSeed * 0.8) * tamAgujero;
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
    const PARTICLE_COUNT = esMovil ? PARTICLE_COUNT_MOVIL : PARTICLE_COUNT_ESCRITORIO;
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
    const catalogo = crearFiguras();
    const nombres = Object.keys(catalogo) as NombreFigura[];
    const geometrias = Object.values(catalogo);
    const indice = (n: NombreFigura) => nombres.indexOf(n);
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
            const centroHueco = (hueco[0] + hueco[1]) / 2 - lado * anchoHueco * HACIA_TEXTO;
            s.x = (centroHueco - innerWidth / 2) * uPorPx;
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
            const nombre = FIGURA_POR_SECCION[visible.target.id];
            if (nombre === undefined) return;
            seccionVisible = visible.target.id;
            const figura = indice(seccionVisible === "servicios" ? FIGURA_POR_SERVICIO[servicioActivo] ?? nombre : nombre);
            clearTimeout(timerSeccion);
            timerSeccion = window.setTimeout(() => cambiarA(figura, "onda"), ESPERA_SECCION);
        },
        { rootMargin: "-45% 0px -45% 0px" },
    );
    Object.keys(FIGURA_POR_SECCION).forEach((id) => {
        const el = document.getElementById(id);
        if (el) observador.observe(el);
    });

    // Servicios: la figura cambia con la tarjeta activa o la que tiene el mouse encima
    let servicioActivo = document.querySelector<HTMLElement>(".servicio-card")?.dataset.servicio ?? "realidad-virtual";
    addEventListener("servicio-activo", (e) => {
        servicioActivo = (e as CustomEvent<string>).detail;
        const nombre = FIGURA_POR_SERVICIO[servicioActivo];
        if (seccionVisible === "servicios" && nombre) cambiarA(indice(nombre), "onda");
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

    // --- Etiqueta de la figura ---
    const etiqueta = document.getElementById("figura-etiqueta");
    const etTitulo = etiqueta?.querySelector<HTMLElement>(".figura-titulo");
    const etTexto = etiqueta?.querySelector<HTMLElement>(".figura-texto");
    const etCta = etiqueta?.querySelector<HTMLButtonElement>(".figura-cta");
    const etPista = etiqueta?.querySelector<HTMLElement>(".figura-pista");
    let etClave = "";
    let etAccion: (() => void) | undefined;
    etCta?.addEventListener("click", () => etAccion?.());
    if (etiqueta) etiqueta.hidden = false;
    function actualizarEtiqueta() {
        if (!etiqueta) return;
        const lateral = camera.aspect >= ASPECTO_MIN_LATERAL;
        const lado = LADO_POR_SECCION[seccionVisible] ?? 0;
        const clave = agujero > 0.5 ? "agujero" : nombres[figuraActual];
        const datos = ETIQUETAS[clave as keyof typeof ETIQUETAS];
        // Se muestra con la figura quieta, solo si es la de la sección (no tras un clic) y en escritorio
        const deLaSeccion = clave === "agujero" || seccionVisible === "servicios"
            ? clave === "agujero" ? seccionVisible === AGUJERO_EN : FIGURA_POR_SERVICIO[servicioActivo] === clave
            : FIGURA_POR_SECCION[seccionVisible] === clave;
        const mostrar = !!datos && lateral && deLaSeccion && (isStable || clave === "agujero");
        if (clave !== etClave && datos) {
            etClave = clave;
            etTitulo!.textContent = datos.titulo;
            etTexto!.textContent = datos.texto;
            etCta!.hidden = !datos.cta;
            etCta!.textContent = datos.cta?.texto ?? "";
            etAccion = datos.cta?.accion;
        }
        // La pista apunta hacia el texto (al lado contrario de la figura)
        etPista!.textContent = lado > 0 ? "← Los detalles están aquí" : lado < 0 ? "Los detalles están aquí →" : "";
        etiqueta.classList.toggle("visible", mostrar);
        if (!mostrar) return;
        // Posición: debajo de la figura; en el hero (figura centrada detrás del texto), abajo a la derecha
        const altoMedio = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
        const pxPorU = innerHeight / (altoMedio * 2);
        const ancho = etiqueta.offsetWidth;
        const alto = etiqueta.offsetHeight;
        let x: number, y: number;
        if (lado === 0) {
            x = innerWidth - ancho - 32;
            y = innerHeight - alto - 32;
        } else {
            const cx = innerWidth / 2 + mainGroup.position.x * pxPorU;
            const radio = RADIO_FIGURA * mainGroup.scale.x * pxPorU;
            x = THREE.MathUtils.clamp(cx - ancho / 2, 12, innerWidth - ancho - 12);
            y = Math.min(innerHeight / 2 + radio * 0.95, innerHeight - alto - 20);
        }
        etiqueta.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
    }

    // Modo lectura: con el mouse sobre el texto, las partículas se atenúan para no distraer
    let leyendo = false;
    let opacidad = 0.95;
    addEventListener(
        "pointerover",
        (e) => {
            const t = e.target as Element | null;
            leyendo = !!t?.closest?.("main .glass-wrapper, main .glass-container, .figura-etiqueta");
        },
        { passive: true },
    );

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
            // Se mece de lado a lado en vez de dar vueltas: la figura casi siempre mira al frente
            group1.rotation.y = Math.sin(tiempo * 0.35) * 0.6;
            group1.rotation.x = Math.sin(tiempo * 0.23) * 0.12;
            group1.rotation.z = Math.sin(tiempo * 0.3) * 0.06;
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

        // Modo lectura (solo en escritorio, donde el texto ya no tiene fondo)
        const objetivoOpacidad = leyendo && camera.aspect >= ASPECTO_MIN_LATERAL ? 0.4 : 0.95;
        opacidad += (objetivoOpacidad - opacidad) * (1 - Math.exp(-dt * 4));
        sistemas.forEach((s) => (s.material.uniforms.uOpacity.value = opacidad));

        actualizarEtiqueta();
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
