// @ts-check
import { defineConfig } from 'astro/config';

import netlify from '@astrojs/netlify';

// https://astro.build/config
export default defineConfig({
    // Páginas estáticas (HTML generado en el build). Las rutas con `prerender = false`
    // (src/pages/api/*) siguen funcionando bajo demanda con el adaptador de Netlify.
    output: 'static',
    adapter: netlify()
});