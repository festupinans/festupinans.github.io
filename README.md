# Portafolio de Francisco Estupiñán

Sitio personal de Francisco Estupiñán, desarrollador XR: https://pachodev.netlify.app

Hecho con [Astro](https://astro.build) y desplegado en Netlify. El fondo de partículas usa Three.js.

## Comandos

```sh
npm install      # instalar dependencias
npm run dev      # servidor local en http://localhost:4321
npm run build    # build de producción en dist/
npm run preview  # previsualizar el build
```

## Estructura

- `src/pages/index.astro`: página principal (Sobre mí, Servicios, Experiencia, Educación, Honores, Proyectos, Contacto).
- `src/pages/cv.astro`: versión web del CV.
- `src/components/`: una sección por componente (Astro + estilos + script).
- `src/data/`: contenido editable (proyectos, experiencia, educación, honores, tecnologías, redes).
- `src/scripts/`: lógica del fondo de partículas, carruseles móviles y panel bento (solo en `npm run dev`).
- `public/Img/Proyectos/`: imágenes de proyectos. Las animaciones van como `.mp4` + `.webm` + póster `.webp` con el mismo nombre.

## Variables de entorno

| Variable | Uso |
|---|---|
| `PUBLIC_WEB3FORMS_ACCESS_KEY` | Formulario de contacto (Web3Forms). Sin ella el formulario no envía. |
| `OPENROUTER_API_KEY` o `IA_API_KEY` | Chat con IA (`/api/ai-chat`, hoy desactivado). |
