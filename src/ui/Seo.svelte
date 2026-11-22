<script lang="ts">
  // The head of a page: what a search result and a shared link show. The canonical address drops
  // the query, so a page opened with a code or a username in it is indexed as the page itself.
  import { page } from '$app/state';
  import { SITE_URL, siteJsonLd } from './seo.ts';

  let { title, description }: { title: string; description: string } = $props();

  const url = $derived(`${SITE_URL}${page.url.pathname}`);
  const isHome = $derived(page.url.pathname === '/');
  // JSON.stringify leaves "<" as it is; escaped, the data cannot close its script tag.
  const jsonLd = `<script type="application/ld+json">${JSON.stringify(siteJsonLd()).replaceAll('<', '\\u003c')}</` + 'script>';
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={description} />
  <link rel="canonical" href={url} />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="synopsia" />
  <meta property="og:locale" content="en_US" />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={description} />
  <meta property="og:url" content={url} />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content={title} />
  <meta name="twitter:description" content={description} />
  {#if isHome}
    {@html jsonLd}
  {/if}
</svelte:head>
