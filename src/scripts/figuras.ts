// Figuras con significado para el fondo de partículas (una por sección).
// Cada figura es una geometría cuya superficie se muestrea en partículas (MeshSurfaceSampler).
// Todas se centran y se escalan a un radio de ~3 unidades para que ocupen lo mismo en pantalla.

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const RADIO = 3;

// Une varias geometrías (solo posiciones) y las ajusta al radio común
function unir(partes: THREE.BufferGeometry[]): THREE.BufferGeometry {
    const limpias = partes.map((g) => {
        const n = g.index ? g.toNonIndexed() : g;
        const solo = new THREE.BufferGeometry();
        solo.setAttribute("position", n.getAttribute("position"));
        return solo;
    });
    const geo = mergeGeometries(limpias)!;
    geo.computeBoundingBox();
    const centro = geo.boundingBox!.getCenter(new THREE.Vector3());
    geo.translate(-centro.x, -centro.y, -centro.z);
    geo.computeBoundingSphere();
    const s = RADIO / geo.boundingSphere!.radius;
    geo.scale(s, s, s);
    return geo;
}

const en = (g: THREE.BufferGeometry, x = 0, y = 0, z = 0) => g.translate(x, y, z);

// Barra (cilindro delgado) entre dos puntos
function barra(a: THREE.Vector3, b: THREE.Vector3, r = 0.05) {
    const dir = new THREE.Vector3().subVectors(b, a);
    const g = new THREE.CylinderGeometry(r, r, dir.length(), 6, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()));
    const m = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    return en(g, m.x, m.y, m.z);
}

// Rectángulo redondeado (con agujero opcional) extruido
function rectRedondeado(w: number, h: number, r: number, x = 0, y = 0) {
    const s = new THREE.Shape();
    s.moveTo(x - w / 2 + r, y - h / 2);
    s.lineTo(x + w / 2 - r, y - h / 2);
    s.quadraticCurveTo(x + w / 2, y - h / 2, x + w / 2, y - h / 2 + r);
    s.lineTo(x + w / 2, y + h / 2 - r);
    s.quadraticCurveTo(x + w / 2, y + h / 2, x + w / 2 - r, y + h / 2);
    s.lineTo(x - w / 2 + r, y + h / 2);
    s.quadraticCurveTo(x - w / 2, y + h / 2, x - w / 2, y + h / 2 - r);
    s.lineTo(x - w / 2, y - h / 2 + r);
    s.quadraticCurveTo(x - w / 2, y - h / 2, x - w / 2 + r, y - h / 2);
    return s;
}
const extruir = (forma: THREE.Shape, prof: number) => {
    const g = new THREE.ExtrudeGeometry(forma, { depth: prof, bevelEnabled: false, curveSegments: 8 });
    return en(g, 0, 0, -prof / 2);
};
// Cubo de aristas (para objetos 3D "virtuales" que flotan)
function cuboAristas(lado: number, x = 0, y = 0, z = 0, giro = 0.6) {
    const h = lado / 2;
    const v = [-h, h];
    const pts: THREE.Vector3[] = [];
    for (const a of v) for (const b of v) for (const c of v) pts.push(new THREE.Vector3(a, b, c));
    const e = new THREE.Euler(giro, giro, 0);
    pts.forEach((p) => p.applyEuler(e).add(new THREE.Vector3(x, y, z)));
    const aristas: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 8; i++)
        for (let j = i + 1; j < 8; j++) {
            const d = [0, 1, 2].filter((k) => ((i >> k) & 1) !== ((j >> k) & 1)).length;
            if (d === 1) aristas.push(barra(pts[i], pts[j], 0.06));
        }
    return aristas;
}

// Servicios: gafas de realidad virtual (visor, almohadilla y correa)
function gafasRV() {
    const visor = new THREE.BoxGeometry(3.8, 2.0, 1.0, 6, 3, 2);
    // Dos lentes marcadas en el frente: lo que hace reconocible al visor
    const lente = (x: number) => en(new THREE.TorusGeometry(0.62, 0.1, 6, 32), x, 0, 0.55);
    const almohadilla = en(new THREE.BoxGeometry(3.4, 1.7, 0.4), 0, 0, -0.7);
    const correa = new THREE.TorusGeometry(1.8, 0.16, 6, 48);
    correa.rotateX(Math.PI / 2);
    correa.scale(1.05, 1, 1.1);
    correa.translate(0, 0, -2.4);
    const g = unir([visor, lente(-0.95), lente(0.95), almohadilla, correa]);
    g.rotateX(0.35); // un poco desde arriba, para que se vea la correa
    return g;
}

// Experiencia: trayectoria en espiral que sube y se abre, con un hito por trabajo
function trayectoria(hitos = 5) {
    const puntos: THREE.Vector3[] = [];
    const vueltas = 2.2;
    for (let i = 0; i <= 80; i++) {
        const t = i / 80;
        const a = t * vueltas * Math.PI * 2;
        const r = 0.6 + t * 2.2;
        puntos.push(new THREE.Vector3(Math.cos(a) * r, -3 + t * 6, Math.sin(a) * r));
    }
    const curva = new THREE.CatmullRomCurve3(puntos);
    const tubo = new THREE.TubeGeometry(curva, 160, 0.09, 6);
    const marcas = Array.from({ length: hitos }, (_, i) => {
        const p = curva.getPointAt((i + 0.5) / hitos);
        return en(new THREE.SphereGeometry(0.3 + i * 0.05, 12, 8), p.x, p.y, p.z);
    });
    return unir([tubo, ...marcas]);
}

// Educación: birrete de graduación (tablero, copa y borla)
function birrete() {
    // Tablero cuadrado, girado como rombo y visto un poco desde arriba
    const tablero = new THREE.BoxGeometry(4.6, 0.14, 4.6, 8, 1, 8);
    tablero.rotateY(Math.PI / 4);
    tablero.translate(0, 0.6, 0);
    // Copa que se ajusta a la cabeza
    const copa = new THREE.CylinderGeometry(1.45, 1.6, 1.3, 40, 2, true);
    copa.translate(0, -0.1, 0);
    const fondo = new THREE.TorusGeometry(1.6, 0.07, 6, 48);
    fondo.rotateX(Math.PI / 2);
    fondo.translate(0, -0.75, 0);
    // Botón central y borla que cuelga por la esquina del lado del texto (no se corta en el borde)
    const boton = en(new THREE.SphereGeometry(0.18, 12, 8), 0, 0.75, 0);
    const esquina = new THREE.Vector3(-3.15, 0.68, 0);
    const cordon = [
        barra(new THREE.Vector3(0, 0.75, 0), esquina, 0.04),
        barra(esquina, new THREE.Vector3(-3.25, -0.9, 0.1), 0.04),
    ];
    const borla = new THREE.ConeGeometry(0.28, 0.9, 12, 1, true);
    borla.translate(-3.25, -1.3, 0.1);
    const g = unir([tablero, copa, fondo, boton, ...cordon, borla]);
    g.rotateY(0.55); // esquina de la borla hacia el frente: menos ancho en pantalla
    g.rotateX(0.35);
    g.scale(0.85, 0.85, 0.85); // es ancho y plano: un poco más pequeño para que no se corte al mecerse
    return g;
}

// Honores: trofeo (copa, asas, tallo y base)
function trofeo() {
    const perfil = [
        [0.0, 0.0], [1.6, 0.0], [1.6, 0.3], [1.1, 0.45], [1.0, 0.6], // base
        [0.25, 0.8], [0.22, 1.8], [0.5, 2.1], // tallo
        [1.4, 2.6], [1.85, 3.6], [2.0, 4.8], [1.9, 4.85], // copa
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const cuerpo = new THREE.LatheGeometry(perfil, 40);
    const asa = (lado: number) => {
        const g = new THREE.TorusGeometry(0.75, 0.12, 6, 24, Math.PI);
        g.rotateZ(lado > 0 ? -Math.PI / 2 : Math.PI / 2);
        return en(g, lado * 1.95, 3.7, 0);
    };
    return unir([cuerpo, asa(1), asa(-1)]);
}

// Proyectos: cuadrícula tipo bento (tarjetas de distintos tamaños)
function bento() {
    const tarjeta = (x: number, y: number, w: number, h: number) =>
        en(new THREE.BoxGeometry(w, h, 0.35), x + w / 2, y + h / 2, 0);
    const g = 0.25;
    return unir([
        tarjeta(0, 0, 3, 3),
        tarjeta(3 + g, 1.5 + g / 2, 2, 1.5 - g / 2),
        tarjeta(3 + g, 0, 2, 1.5 - g / 2),
        tarjeta(0, -1.5 - g, 1.5, 1.5),
        tarjeta(1.5 + g, -1.5 - g, 1.5 - g, 1.5),
        tarjeta(3 + g, -1.5 - g, 2, 1.5),
    ]);
}

// Contacto: avión de papel (mensaje enviado)
function avionPapel() {
    const nariz = [0, 0, 3];
    const v = (p: number[]) => p;
    // Triángulos: dos alas y la quilla doblada hacia abajo
    const tris = [
        // ala izquierda
        nariz, v([-2.6, 0.4, -2.4]), v([0, 0, -2.4]),
        // ala derecha
        nariz, v([0, 0, -2.4]), v([2.6, 0.4, -2.4]),
        // quilla izquierda
        nariz, v([0, 0, -2.4]), v([-0.15, -1.1, -2.4]),
        // quilla derecha
        nariz, v([0.15, -1.1, -2.4]), v([0, 0, -2.4]),
    ].flat();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(tris, 3));
    // inclinado con la nariz hacia arriba para que las alas se vean de frente al girar
    geo.rotateX(-0.9);
    return unir([geo]);
}


// --- Servicios: una figura por servicio ---

// Realidad aumentada: celular con un objeto 3D saliendo de la pantalla
function celularRA() {
    const cuerpo = extruir(rectRedondeado(2.2, 4.2, 0.35), 0.3);
    const marco = extruir(rectRedondeado(1.9, 3.7, 0.2), 0.05);
    en(marco, 0, 0, 0.2);
    const cubo = cuboAristas(1.3, 0, 0.4, 1.6);
    const rayos = [
        barra(new THREE.Vector3(-0.7, -0.4, 0.2), new THREE.Vector3(-0.45, -0.1, 1.2), 0.03),
        barra(new THREE.Vector3(0.7, -0.4, 0.2), new THREE.Vector3(0.45, -0.1, 1.2), 0.03),
    ];
    return unir([cuerpo, marco, ...cubo, ...rayos]);
}

// Realidad mixta: visor con un objeto virtual flotando delante
function visorRM() {
    const visor = extruir(rectRedondeado(3.4, 1.4, 0.6), 0.9);
    const lente = (x: number) => en(new THREE.TorusGeometry(0.5, 0.08, 6, 28), x, 0, 0.5);
    const correa = new THREE.TorusGeometry(1.6, 0.12, 6, 40);
    correa.rotateX(Math.PI / 2);
    correa.translate(0, 0, -1.8);
    const objeto = en(new THREE.IcosahedronGeometry(0.75, 0), 0, 2.0, 1.6);
    const orbita = new THREE.TorusGeometry(1.15, 0.04, 4, 48);
    orbita.rotateX(Math.PI / 2.4);
    orbita.translate(0, 2.0, 1.6);
    const g = unir([visor, lente(-0.8), lente(0.8), correa, objeto, orbita]);
    g.rotateX(0.4);
    return g;
}

// Web 3D: ventana de navegador con un objeto 3D dentro
function navegador3D() {
    const marcoForma = rectRedondeado(5.2, 3.6, 0.3);
    marcoForma.holes.push(rectRedondeado(4.8, 2.7, 0.1, 0, -0.3) as unknown as THREE.Path);
    const marco = extruir(marcoForma, 0.15);
    const puntos = [-2.2, -1.85, -1.5].map((x) => en(new THREE.CircleGeometry(0.11, 12), x, 1.45, 0.09));
    const barraDir = en(new THREE.BoxGeometry(2.4, 0.22, 0.05), 0.4, 1.45, 0.08);
    const toro = en(new THREE.TorusKnotGeometry(0.65, 0.18, 80, 8), 0, -0.3, 0.4);
    return unir([marco, ...puntos, barraDir, toro]);
}

// Desarrollo de videojuegos (Unity): control de videojuego
function control() {
    const f = new THREE.Shape();
    f.moveTo(-1.2, 1.0);
    f.lineTo(1.2, 1.0);
    f.bezierCurveTo(2.6, 1.1, 3.0, 0.2, 3.0, -0.6);
    f.bezierCurveTo(3.0, -1.6, 2.2, -2.0, 1.7, -1.5);
    f.lineTo(1.1, -0.8);
    f.lineTo(-1.1, -0.8);
    f.lineTo(-1.7, -1.5);
    f.bezierCurveTo(-2.2, -2.0, -3.0, -1.6, -3.0, -0.6);
    f.bezierCurveTo(-3.0, 0.2, -2.6, 1.1, -1.2, 1.0);
    const cuerpo = new THREE.ExtrudeGeometry(f, { depth: 0.6, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.15, bevelSegments: 2, curveSegments: 12 });
    en(cuerpo, 0, 0, -0.3);
    const cruz = [en(new THREE.BoxGeometry(0.9, 0.3, 0.2), -1.7, 0.05, 0.55), en(new THREE.BoxGeometry(0.3, 0.9, 0.2), -1.7, 0.05, 0.55)];
    const botones = [[1.7, 0.45], [1.7, -0.35], [1.3, 0.05], [2.1, 0.05]].map(([x, y]) => {
        const b = new THREE.CylinderGeometry(0.17, 0.17, 0.2, 14);
        b.rotateX(Math.PI / 2);
        return en(b, x, y, 0.55);
    });
    const palancas = [-0.7, 0.7].map((x) => en(new THREE.SphereGeometry(0.32, 12, 8), x, -0.45, 0.6));
    return unir([cuerpo, ...cruz, ...botones, ...palancas]);
}

// Unreal Engine: mundos realistas, un paisaje de montañas
function paisaje() {
    const g = new THREE.PlaneGeometry(7, 7, 70, 70);
    g.rotateX(-Math.PI / 2);
    const pos = g.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getZ(i);
        const d = Math.hypot(x, z) / 3.5;
        const h =
            Math.max(0, 1 - d) *
            (1.6 * Math.exp(-((x - 0.8) ** 2 + (z + 0.5) ** 2) / 1.6) +
                1.1 * Math.exp(-((x + 1.4) ** 2 + (z - 0.6) ** 2) / 1.0) +
                0.25 * Math.sin(x * 3.1) * Math.cos(z * 2.7));
        pos.setY(i, h * 2.2);
    }
    const u = unir([g]);
    u.rotateX(0.55); // visto desde arriba, como un mapa en relieve
    return u;
}

// Inteligencia artificial: red neuronal (capas de neuronas conectadas)
function redNeuronal() {
    const capas = [3, 5, 5, 2];
    const nodos: THREE.Vector3[][] = capas.map((n, i) =>
        Array.from({ length: n }, (_, j) => new THREE.Vector3((i - 1.5) * 2.2, (j - (n - 1) / 2) * 1.2, 0)),
    );
    const partes: THREE.BufferGeometry[] = [];
    nodos.flat().forEach((p) => partes.push(en(new THREE.SphereGeometry(0.32, 14, 10), p.x, p.y, p.z)));
    for (let i = 0; i < nodos.length - 1; i++)
        for (const a of nodos[i]) for (const b of nodos[i + 1]) partes.push(barra(a, b, 0.025));
    return unir(partes);
}

// Backend y APIs: servidores apilados con sus luces y una conexión a la nube
function servidores() {
    const partes: THREE.BufferGeometry[] = [];
    [-1.4, 0, 1.4].forEach((y) => {
        partes.push(en(new THREE.BoxGeometry(4, 1.1, 2.2), 0, y, 0));
        [-1.5, -1.2].forEach((x) => partes.push(en(new THREE.SphereGeometry(0.1, 8, 6), x, y, 1.15)));
        partes.push(en(new THREE.BoxGeometry(1.8, 0.12, 0.05), 0.6, y + 0.15, 1.12));
        partes.push(en(new THREE.BoxGeometry(1.8, 0.12, 0.05), 0.6, y - 0.15, 1.12));
    });
    partes.push(barra(new THREE.Vector3(0, 1.95, 0), new THREE.Vector3(0, 3.0, 0), 0.06));
    const nube = [[-0.5, 3.3, 0.5], [0.3, 3.5, 0.65], [0.9, 3.2, 0.45]].map(([x, y, r]) =>
        en(new THREE.SphereGeometry(r, 14, 10), x, y, 0),
    );
    return unir([...partes, ...nube]);
}

export function crearFiguras() {
    return {
        esfera: unir([new THREE.SphereGeometry(3, 32, 16)]),
        gafas: gafasRV(),
        trayectoria: trayectoria(5),
        birrete: birrete(),
        trofeo: trofeo(),
        bento: bento(),
        avion: avionPapel(),
        celular: celularRA(),
        visor: visorRM(),
        navegador: navegador3D(),
        control: control(),
        paisaje: paisaje(),
        red: redNeuronal(),
        servidores: servidores(),
    };
}
