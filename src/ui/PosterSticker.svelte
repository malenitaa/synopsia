<script lang="ts">
  // A small poster cut out like a sticker, stuck next to a film named in the page. It is
  // decoration, so it has no text of its own; it comes in when it scrolls into view, and it
  // leaves no trace when the film has no poster.
  import { posterOf } from '../composition.ts';

  let { id, tilt = 6, place = 'inline' }: { id: string; tilt?: number; place?: string } = $props();

  let shown = $state(true);
  let seen = $state(false);

  function arrive(node: HTMLElement) {
    if (typeof IntersectionObserver === 'undefined') {
      seen = true;
      return;
    }
    const watch = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          seen = true;
          watch.disconnect();
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
    );
    watch.observe(node);
    return { destroy: () => watch.disconnect() };
  }
</script>

{#if shown}
  <span class="poster-sticker {place}" class:seen style:--tilt="{tilt}deg" use:arrive aria-hidden="true">
    <img src={posterOf(id)} alt="" width="342" height="513" loading="lazy" onerror={() => (shown = false)} />
  </span>
{/if}
