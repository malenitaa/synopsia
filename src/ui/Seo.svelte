<script lang="ts">
  // The head of a page: what a search result and a shared link show. The canonical address drops
  // the query, so a page opened with a code or a username in it is indexed as the page itself.
  // Each language of a page is its own page to a search engine, and names the other.
  import { page } from '$app/state';
  import { inLocale, LOCALES, localeOf, withoutLocale } from './i18n/locale.ts';
  import { useI18n } from './i18n/i18n.svelte.ts';
  import { SHARE_IMAGE, SITE_URL, shareImage, siteJsonLd, websiteJsonLd } from './seo.ts';

  let { title, description }: { title: string; description: string } = $props();

  const i18n = useI18n();
  const OG_LOCALE = { en: 'en_US', es: 'es_AR' } as const;
  const locale = $derived(localeOf(page.url.pathname));
  const address = (l: (typeof LOCALES)[number]) => `${SITE_URL}${inLocale(page.url.pathname, l)}`;
  const url = $derived(address(locale));
  const isHome = $derived(withoutLocale(page.url.pathname) === '/');
  // JSON.stringify leaves "<" as it is; escaped, the data cannot close its script tag.
  const ldScript = (data: object) =>
    `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</` +
    'script>';
  const jsonLd = $derived(ldScript(siteJsonLd(locale)) + ldScript(websiteJsonLd(locale)));
  const image = $derived(shareImage(locale));
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={description} />
  <link rel="canonical" href={url} />
  {#each LOCALES as l}
    <link rel="alternate" hreflang={l} href={address(l)} />
  {/each}
  <link rel="alternate" hreflang="x-default" href={address('en')} />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="synopsia" />
  <meta property="og:locale" content={OG_LOCALE[locale]} />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={description} />
  <meta property="og:url" content={url} />
  <meta property="og:image" content={image} />
  <meta property="og:image:type" content="image/png" />
  <meta property="og:image:width" content={String(SHARE_IMAGE.width)} />
  <meta property="og:image:height" content={String(SHARE_IMAGE.height)} />
  <meta property="og:image:alt" content={i18n.t.share.imageAlt} />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:image" content={image} />
  <meta name="twitter:image:alt" content={i18n.t.share.imageAlt} />
  <meta name="twitter:title" content={title} />
  <meta name="twitter:description" content={description} />
  {#if isHome}
    {@html jsonLd}
  {/if}
</svelte:head>
