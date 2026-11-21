<script lang="ts">
  // A die-cut sticker next to the title of a tool page: decoration, with nothing to read.
  let { kind }: { kind: 'die' | 'star' | 'clapper' } = $props();
</script>

<div class="page-sticker" aria-hidden="true">
  <svg viewBox="0 0 120 120">
    {#if kind === 'die'}
      <g class="cut">
        <rect x="20" y="20" width="80" height="80" rx="16" fill="#ffd23f" />
      </g>
      <g fill="#121212">
        <circle cx="42" cy="42" r="7" />
        <circle cx="78" cy="42" r="7" />
        <circle cx="60" cy="60" r="7" />
        <circle cx="42" cy="78" r="7" />
        <circle cx="78" cy="78" r="7" />
      </g>
    {:else if kind === 'star'}
      <g class="cut">
        <path
          d="M60 14l13.500 29.800 32.500 3.600-24.200 21.900 6.700 32L60 85.100 31.500 101.300l6.700-32L14 47.400l32.500-3.600z"
          fill="#ff4a2b"
        />
      </g>
    {:else}
      <g class="cut">
        <path d="M18 52h84v46a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6z" fill="#121212" />
        <path d="M15 40l82-22 5 18-82 22z" fill="#121212" />
      </g>
      <g fill="#fff3d6">
        <path d="M30 36l14-3.800 6 12.400-14 3.800z" />
        <path d="M57 28.800l14-3.800 6 12.400-14 3.800z" />
        <path d="M84 21.500l11-3 4 13-9 2.400z" />
        <rect x="28" y="66" width="64" height="5" />
        <rect x="28" y="80" width="40" height="5" />
      </g>
    {/if}
  </svg>
</div>
