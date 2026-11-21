<script lang="ts">
  // Minimal home page: what the site is, how to start and what each tool does. The design
  // comes with the visual direction.
  import { useI18n } from '#ui/i18n/i18n.svelte.ts';

  const i18n = useI18n();
  const TOOLS = [
    ['dice', '/dice'],
    ['compare', '/compare'],
    ['code', '/code'],
    ['group', '/group'],
    ['recommendations', '/recommendations'],
    ['similar', '/similar'],
  ] as const;
</script>

<svelte:head>
  <title>synopsia</title>
</svelte:head>

<article data-testid="home">
  <h1 translate="no">synopsia</h1>
  <p>{i18n.t.home.tagline}</p>
  <p>{i18n.t.home.intro}</p>

  <h2>{i18n.t.home.startHeading}</h2>
  <ol data-testid="steps">
    {#each i18n.t.home.steps as step (step)}
      <li>{step}</li>
    {/each}
  </ol>
  <a href="/import">{i18n.t.nav.import}</a>

  <h2>{i18n.t.home.toolsHeading}</h2>
  <ul data-testid="tools">
    {#each TOOLS as [tool, href] (tool)}
      <li><a {href}>{i18n.t.nav[tool]}</a>: {i18n.t.home.tools[tool]}</li>
    {/each}
  </ul>
</article>
