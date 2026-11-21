<script lang="ts">
  import '@fontsource/league-gothic/latin-400.css';
  import '@fontsource/ibm-plex-mono/latin-400.css';
  import '@fontsource/ibm-plex-mono/latin-500.css';
  import '@fontsource/ibm-plex-mono/latin-700.css';
  import '#ui/styles/base.css';
  import { untrack } from 'svelte';
  import { provideI18n } from '#ui/i18n/i18n.svelte.ts';
  import { LOCALE_COOKIE, LOCALES, type Locale } from '#ui/i18n/locale.ts';

  let { data, children } = $props();

  // The server already picked the language of this visit; from here on the switch owns it.
  const i18n = provideI18n(untrack(() => data.locale));

  function choose(locale: Locale) {
    i18n.locale = locale;
    document.documentElement.lang = locale;
    // Remembers the choice for a year. It is the only thing synopsia stores in the browser.
    document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
  }
</script>

<header class="site-header">
  <a class="wordmark" href="/" translate="no">synopsia</a>
  <nav aria-label={i18n.t.nav.label}>
    <a href="/import">{i18n.t.nav.import}</a>
    <a href="/dice">{i18n.t.nav.dice}</a>
    <a href="/compare">{i18n.t.nav.compare}</a>
    <a href="/code">{i18n.t.nav.code}</a>
    <a href="/group">{i18n.t.nav.group}</a>
    <a href="/recommendations">{i18n.t.nav.recommendations}</a>
    <a href="/similar">{i18n.t.nav.similar}</a>
  </nav>
  <div class="languages" role="group" aria-label={i18n.t.language.label}>
    {#each LOCALES as locale (locale)}
      <button
        type="button"
        lang={locale}
        aria-pressed={i18n.locale === locale}
        onclick={() => choose(locale)}
      >
        {locale.toUpperCase()}
      </button>
    {/each}
  </div>
</header>

<main>
  {@render children()}
</main>

<footer class="site-footer">
  <p>{i18n.t.footer.notAffiliated}</p>
  <a href="/privacy">{i18n.t.footer.privacy}</a>
</footer>
