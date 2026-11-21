<script lang="ts">
  // The photo of a director or a cast member, next to their name. It is decoration, so it has
  // no text of its own; without a photo, their initials take its place.
  import { photoOf } from '../composition.ts';
  import { initialsOf } from './people.ts';

  let { id, name, shape = 'card' }: { id: string; name: string; shape?: 'card' | 'round' } =
    $props();
  let failed = $state(false);
</script>

<span class="person-photo {shape}" aria-hidden="true">
  {#if failed}
    <span class="initials">{initialsOf(name)}</span>
  {:else}
    <img src={photoOf(id)} alt="" loading="lazy" onerror={() => (failed = true)} />
  {/if}
</span>
