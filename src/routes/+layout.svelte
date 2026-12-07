<script lang="ts">
  import '@fontsource/alfa-slab-one/latin-400.css';
  import '@fontsource/dm-mono/latin-400.css';
  import '@fontsource/dm-mono/latin-500.css';
  import '#ui/styles/base.css';
  import { page } from '$app/state';
  import { useI18n } from '#ui/i18n/i18n.svelte.ts';
  import Sticker from '#ui/Sticker.svelte';

  let { children } = $props();

  const i18n = useI18n();
  // The home page has its tickets and the privacy page stays plain.
  const STICKERS: Record<string, 'die' | 'star' | 'clapper'> = {
    '/import': 'clapper',
    '/dice': 'die',
    '/compare': 'star',
    '/code': 'clapper',
    '/group': 'star',
    '/recommendations': 'star',
    '/similar': 'clapper',
  };
  const sticker = $derived(STICKERS[page.route.id ?? '']);
</script>

<header class="site-header">
  <a class="wordmark" href="/" translate="no">synopsia</a>
  <!-- On the home page the tools are its tickets: a phone keeps only the way in, and a wide
       screen has room to list them too, so none is a scroll away. -->
  <nav aria-label={i18n.t.nav.label} class:on-home={page.route.id === '/'}>
    <a href="/import">{i18n.t.nav.import}</a>
    <a href="/dice">{i18n.t.nav.dice}</a>
    <a href="/compare">{i18n.t.nav.compare}</a>
    <a href="/code">{i18n.t.nav.code}</a>
    <a href="/group">{i18n.t.nav.group}</a>
    <a href="/recommendations">{i18n.t.nav.recommendations}</a>
    <a href="/similar">{i18n.t.nav.similar}</a>
    <a href="/showtimes">{i18n.t.nav.showtimes}</a>
  </nav>
</header>

<main>
  {#if sticker}<Sticker kind={sticker} />{/if}
  {@render children()}
</main>

<footer class="site-footer">
  <p>{i18n.t.footer.notAffiliated}</p>
  <a href="/privacy">{i18n.t.footer.privacy}</a>
</footer>
