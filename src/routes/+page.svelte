<script lang="ts">
  // The landing: a stack of tickets, one per tool, with the line of the one on top; then what
  // the site is, how to start and what each tool does.
  import '#ui/styles/home.css';
  import { useI18n } from '#ui/i18n/i18n.svelte.ts';
  import Seo from '#ui/Seo.svelte';

  const i18n = useI18n();
  // Each tool keeps its colour, whether its ticket peeks from the stack or is on top.
  const TOOLS = [
    ['dice', '/dice', '#ffd23f'],
    ['compare', '/compare', '#fff3d6'],
    ['code', '/code', '#8fe3b4'],
    ['group', '/group', '#ff9ec4'],
    ['recommendations', '/recommendations', '#c3d2ff'],
    ['similar', '/similar', '#ff4a2b'],
    ['showtimes', '/showtimes', '#ffb057'],
  ] as const;
  type Tool = (typeof TOOLS)[number][0];

  let front = $state<Tool>('compare');
  // Where the torn stub lies, in pixels from its place on the ticket, and how it is turned if
  // not by how far it went. Null while it is on.
  let fallen = $state<{ x: number; y: number; turn?: number } | null>(null);
  let dragging = $state(false);
  const torn = $derived(fallen !== null && !dragging);

  // The stack is tilted, so a move of the pointer is turned back by the same angle.
  const TILT = (3 * Math.PI) / 180;
  // Pulled less than this share of the stack's width, the stub goes back on.
  const TEAR_AT = 0.08;
  let grab: { x: number; y: number; from: { x: number; y: number }; moved: boolean } | null = null;
  // A drag ends with a click on the same button: that click is not a press.
  let dragged = false;

  const stackWidth = (stub: HTMLElement) => stub.closest<HTMLElement>('.stack')?.clientWidth ?? 0;

  function press(event: MouseEvent & { currentTarget: HTMLElement }) {
    if (dragged) {
      dragged = false;
      return;
    }
    const width = stackWidth(event.currentTarget);
    // On a narrow screen there is no room beside the ticket: the stub lies on its side under
    // it, so it uncovers what it hid and takes little of the page below.
    const stub = event.currentTarget;
    fallen = fallen
      ? null
      : width < 480
        ? { x: -0.36 * width, y: stub.offsetHeight + stub.offsetWidth + 0.03 * width, turn: -86 }
        : { x: 0.15 * width, y: 0.43 * width };
  }

  function grabStub(event: PointerEvent & { currentTarget: HTMLElement }) {
    // Only a mouse pulls the stub off; a finger taps it, and a drag scrolls the page.
    if (event.button !== 0 || event.pointerType !== 'mouse') return;
    event.currentTarget.setPointerCapture(event.pointerId);
    grab = { x: event.clientX, y: event.clientY, from: fallen ?? { x: 0, y: 0 }, moved: false };
  }

  function pullStub(event: PointerEvent) {
    if (!grab) return;
    const dx = event.clientX - grab.x;
    const dy = event.clientY - grab.y;
    if (!grab.moved && Math.hypot(dx, dy) < 5) return;
    grab.moved = true;
    dragging = true;
    fallen = {
      x: grab.from.x + dx * Math.cos(TILT) - dy * Math.sin(TILT),
      y: grab.from.y + dx * Math.sin(TILT) + dy * Math.cos(TILT),
    };
  }

  function dropStub(event: PointerEvent & { currentTarget: HTMLElement }) {
    if (!grab) return;
    if (grab.moved && fallen) {
      dragged = true;
      const far = Math.hypot(fallen.x, fallen.y) > TEAR_AT * stackWidth(event.currentTarget);
      if (!far) fallen = null;
    }
    grab = null;
    dragging = false;
  }

  const top = $derived(TOOLS.find(([tool]) => tool === front) ?? TOOLS[1]);
  const ticket = $derived(i18n.t.home.tickets[front]);
  const behind = $derived(TOOLS.filter(([tool]) => tool !== front));

  function pick(tool: Tool) {
    front = tool;
    fallen = null;
  }
</script>

<Seo title={i18n.t.home.pageTitle} description={i18n.t.home.metaDescription} />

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
          <p class="name">{i18n.t.nav[front]}</p>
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
            <a href={i18n.href(top[1])}>{i18n.t.home.ticket.open} <span aria-hidden="true">&rarr;</span></a>
          </div>
          <button
            class="stub"
            class:dragging
            type="button"
            aria-pressed={torn}
            style:transform={fallen
              ? `translate(${fallen.x}px, ${fallen.y}px) rotate(${fallen.turn ?? Math.min(24, Math.hypot(fallen.x, fallen.y) / 6)}deg)`
              : null}
            onclick={press}
            onpointerdown={grabStub}
            onpointermove={pullStub}
            onpointerup={dropStub}
            onpointercancel={dropStub}
          >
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
      <a class="start" href={i18n.href('/import')}>{i18n.t.nav.import}</a>
    </div>

    <div>
      <h2>{i18n.t.home.toolsHeading}</h2>
      <ul class="tools" data-testid="tools">
        {#each TOOLS as [tool, href] (tool)}
          <li><a href={i18n.href(href)}>{i18n.t.nav[tool]}</a> {i18n.t.home.tools[tool]}</li>
        {/each}
      </ul>
    </div>
  </div>
</article>
