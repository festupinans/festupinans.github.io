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
    const correaArriba = new THREE.TorusGeometry(1.5, 0.13, 6, 32, Math.PI);
    correaArriba.rotateY(Math.PI / 2);
    correaArriba.translate(0, 1.0, -2.2);
    return unir([visor, lente(-0.95), lente(0.95), almohadilla, correa, correaArriba]);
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

// Educación: capas que se apilan, de los fundamentos (base ancha) hacia arriba
function capas() {
    return unir([
        en(new THREE.BoxGeometry(4.6, 0.55, 4.6), 0, -1.5, 0),
        en(new THREE.BoxGeometry(3.4, 0.55, 3.4), 0, -0.4, 0),
        en(new THREE.BoxGeometry(2.2, 0.55, 2.2), 0, 0.7, 0),
        en(new THREE.BoxGeometry(1.0, 0.55, 1.0), 0, 1.8, 0),
    ]);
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

export function crearFiguras() {
    return {
        esfera: unir([new THREE.SphereGeometry(3, 32, 16)]),
        gafas: gafasRV(),
        trayectoria: trayectoria(5),
        capas: capas(),
        trofeo: trofeo(),
        bento: bento(),
        avion: avionPapel(),
        nudo: unir([new THREE.TorusKnotGeometry(1.5, 0.4, 100, 16)]),
        icosaedro: unir([new THREE.IcosahedronGeometry(3)]),
    };
}
