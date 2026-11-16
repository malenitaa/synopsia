// Global SvelteKit types. See https://svelte.dev/docs/kit/types#app.d.ts
import type { Locale } from '#ui/i18n/locale.ts';

declare global {
  namespace App {
    interface Locals {
      locale: Locale;
    }
  }
}
