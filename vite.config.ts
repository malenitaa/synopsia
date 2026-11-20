import node from '@sveltejs/adapter-node';
import vercel from '@sveltejs/adapter-vercel';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

// The site runs on Vercel, which sets VERCEL while it builds. Anywhere else the build is a plain
// Node server (`node build`), for the tests and for anyone who runs the image themselves.
const adapter = process.env.VERCEL ? vercel() : node();

export default defineConfig({
  plugins: [sveltekit({ adapter })],
  test: {
    include: ['test/**/*.test.ts'],
    environment: 'node',
  },
});
