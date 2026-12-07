import node from '@sveltejs/adapter-node';
import vercel from '@sveltejs/adapter-vercel';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

// The site runs on Vercel, which sets VERCEL while it builds. Anywhere else the build is a plain
// Node server (`node build`), for the tests and for anyone who runs the image themselves.
const adapter = process.env.VERCEL ? vercel() : node();

export default defineConfig({
  plugins: [
    sveltekit({
      adapter,
      // Everything the site loads comes from its own origin: posters and photos go through our
      // server, and nothing is embedded from elsewhere. Styles allow inline because Svelte
      // writes style attributes; scripts do not, and SvelteKit's own get a nonce.
      csp: {
        mode: 'auto',
        directives: {
          'default-src': ['self'],
          'script-src': ['self'],
          'style-src': ['self', 'unsafe-inline'],
          'img-src': ['self', 'data:'],
          'connect-src': ['self'],
          'object-src': ['none'],
          'base-uri': ['self'],
          'form-action': ['self'],
          'frame-ancestors': ['none'],
        },
      },
    }),
  ],
  test: {
    include: ['test/**/*.test.ts'],
    environment: 'node',
  },
});
