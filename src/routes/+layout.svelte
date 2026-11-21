<script lang="ts">
  import '@fontsource/league-gothic/latin-400.css';
  import '@fontsource/ibm-plex-mono/latin-400.css';
  import '@fontsource/ibm-plex-mono/latin-500.css';
  import '@fontsource/ibm-plex-mono/latin-700.css';
  import '#ui/styles/base.css';
  import { useI18n } from '#ui/i18n/i18n.svelte.ts';

  let { children } = $props();

  const i18n = useI18n();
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
</header>

<main>
  {@render children()}
</main>

<footer class="site-footer">
  <p>{i18n.t.footer.notAffiliated}</p>
  <a href="/privacy">{i18n.t.footer.privacy}</a>
</footer>
