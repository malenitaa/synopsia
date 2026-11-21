<script lang="ts">
  // The landing: a collage with an example of what the tools give, then what the site is, how
  // to start and what each tool does.
  import '#ui/styles/home.css';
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
  // An example, not anyone's result. Film titles are data and are not translated.
  const LOVED = [
    ['Yojimbo (1961)', '5 · 4.5'],
    ['Rashomon (1950)', '4.5 · 5'],
    ['Ran (1985)', '4 · 4.5'],
  ] as const;
  const NEXT = [
    ['Harakiri (1962)', '4.5★'],
    ['Come and See (1985)', '4.4★'],
    ['High and Low (1963)', '4.3★'],
  ] as const;
</script>

<svelte:head>
  <title>synopsia</title>
</svelte:head>

<article class="home" data-testid="home">
  <div class="hero">
    <div class="stage">
      <p class="number">
        <b>67<small>%</small></b>
        <span>{i18n.t.home.example.among}</span>
        <i>{i18n.t.home.example.label}</i>
      </p>
    </div>

    <h1 class="giant">
      {#each i18n.t.home.giant as word (word)}
        <span data-echo={word}>{word}</span>
      {/each}
    </h1>

    <div class="receipts">
      <div class="receipt">
        <h2>{i18n.t.home.example.loved}</h2>
        <ol>
          {#each LOVED as [film, ratings] (film)}
            <li><span translate="no">{film}</span><b>{ratings}</b></li>
          {/each}
        </ol>
        <div class="bars"></div>
      </div>
      <div class="receipt">
        <h2>{i18n.t.home.example.next}</h2>
        <ol>
          {#each NEXT as [film, stars] (film)}
            <li><span translate="no">{film}</span><b>{stars}</b></li>
          {/each}
        </ol>
      </div>
    </div>

    <svg class="star" viewBox="0 0 40 40" aria-hidden="true">
      <path
        d="M20 0l3.6 12.4L36 8l-8.4 9.6L40 20l-12.4 2.4L36 32l-12.4-4.4L20 40l-3.6-12.4L4 32l8.4-9.6L0 20l12.4-2.4L4 8l12.4 4.4z"
      />
    </svg>

    <p class="band" aria-hidden="true">
      {#each [0, 1, 2] as turn (turn)}
        <span translate="no">synopsia</span>
        <span class="small">{i18n.t.home.band[1]}</span>
        <span>{i18n.t.home.band[0]}</span>
        <span class="small">{i18n.t.home.band[2]}</span>
      {/each}
    </p>
  </div>

  <div class="about">
    <div class="intro">
      <p class="tagline">{i18n.t.home.tagline}</p>
      <p>{i18n.t.home.intro}</p>
    </div>

    <div>
      <h2>{i18n.t.home.startHeading}</h2>
      <ol class="steps" data-testid="steps">
        {#each i18n.t.home.steps as step (step)}
          <li>{step}</li>
        {/each}
      </ol>
      <a class="start" href="/import">{i18n.t.nav.import}</a>
    </div>

    <div>
      <h2>{i18n.t.home.toolsHeading}</h2>
      <ul class="tools" data-testid="tools">
        {#each TOOLS as [tool, href] (tool)}
          <li><a {href}>{i18n.t.nav[tool]}</a> {i18n.t.home.tools[tool]}</li>
        {/each}
      </ul>
    </div>
  </div>
</article>
