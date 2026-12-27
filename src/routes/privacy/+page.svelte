<script lang="ts">
  // Minimal privacy page. The design comes with the visual direction.
  import { useI18n } from '#ui/i18n/i18n.svelte.ts';
  import Seo from '#ui/Seo.svelte';

  const i18n = useI18n();
</script>

<Seo title={i18n.t.privacy.pageTitle} description={i18n.t.privacy.metaDescription} />

<article data-testid="privacy">
  <h1>{i18n.t.privacy.heading}</h1>
  <p>{i18n.t.privacy.intro}</p>

  <h2>{i18n.t.privacy.inBrowserHeading}</h2>
  <ul>
    {#each i18n.t.privacy.inBrowser as item (item)}
      <li>{item}</li>
    {/each}
  </ul>

  <h2>{i18n.t.privacy.toServerHeading}</h2>
  <ul>
    {#each i18n.t.privacy.toServer as item (item)}
      <li>{item}</li>
    {/each}
  </ul>

  <h2>{i18n.t.privacy.neverHeading}</h2>
  <ul>
    {#each i18n.t.privacy.never as item (item)}
      <li>{item}</li>
    {/each}
  </ul>

  <h2>{i18n.t.privacy.codeHeading}</h2>
  <p>{i18n.t.privacy.code}</p>

  <h2>{i18n.t.privacy.linksHeading}</h2>
  <p data-testid="links-out">{i18n.t.privacy.links}</p>

  <h2>{i18n.t.privacy.hostHeading}</h2>
  <p>{i18n.t.privacy.host}</p>

  <h2>{i18n.t.privacy.dataHeading}</h2>
  <p>{i18n.t.privacy.data}</p>
</article>
