import { TECNOLOGIAS } from "./tecnologias";
import { EMPRESAS, type Empresa } from "./empresas";

export interface Proyecto {
  titulo: string;
  empresa?: Empresa;
  descripcion: string;
  descripcionExtensa?: string;
  imagen: string;
  imagenes?: string[];
  tecnologias: (typeof TECNOLOGIAS)[keyof typeof TECNOLOGIAS][];
  github?: string;
  demo?: string | null;
  esWebAR?: boolean;
  enlaceAR?: string;
  marcadorAR?: string;
  /** Varios marcadores: se muestran como galería en la vista de RA */
  marcadoresAR?: { nombre: string; imagen: string }[];
}

export const proyectos: Proyecto[] = [
    {
        titulo: "Videojuego WebGL",
        empresa: EMPRESAS.NEWRONA,
        descripcion: "Plataforma interactiva y gamificada en WebGL para fortalecer la atención al cliente con enfoque centrado en el usuario, DEI, manejo de crisis y medición NPS.",
        descripcionExtensa: "El principal reto fue optimizar una experiencia web con 5 niveles 3D para que funcionara de forma fluida en navegador, aprovechando WebGPU sin sacrificar calidad visual ni tiempos de carga. Esto exigió una estrategia cuidadosa de rendimiento, carga progresiva y control de recursos en cada escenario.\n\nTambién se trabajó en presentar gran volumen de información sin saturar al usuario, integrando una narrativa clara y un alto nivel de inclusión mediante narrador de textos para mejorar la accesibilidad. Además, se implementó el guardado seguro de datos en base de datos para trazabilidad de avance y medición de resultados.\n\nComo cierre, se desarrollaron paneles de administración para gestionar contenidos, consultar progreso por usuario y facilitar el seguimiento operativo del programa de formación.",
        imagen: "/Img/Proyectos/WGL_1.webp",
        imagenes: ["/Img/Proyectos/WGL_1.webp", "/Img/Proyectos/WGL_2.webp", "/Img/Proyectos/WGL_3.webp", "/Img/Proyectos/WGL_4.webp", "/Img/Proyectos/WGL_5.webp", "/Img/Proyectos/WGL_6.webp", "/Img/Proyectos/WGL_7.webp", "/Img/Proyectos/WGL_8.webp"],
        tecnologias: [TECNOLOGIAS.VITE, TECNOLOGIAS.WEBGL, TECNOLOGIAS.WEBGPU, TECNOLOGIAS.UNITY, TECNOLOGIAS.JAVASCRIPT, TECNOLOGIAS.C_SHARP, TECNOLOGIAS.FIREBASE, TECNOLOGIAS.GAMEDEV],
    },
    {
        titulo: "Realidad Aumentada Web - 11 Años de Newrona",
        empresa: EMPRESAS.NEWRONA,
        descripcion: "Experiencia de realidad aumentada para celebrar los 11 años de Newrona, destacando hitos y logros clave a lo largo de la historia de la empresa.",
        descripcionExtensa: "En RA Web, uno de los mayores retos fue optimizar assets de alta calidad para mantener fidelidad visual sin afectar el rendimiento en dispositivos y navegadores diversos. Se realizaron ajustes de peso, formatos y niveles de detalle para lograr tiempos de carga competitivos y una experiencia estable.\n\nOtro desafío clave fue el desarrollo y ajuste de shaders optimizados para web, buscando que el resultado final respetara el concepto visual desde la dirección creativa hasta la implementación técnica. El equilibrio entre estética, compatibilidad y performance fue determinante para alcanzar el resultado esperado.",
        imagen:"/Img/Proyectos/RA_1.webp",
        imagenes:["/Img/Proyectos/RA_1.webp", "/Img/Proyectos/RA_2.webp", "/Img/Proyectos/RA_3.webp", "/Img/Proyectos/RA_4.webp", "/Img/Proyectos/RA_5.webp", "/Img/Proyectos/RA_6.webp"],
        tecnologias: [TECNOLOGIAS.AR, TECNOLOGIAS.WEBXR ,TECNOLOGIAS.UNITY, TECNOLOGIAS.WEBGL, TECNOLOGIAS.WEBGPU, TECNOLOGIAS.JAVASCRIPT, TECNOLOGIAS.C_SHARP],
        esWebAR: true,
        enlaceAR: "https://newrona.net/tarjeta-navidad-newrona/",
        marcadorAR: "/Img/Proyectos/RA_M.webp",
    },
    {
        titulo: "Juego web educativo sobre territorio y catastro",
        empresa: EMPRESAS.NEWRONA,
        descripcion: "Juego web educativo para un programa de formación sobre catastro multipropósito: el jugador reconstruye un mapa de Colombia de 88 piezas en cuatro capas respondiendo situaciones de campo, enfrentando eventos y armando rompecabezas.",
        descripcionExtensa: "El recorrido avanza por cuatro capas del mapa (topográfica, hidrográfica, cultural y tipológica). En cada turno se presentan las piezas en juego y una situación de campo con reloj de 2 minutos, dos intentos y una ayuda que se compra; acertar incorpora las piezas al mapa y revela el saber de cada lugar. Una economía de frutos, eventos positivos y aportes obligatorios, rachas, rondas de recuperación, rompecabezas entre capas y rangos finales mantienen el reto equilibrado, mientras un personaje guía acompaña con voz, música y un recorrido guiado.\n\nLas reglas viven en un motor de juego puro en TypeScript (estado inmutable, acciones y semilla reproducible), separado de la interfaz hecha con Astro sin frameworks. Pruebas automatizadas simulan partidas completas con distintas estrategias para validar el balance, y la partida se guarda sola en el navegador para retomarla si se cierra.\n\nComo el juego se usa en lugares sin conexión, se entrega como un paquete offline: un lanzador ejecutable propio levanta un servidor local y abre el navegador, sin instalar nada.",
        imagen: "/Img/Proyectos/JWT_1.webp",
        imagenes: ["/Img/Proyectos/JWT_1.webp", "/Img/Proyectos/JWT_2.webp", "/Img/Proyectos/JWT_3.webp", "/Img/Proyectos/JWT_4.webp", "/Img/Proyectos/JWT_5.webp", "/Img/Proyectos/JWT_6.webp", "/Img/Proyectos/JWT_7.webp", "/Img/Proyectos/JWT_8.webp", "/Img/Proyectos/JWT_9.webp", "/Img/Proyectos/JWT_10.webp"],
        tecnologias: [TECNOLOGIAS.ASTRO, TECNOLOGIAS.TYPESCRIPT, TECNOLOGIAS.JAVASCRIPT, TECNOLOGIAS.HTML, TECNOLOGIAS.CSS, TECNOLOGIAS.GAMEDEV, TECNOLOGIAS.WEB],
    },
    {
        titulo: "Realidad aumentada para cartillas educativas impresas",
        empresa: EMPRESAS.NEWRONA,
        descripcion: "App móvil de realidad aumentada que da vida a las ilustraciones de una cartilla educativa: al escanear una página marcada, la app reproduce el video que la acompaña. Incluye la landing de descarga.",
        descripcionExtensa: "La app acompaña dos cartillas de un programa de formación, cada una con su propia línea de contenido para comunidades afrodescendientes e indígenas. Cuenta con 30 marcadores (16 y 14) reconocidos con Vuforia Image Targets; al detectar uno, la cámara se apaga y se reproduce a pantalla completa el video asociado, empaquetado dentro de la app.\n\nEl reto técnico fue un tracking estable y sin cierres inesperados: el control de Vuforia está centralizado, los cambios de estado se aplican fuera de los callbacks del motor, hay un tiempo de espera tras cada video y el último marcador queda bloqueado hasta que sale de cuadro para que no se reabra solo. La interfaz se construyó con UI Toolkit (UXML y USS a partir del diseño en Figma) con transiciones y colores por línea de contenido.\n\nSe desarrolló en Unity 6 con URP para Android (ARM64, IL2CPP), junto con una landing en Astro con imágenes optimizadas que explica cómo usar la app y enlaza a las tiendas.",
        imagen: "/Img/Proyectos/RAC_1.webp",
        imagenes: ["/Img/Proyectos/RAC_1.webp", "/Img/Proyectos/RAC_2.webp", "/Img/Proyectos/RAC_3.webp", "/Img/Proyectos/RAC_4.webp", "/Img/Proyectos/RAC_5.webp", "/Img/Proyectos/RAC_6.webp", "/Img/Proyectos/RAC_7.webp", "/Img/Proyectos/RAC_8.webp", "/Img/Proyectos/RAC_9.webp"],
        tecnologias: [TECNOLOGIAS.AR, TECNOLOGIAS.UNITY, TECNOLOGIAS.C_SHARP, TECNOLOGIAS.VUFORIA, TECNOLOGIAS.UI_TOOLKIT, TECNOLOGIAS.ASTRO],
    },
    {
        titulo: "Juego de memoria para tótem táctil en eventos",
        empresa: EMPRESAS.NEWRONA,
        descripcion: "Juego de memoria secuencial para pantallas táctiles verticales en ferias y eventos: el jugador repite una secuencia de logos que crece nivel a nivel y compite en un ranking en vivo compartido entre pantallas.",
        descripcionExtensa: "La experiencia está pensada para un tótem 9:16: registro con teclado en pantalla, instrucciones, nueve niveles donde la rueda de botones muestra una secuencia que hay que repetir con una sola vida, una infografía de cierre con el mensaje de la marca y la pantalla de resultados con podio y top 10. El puntaje combina aciertos, niveles y velocidad, con bono por completar el reto.\n\nSe desarrolló en Unity como build WebGL, con la lógica separada de la interfaz y cubierta por pruebas (secuencia, puntaje, ranking, teclado y un filtro que descarta los toques duplicados que generan los navegadores táctiles). La rueda de botones se genera por código a partir de una configuración, lo que permite cambiar marcas, colores y reglas sin tocar la escena.\n\nEl ranking vive en un backend propio en PHP y MySQL: el servidor valida los tiempos por nivel y recalcula el puntaje para evitar trampas, impide nombres repetidos y la fecha la pone el servidor. Si el evento se queda sin internet, cada pantalla guarda las partidas localmente y las envía cuando vuelve la conexión. Incluye un panel de administración web para consultar, exportar a CSV y depurar partidas.",
        imagen: "/Img/Proyectos/JMT_1.webp",
        imagenes: ["/Img/Proyectos/JMT_1.webp", "/Img/Proyectos/JMT_2.webp", "/Img/Proyectos/JMT_3.webp", "/Img/Proyectos/JMT_4.webp", "/Img/Proyectos/JMT_5.webp", "/Img/Proyectos/JMT_6.webp", "/Img/Proyectos/JMT_7.webp", "/Img/Proyectos/JMT_8.webp"],
        tecnologias: [TECNOLOGIAS.UNITY, TECNOLOGIAS.C_SHARP, TECNOLOGIAS.WEBGL, TECNOLOGIAS.PHP, TECNOLOGIAS.MYSQL, TECNOLOGIAS.GAMEDEV],
    },
    {
        titulo: "Simulador VR de entrenamiento en líneas de transmisión eléctrica",
        empresa: EMPRESAS.NEWRONA,
        descripcion: "Entrenamiento en realidad virtual para Meta Quest sobre operaciones en líneas de transmisión: montaje de torres, tendido de conductores y riesgos administrativos en la oficina, con evaluación por secciones conectada a la plataforma de formación.",
        descripcionExtensa: "El simulador parte de un hub donde el trabajador inicia sesión, hace un tutorial de controles (teletransporte, agarre, inspección) y elige módulo. En campo, prepara el equipo de protección, organiza perfiles y herramientas, sigue el plan de izaje con la grúa, sube a la torre para el amarre y el grapado, y cierra la jornada; en la oficina, inspecciona puestos de trabajo, fotografía riesgos y resuelve dilemas de convivencia.\n\nPara sostener cuatro módulos con decenas de pasos se diseñó un framework propio de tareas, narración y UI: cada paso es una tarea reutilizable (selección, orden, checklist, arrastrar y soltar, inspección, fotos, preguntas) con voces y subtítulos definidos como datos, lo que permitió migrar escena por escena desde managers monolíticos. El puntaje sigue el sistema del cliente (cuatro secciones de 25 puntos por módulo) y se reporta por API a la plataforma, que decide la aprobación; también se automatizó el Editor con scripts para cablear, auditar y probar cada escena.\n\nDesarrollado en Unity 6 con URP, OpenXR y XR Interaction Toolkit para Meta Quest, con optimización de iluminación, oclusión y LOD para mantener la tasa de cuadros en el visor.",
        imagen: "/Img/Proyectos/VRE_1.webp",
        imagenes: ["/Img/Proyectos/VRE_1.webp", "/Img/Proyectos/VRE_2.webp", "/Img/Proyectos/VRE_3.webp", "/Img/Proyectos/VRE_4.webp", "/Img/Proyectos/VRE_5.webp", "/Img/Proyectos/VRE_6.webp", "/Img/Proyectos/VRE_7.webp", "/Img/Proyectos/VRE_8.webp", "/Img/Proyectos/VRE_9.webp", "/Img/Proyectos/VRE_10.webp", "/Img/Proyectos/VRE_11.webp"],
        tecnologias: [TECNOLOGIAS.VR, TECNOLOGIAS.UNITY, TECNOLOGIAS.C_SHARP, TECNOLOGIAS.OPENXR, TECNOLOGIAS.XR_TOOLKIT, TECNOLOGIAS.META_QUEST, TECNOLOGIAS.API_REST],
    },
    {
        titulo: "App de realidad aumentada educativa sobre gestión del riesgo",
        empresa: EMPRESAS.NEWRONA,
        descripcion: "Experiencia educativa en tabletas para un recorrido de museo: el visitante escanea marcadores, abre maquetas 3D de regiones de Colombia sobre la mesa y, en equipo y por roles, resuelve retos sobre amenazas naturales y cómo reducir el riesgo.",
        descripcionExtensa: "El recorrido empieza con registro, avatar y un personaje guía que narra la historia; luego cada sala se activa al escanear su marcador y presenta una maqueta en estilo low poly (bosque seco del Caribe, litoral Pacífico…) con diálogos de personajes, preguntas y tres turnos de juego. Cada tableta asume un rol (líder, observador o solucionador) y su reto 3D en la maqueta: organizar la cadena de aviso, detectar señales de peligro o aplicar acciones para reducir el riesgo.\n\nUna sola maqueta alterna entre tres modos: interfaz 2D, plano 3D con cámaras predefinidas por línea de diálogo (con proyección descentrada para dejar espacio a la UI) y realidad aumentada anclada a la mesa, pausando la sesión de RA cuando no se usa para ahorrar batería. Los personajes tienen sincronía labial por visemas, gestos y voces, y los guiones se importan como datos.\n\nDesarrollado en Unity 6 con AR Foundation (ARCore y ARKit), URP e interfaz en UI Toolkit, con constructores de escena en el Editor para armar cada sala desde la misma base.",
        imagen: "/Img/Proyectos/RAR_1.webp",
        imagenes: ["/Img/Proyectos/RAR_1.webp", "/Img/Proyectos/RAR_2.webp", "/Img/Proyectos/RAR_3.webp", "/Img/Proyectos/RAR_4.webp", "/Img/Proyectos/RAR_5.webp", "/Img/Proyectos/RAR_6.webp", "/Img/Proyectos/RAR_7.webp", "/Img/Proyectos/RAR_8.webp", "/Img/Proyectos/RAR_9.webp", "/Img/Proyectos/RAR_10.webp", "/Img/Proyectos/RAR_11.webp", "/Img/Proyectos/RAR_12.webp", "/Img/Proyectos/RAR_13.webp"],
        tecnologias: [TECNOLOGIAS.AR, TECNOLOGIAS.UNITY, TECNOLOGIAS.C_SHARP, TECNOLOGIAS.AR_FOUNDATION, TECNOLOGIAS.UI_TOOLKIT, TECNOLOGIAS.GAMEDEV],
    },
    {
        titulo: "Realidad Virtual - El viajero",
        empresa: EMPRESAS.LIGHT_SKILLS_DOJO,
        descripcion: "Proyecto en progreso enfocado en llevar a 'El Viajero', icónico personaje interactivo de Sako Asko, hacia la Realidad Virtual mediante conceptos visuales y diseño inmersivo.",
        descripcionExtensa: "El Viajero VR es un proyecto en desarrollo que explora la transición del icónico personaje 'El Viajero', creado por el artista Sako Asko, al mundo de la realidad virtual. Su objetivo principal es traducir el lenguaje visual y la esencia simbólica del personaje en una experiencia profundamente inmersiva.\n\nEsta fase del desarrollo se centra fundamentalmente en el concepto visual de la experiencia. En ella se destaca el diseño de atmósferas adaptadas a entornos 3D, el estilo visual característico del artista, y las primeras exploraciones artísticas que sientan las bases sólidas para el futuro desarrollo interactivo del proyecto.",
        imagen:"/Img/Proyectos/VIA_2.webp",
        imagenes:["/Img/Proyectos/VIA_1.mp4", "/Img/Proyectos/VIA_2.webp", "/Img/Proyectos/VIA_3.webp", "/Img/Proyectos/VIA_4.mp4", "/Img/Proyectos/VIA_5.mp4", "/Img/Proyectos/VIA_6.mp4"],
        tecnologias: [TECNOLOGIAS.VR, TECNOLOGIAS.UNREAL_ENGINE, TECNOLOGIAS.BLENDER, TECNOLOGIAS.GAMEDEV],
    },
    {
        titulo: "Bestiario Local: realidad aumentada web en Chapinero",
        descripcion: "Experiencia web de realidad aumentada que convierte mitos, relatos y leyendas urbanas de Chapinero en 13 criaturas de collage: el visitante recorre el barrio, escanea las bestias instaladas con la cámara del celular, lee su historia y las guarda en un álbum personal.",
        descripcionExtensa: "Proyecto freelance desarrollado con un equipo de artistas y gestores culturales: las bestias nacen de collages de papel y de un texto escrito para cada una, y mi papel fue convertir esa propuesta en una experiencia digital que funcionara en la calle. No hay nada que instalar: desde el navegador del celular se abre la cámara, se apunta a la lámina y la bestia queda registrada al instante.\n\nEl reconocimiento de imágenes usa MindAR sobre A-Frame con un solo archivo de marcadores compilado para las 13 láminas, con una interfaz propia encima de la cámara (visor, estado, ayuda) en lugar de la que trae la librería. Cada hallazgo abre una ficha de archivo con revelado progresivo, historia, características y una lupa con zoom por pellizco y arrastre para ver el detalle del collage.\n\nEl álbum personal guarda el progreso con Firebase Authentication (correo o Google) y Firestore, con un panel de cierre al completar el recorrido. El sitio está hecho en Astro como páginas estáticas y mobile-first, con guía de uso y preguntas frecuentes, página del equipo, formulario de contacto con EmailJS y metadatos para compartir en redes.",
        imagen: "/Img/Proyectos/BES_1.webp",
        imagenes: ["/Img/Proyectos/BES_1.webp", "/Img/Proyectos/BES_2.webp", "/Img/Proyectos/BES_3.webp", "/Img/Proyectos/BES_4.webp", "/Img/Proyectos/BES_5.webp", "/Img/Proyectos/BES_6.webp"],
        tecnologias: [TECNOLOGIAS.AR, TECNOLOGIAS.MINDAR, TECNOLOGIAS.AFRAME, TECNOLOGIAS.ASTRO, TECNOLOGIAS.JAVASCRIPT, TECNOLOGIAS.FIREBASE, TECNOLOGIAS.WEB],
        demo: "https://bestiariolocal.com",
        esWebAR: true,
        enlaceAR: "https://bestiariolocal.com",
        marcadoresAR: [
            { nombre: "Trabajadores", imagen: "/Img/Proyectos/BES_M_1.webp" },
            { nombre: "Zona Rosa", imagen: "/Img/Proyectos/BES_M_2.webp" },
            { nombre: "Tráfico", imagen: "/Img/Proyectos/BES_M_3.webp" },
            { nombre: "Chapín", imagen: "/Img/Proyectos/BES_M_4.webp" },
            { nombre: "Shopping", imagen: "/Img/Proyectos/BES_M_5.webp" },
            { nombre: "Residuo", imagen: "/Img/Proyectos/BES_M_6.webp" },
            { nombre: "Desigualdad", imagen: "/Img/Proyectos/BES_M_7.webp" },
            { nombre: "Gastronómica", imagen: "/Img/Proyectos/BES_M_8.webp" },
            { nombre: "Arquitectura", imagen: "/Img/Proyectos/BES_M_9.webp" },
            { nombre: "Vida Nocturna", imagen: "/Img/Proyectos/BES_M_10.webp" },
            { nombre: "Ambulante", imagen: "/Img/Proyectos/BES_M_11.webp" },
            { nombre: "Diversa", imagen: "/Img/Proyectos/BES_M_12.webp" },
        ],
    },
    {
        titulo: "API Weather - Backend Serverless",
        descripcion: "API REST serverless en TypeScript sobre AWS Lambda y API Gateway que consulta el clima actual de cualquier ciudad en Open-Meteo y lo expone con un contrato propio, limpio y estable.",
        descripcionExtensa: "El endpoint GET /weather?city= resuelve la ciudad a coordenadas con el servicio de geocoding, consulta el clima actual y transforma la respuesta a un contrato propio, con códigos WMO traducidos a descripciones en español. El código sigue una arquitectura por capas (handler, servicio, cliente HTTP y dominio) en TypeScript estricto.\n\nEl foco estuvo en la robustez: validación de parámetros, timeouts hacia los servicios externos, manejo centralizado de errores con un formato único (400, 404, 502 y 500 sin exponer detalles internos), configuración validada por variables de entorno y logs JSON estructurados con requestId para trazabilidad.\n\nLa infraestructura está definida como código con Serverless Framework (Node.js 22 en arm64, empaquetado con esbuild) y se ejecuta en local con serverless-offline. Incluye 57 pruebas unitarias con Vitest (cobertura cercana al 97 %, sin llamadas de red) y un pipeline de GitHub Actions que corre lint con Biome, verificación de tipos, pruebas con cobertura y empaquetado en cada cambio.",
        imagen: "/Img/Proyectos/API_1.webp",
        imagenes: ["/Img/Proyectos/API_1.webp"],
        tecnologias: [TECNOLOGIAS.TYPESCRIPT, TECNOLOGIAS.NODEJS, TECNOLOGIAS.AWS_LAMBDA, TECNOLOGIAS.API_GATEWAY, TECNOLOGIAS.SERVERLESS, TECNOLOGIAS.API_REST, TECNOLOGIAS.VITEST, TECNOLOGIAS.GITHUB_ACTIONS],
        github: "https://github.com/festupinans/API_Weather",
    }
];