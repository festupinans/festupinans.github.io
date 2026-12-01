# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Astro 6 portfolio site for Francisco Estupiñán — XR developer. Pages are prerendered (`output: 'static'`); routes with `prerender = false` (`src/pages/api/*`) run on demand through `@astrojs/netlify`. Deployed by Netlify from `main`.

## Commands

```sh
npm run dev      # dev server at localhost:4321
npm run build    # production build → dist/
npm run preview  # preview production build
npm run astro -- --help  # CLI tools (add, check, etc.)
```

## Architecture

### Page Structure
- `src/layouts/Layout.astro` — root HTML shell. Global styles, fonts (Inter), scrollbar, selection colors (accent: `#ff3914`).
- `src/pages/index.astro` — single page composition. Imports all sections in order (SobreMi → Servicios → Experiencia → Educacion → Honores → Proyectos → Contacto). `ThreeScene` renders fixed background behind all content. `AiAgent` is commented out.

### Section Components
Each lives in `src/components/` and is self-contained (Astro + scoped styles + inline `<script>`).

### 3D Background (`ThreeScene.astro` + `src/scripts/particulas.ts`)
- `ThreeScene.astro` dynamically imports `particulas.ts` once the page is idle
- Three.js `Points` particle systems sampled from 10 geometries (+ `/models/Susan.glb`) via `MeshSurfaceSampler`
- All per-particle motion (explode/reassemble, wave morph, mouse repulsion) runs in the vertex shader; the CPU only updates uniforms
- The shape changes with the visible section; clicking the background explodes it into the next shape
- Post-processing: `UnrealBloomPass` via `EffectComposer` (lower resolution on mobile)

### Projects (`Proyectos.astro`)
- Bento grid; order/size/cover come from `src/data/bento-config.json`, edited with a panel that only exists in `npm run dev` (saved through `/api/bento-config`)
- Gallery entries ending in `.mp4` render as muted looping video (needs sibling `.webm` and `.webp` poster); they only play while visible in an open modal

### AI Agent (currently disabled/commented)
- `AiAgent.astro` — grid layout: `AiCore3D` (left) + `AiChat` (right)
- `AiCore3D.astro` — 3D orb/animation
- `AiChat.astro` — chat UI (React/Preact or vanilla)
- `aiSpeech.ts` — Web Speech API wrappers: `createSpeechRecognition`, `createSpeechSynth`
- `src/pages/api/ai-chat.ts` — API endpoint (SSR, no prerender). Proxies to OpenRouter. Requires `OPENROUTER_API_KEY` or `IA_API_KEY` env var.

### Data Layer
- `src/data/` — `.ts` files exporting typed data: `experiencias.ts`, `educacion.ts`, `honores.ts`, `empresas.ts`, `tecnologias.ts`, `redes.ts`, `proyectos.ts`, `bento.ts`
- `src/data/ai-knowledge.txt` — system prompt for AI chat (loaded as raw asset)

### Analytics (`GoogleAnalytics.astro` + `CookieConsent.astro`)
- GA4 (`G-4HW8D4ZK64`) with Consent Mode v2: everything denied by default; the banner stores the choice in `localStorage` (`cookie-consent`) and only grants `analytics_storage`
- Both layouts include them; any element with `data-cookie-settings` reopens the banner (footer link in Contacto)

### NavBar (`NavBar.astro`)
- Fixed header, backdrop blur
- Scroll spy → `active` class on nav links
- Mobile: hamburger → slide-in drawer with overlay
- Smooth scroll to sections (offset: 70px for navbar height)

## Env Variables

| Variable | Description |
|---|---|
| `OPENROUTER_API_KEY` | API key for AI chat endpoint |
| `IA_API_KEY` | Alias for the same |
| `PUBLIC_WEB3FORMS_ACCESS_KEY` | Web3Forms key for the contact form |

## Deployment

Netlify builds `main` (`npm run build`, output in `dist/`). There is no GitHub Actions workflow.
