<script lang="ts">
  // The stub of the ticket on top: paper that tears along its perforation, bends as it is
  // pulled around and glides when it is let go. Pressing it tears it or puts it back.
  import { useI18n } from '#ui/i18n/i18n.svelte.ts';
  import { Paper, type Point, type Pose, STRIPS, type Strip } from '#ui/paper.ts';

  let { torn = $bindable(false) }: { torn?: boolean } = $props();

  const i18n = useI18n();
  const paper = new Paper();
  let stub: HTMLButtonElement;
  // Null while the stub is on its ticket: then it is plain flat text, with no strips.
  let pose = $state<Pose | null>(null);
  let off = $state(false);
  let height = $state(0);
  let dragging = $state(false);

  // The stack is tilted, so a place on the page is turned back by the same angle.
  const TILT = (3 * Math.PI) / 180;
  let from: Point | null = null;
  // A drag ends with a click on the same button: that click is not a press.
  let dragged = false;
  let frame = 0;
  let last = 0;

  $effect(() => () => cancelAnimationFrame(frame));

  /** The middle of the stub's place on the ticket, on the window: a turn does not move it. */
  function middle(): Point {
    const box = (stub.parentElement as HTMLElement).getBoundingClientRect();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  }

  function toStub(x: number, y: number): Point {
    const m = middle();
    const dx = x - m.x;
    const dy = y - m.y;
    return {
      x: dx * Math.cos(TILT) - dy * Math.sin(TILT) + stub.offsetWidth / 2,
      y: dx * Math.sin(TILT) + dy * Math.cos(TILT) + stub.offsetHeight / 2,
    };
  }

  function toWindow(p: Point): Point {
    const m = middle();
    const dx = p.x - stub.offsetWidth / 2;
    const dy = p.y - stub.offsetHeight / 2;
    return {
      x: dx * Math.cos(TILT) + dy * Math.sin(TILT) + m.x,
      y: -dx * Math.sin(TILT) + dy * Math.cos(TILT) + m.y,
    };
  }

  /** A thrown stub lands where it can be picked up again. */
  function inSight(centre: Point): Point {
    const p = toWindow(centre);
    const side = Math.min(stub.offsetWidth * 0.6, innerWidth / 2);
    const end = Math.min(stub.offsetHeight * 0.5, innerHeight / 2);
    return toStub(
      Math.max(side, Math.min(document.documentElement.clientWidth - side, p.x)),
      Math.max(end, Math.min(innerHeight - end, p.y)),
    );
  }

  function draw() {
    off = paper.torn;
    pose = paper.whole ? null : paper.pose();
  }

  function wake() {
    height = stub.offsetHeight;
    paper.resize(stub.offsetWidth, height);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      paper.settle();
      draw();
      return;
    }
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(run);
  }

  function run(now: number) {
    const moving = paper.advance(Math.max(0, now - last) / 1000);
    last = now;
    draw();
    frame = moving ? requestAnimationFrame(run) : 0;
  }

  export function putBack() {
    torn = false;
    paper.home();
    wake();
  }

  function press() {
    if (dragged) {
      dragged = false;
      return;
    }
    if (torn) {
      putBack();
      return;
    }
    const w = stub.offsetWidth;
    const h = stub.offsetHeight;
    const stack = stub.closest<HTMLElement>('.stack')?.clientWidth ?? 0;
    paper.resize(w, h);
    // On a narrow screen there is no room beside the ticket: the stub lies on its side under
    // it, so it uncovers what it hid and takes little of the page below.
    if (stack < 480) {
      paper.toss({ x: w / 2 - 0.2 * stack, y: h + w / 2 + 0.06 * stack }, (-86 * Math.PI) / 180);
    } else {
      paper.toss({ x: w / 2 + 0.1 * stack, y: h / 2 + 0.46 * stack }, (22 * Math.PI) / 180);
    }
    torn = true;
    wake();
  }

  function grab(event: PointerEvent) {
    dragged = false;
    // Only a mouse pulls the stub off; a finger taps it, and a drag scrolls the page.
    if (event.button !== 0 || event.pointerType !== 'mouse') return;
    stub.setPointerCapture(event.pointerId);
    from = { x: event.clientX, y: event.clientY };
  }

  function pull(event: PointerEvent) {
    if (!from) return;
    if (!dragging) {
      if (Math.hypot(event.clientX - from.x, event.clientY - from.y) < 5) return;
      dragging = true;
      paper.resize(stub.offsetWidth, stub.offsetHeight);
      paper.grab(toStub(from.x, from.y));
    }
    paper.pull(toStub(event.clientX, event.clientY));
    wake();
  }

  function drop() {
    if (dragging) {
      dragged = true;
      paper.drop(inSight);
      torn = paper.torn && !paper.returning;
      wake();
    }
    from = null;
    dragging = false;
  }

  // The shadow falls the same way however the stub is turned, and further the higher it is.
  const shadow = $derived.by(() => {
    if (!pose) return null;
    const far = 1 + 1.4 * Math.max(0, pose.lift);
    const x = 1.8 * far;
    const y = 2.1 * far;
    const c = Math.cos(pose.turn);
    const s = Math.sin(pose.turn);
    return `drop-shadow(${x * c + y * s}cqw ${y * c - x * s}cqw 0 var(--shadow))`;
  });

  const shade = (slope: number) =>
    slope > 0 ? `rgb(255 255 255 / ${Math.min(0.4, slope * 0.45)})` : `rgb(0 0 0 / ${Math.min(0.3, -slope * 0.35)})`;

  // The edge the perforation leaves: a tooth every few pixels.
  const teeth = $derived.by(() => {
    const edge: string[] = [];
    for (let y = height; y > 0; y -= 7) edge.push(`0 ${y}px`, `3.5px ${y - 3.5}px`);
    return `polygon(0 0, 100% 0, 100% 100%, ${edge.join(', ')})`;
  });

  // From the slope shared with the strip above to the one shared with the strip below, so the
  // light runs down the sheet with no steps.
  function light(strips: Strip[], i: number) {
    const own = strips[i]?.slope ?? 0;
    const above = strips[i - 1]?.slope ?? own;
    const below = strips[i + 1]?.slope ?? own;
    return `linear-gradient(${shade((above + own) / 2)}, ${shade((own + below) / 2)})`;
  }
</script>

{#snippet print()}
  <span class="label">{i18n.t.home.ticket.stub}</span>
  <b>{i18n.t.home.ticket.tear}</b>
  <span class="arrow" aria-hidden="true">&rarr;</span>
{/snippet}

<button
  bind:this={stub}
  class="stub"
  class:dragging
  class:loose={pose}
  class:off
  type="button"
  aria-pressed={torn}
  style:transform={pose
    ? `translate(${pose.x}px, ${pose.y}px) rotate(${pose.turn}rad) scale(${pose.scale})`
    : null}
  style:filter={shadow}
  style:--teeth={teeth}
  onclick={press}
  onpointerdown={grab}
  onpointermove={pull}
  onpointerup={drop}
  onpointercancel={drop}
>
  <span class="print flat">{@render print()}</span>
  {#if pose}
    <span class="sheet" aria-hidden="true" style:transform={`perspective(700px) rotateY(${pose.yaw}rad)`}>
      {#each pose.strips as strip, i (i)}
        <span class="strip" style:height={`${height / STRIPS + 1}px`}
          style:transform={`translate3d(0, ${strip.y}px, ${strip.z}px) rotateX(${strip.slope}rad)`}>
          <span class="print" style:height={`${height}px`}
            style:top={`${(-i * height) / STRIPS}px`}>{@render print()}</span>
          <i style:background={light(pose.strips, i)}></i>
        </span>
      {/each}
    </span>
  {/if}
</button>
