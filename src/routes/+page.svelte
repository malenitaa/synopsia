<script lang="ts">
  // The landing: a stack of tickets, one per tool, with the line of the one on top; then what
  // the site is, how to start and what each tool does.
  import '#ui/styles/home.css';
  import { useI18n } from '#ui/i18n/i18n.svelte.ts';

  const i18n = useI18n();
  // Each tool keeps its colour, whether its ticket peeks from the stack or is on top.
  const TOOLS = [
    ['dice', '/dice', '#ffd23f'],
    ['compare', '/compare', '#fff3d6'],
    ['code', '/code', '#8fe3b4'],
    ['group', '/group', '#ff9ec4'],
    ['recommendations', '/recommendations', '#c3d2ff'],
    ['similar', '/similar', '#ff4a2b'],
  ] as const;
  type Tool = (typeof TOOLS)[number][0];

  let front = $state<Tool>('compare');
  // The stub also tears under the mouse, in the styles; this is for a tap or the keyboard.
  let torn = $state(false);

  const top = $derived(TOOLS.find(([tool]) => tool === front) ?? TOOLS[1]);
  const ticket = $derived(i18n.t.home.tickets[front]);
  const behind = $derived(TOOLS.filter(([tool]) => tool !== front));

  function pick(tool: Tool) {
    front = tool;
    torn = false;
  }
</script>

<svelte:head>
  <title>synopsia</title>
</svelte:head>

<article class="home" data-testid="home">
  <div class="hero">
    <div class="pitch">
      <h1>{ticket.line1}<br /><span>{ticket.line2}</span></h1>
      <p class="tagline">{i18n.t.home.tagline}</p>
      <p class="hint">{i18n.t.home.ticket.hint}</p>
    </div>

    <div class="stack" data-testid="tickets" role="group" aria-label={i18n.t.home.ticket.stackLabel}>
      {#each behind as [tool, , colour], slot (tool)}
        <button class="peek" type="button" style:--c={colour} style:--slot={slot}
          style:--lean={slot % 2} onclick={() => pick(tool)}>
          <span>{i18n.t.nav[tool]}</span>
          <small>{i18n.t.home.tickets[tool].admit}</small>
        </button>
      {/each}

      <div class="front" class:torn data-testid="front" style:--c={top[2]}>
        <div class="body">
          <i class="holes" aria-hidden="true"></i>
          <p class="row"><span>{ticket.admit}</span><span>{i18n.t.home.ticket.club}</span></p>
          <p class="name" class:long={i18n.t.nav[front].split(' ').some((word) => word.length > 10)}>
            {i18n.t.nav[front]}
          </p>
          <p class="seats">
            <span><small>{i18n.t.home.ticket.bring}</small>{ticket.bring}</span>
            <span><small>{i18n.t.home.ticket.get}</small>{ticket.get}</span>
          </p>
          <i class="barcode" aria-hidden="true"></i>
        </div>

        <div class="end">
          <div class="under">
            <span class="label">{ticket.revealLabel}</span>
            <b>{ticket.revealBig}</b>
            <span>{ticket.revealSmall}</span>
            <a href={top[1]}>{i18n.t.home.ticket.open} <span aria-hidden="true">&rarr;</span></a>
          </div>
          <button class="stub" type="button" onclick={() => (torn = true)}>
            <span class="label">{i18n.t.home.ticket.stub}</span>
            <b>{i18n.t.home.ticket.tear}</b>
            <span class="arrow" aria-hidden="true">&rarr;</span>
          </button>
        </div>
      </div>
    </div>
  </div>

  <p class="band" aria-hidden="true">
    <span>
      {#each [0, 1, 2, 3] as turn (turn)}
        <b>{i18n.t.home.band[0]}</b>
        <b>{i18n.t.home.band[1]}</b>
        <b>{i18n.t.home.band[2]}</b>
      {/each}
    </span>
  </p>

  <div class="about">
    <div class="intro">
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
