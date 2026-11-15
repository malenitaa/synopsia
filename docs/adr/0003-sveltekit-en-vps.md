# ADR-0003 · SvelteKit con adaptador Node, en un VPS propio

**Fecha:** 15/11/2026 · **Estado:** aceptado · **Autora:** malenitaa

## Contexto

Desde la etapa 1 hace falta algo de servidor, aunque no guarde nada: la clave de TMDB no puede
ir en el navegador y el perfil público de Letterboxd no se puede leer desde otra página por
CORS. La web tiene que cargar rápido en un celular de gama media y armar la imagen para
historias. En la etapa 3 aparece una base de datos.

## Decisión

**SvelteKit con `@sveltejs/adapter-node`, en un contenedor detrás de Caddy en un VPS propio,
con Docker Compose.**

- Las páginas y los endpoints sin estado (`/api/catalogo`, `/api/letterboxd`) viven en la
  misma app.
- El caché de TMDB va en memoria o en disco del contenedor, nunca más de 6 meses (términos de
  TMDB).
- La base de la etapa 3 se suma al mismo `compose.yml`.

## Alternativas consideradas

| Alternativa                       | Por qué no                                                                                                                    |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Next.js                           | Más JavaScript en el celular y más magia de caché; pensado para Vercel                                                        |
| Astro con islas                   | Muy bueno para contenido; acá casi toda la página es interactiva                                                              |
| Vite SPA + servidor aparte (Hono) | Dos apps para deployar y dos lugares para el ruteo                                                                            |
| Cloudflare Pages + Workers        | Gratis y aguanta picos, pero la etapa 3 necesita otra base y otro proveedor; se deja la puerta abierta cambiando de adaptador |

## Consecuencias

- Svelte 5 es más nuevo que React y los agentes a veces mezclan sintaxis de Svelte 4.
  `svelte-check` corre en la CI y corta el PR.
- Cambiar a Cloudflare es cambiar el adaptador, no el dominio.
- El deploy lo arma el agente `devops`; hasta entonces `scripts/deploy.sh` no hace nada.

## Cómo se verifica

`npm run build` genera `build/` y `node build` levanta la app en el puerto de `PORT`.
