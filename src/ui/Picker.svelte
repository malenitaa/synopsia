<script lang="ts">
  // One choice from a list, drawn like the rest of the site instead of with the system's menu. It
  // keeps the keyboard of a system one: arrows, Home, End, a letter, Enter and Escape.
  import { tick } from 'svelte';

  interface Option {
    value: string;
    label: string;
    /** A name taken from the data: the browser must not translate it. */
    name?: boolean;
  }

  let {
    label,
    groups,
    value,
    onpick,
  }: {
    label: string;
    /** Options in order, under a heading when they have one. */
    groups: { heading: string | null; options: Option[] }[];
    value: string;
    onpick: (value: string) => void;
  } = $props();

  const id = $props.id();
  let open = $state(false);
  let button: HTMLButtonElement;
  let list = $state<HTMLDivElement>();

  const picked = $derived(groups.flatMap((g) => g.options).find((o) => o.value === value));
  const items = () => [...(list?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])];

  async function show() {
    open = true;
    await tick();
    // Low on a phone's screen, the list would open past the bottom.
    list?.scrollIntoView({ block: 'nearest' });
    (items().find((o) => o.ariaSelected === 'true') ?? items()[0])?.focus();
  }

  function close() {
    open = false;
    button.focus();
  }

  function pick(option: Option) {
    close();
    onpick(option.value);
  }

  const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

  function onkeydown(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!open) {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      show();
      return;
    }
    const all = items();
    const at = all.findIndex((o) => o === document.activeElement);
    let next: HTMLElement | undefined;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowDown') next = all[at + 1];
    else if (e.key === 'ArrowUp') next = all[at - 1];
    else if (e.key === 'Home') next = all[0];
    else if (e.key === 'End') next = all.at(-1);
    else if (/^\p{L}$/u.test(e.key))
      next = [...all.slice(at + 1), ...all.slice(0, at + 1)].find((o) =>
        plain(o.textContent.trim()).startsWith(plain(e.key)),
      );
    else return;
    e.preventDefault();
    next?.focus();
  }
</script>

<div
  class="picker"
  role="presentation"
  {onkeydown}
  onfocusout={(e) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) open = false;
  }}
>
  <span class="label" id="{id}-label">{label}</span>
  <button
    bind:this={button}
    type="button"
    class="current"
    id="{id}-current"
    aria-haspopup="listbox"
    aria-expanded={open}
    aria-labelledby="{id}-label {id}-current"
    onclick={() => (open ? close() : show())}
  >
    <span translate={picked?.name ? 'no' : undefined}>{picked?.label ?? ''}</span>
  </button>
  {#if open}
    <!-- Focusable, so a click on a heading or the scroll bar does not close it. -->
    <div bind:this={list} class="list" role="listbox" tabindex="-1" aria-labelledby="{id}-label">
      {#each groups as group, g (g)}
        <div role="group" aria-labelledby={group.heading === null ? undefined : `${id}-${g}`}>
          {#if group.heading !== null}
            <div class="heading" id="{id}-{g}" role="presentation">{group.heading}</div>
          {/if}
          {#each group.options as option (option.value)}
            <button
              type="button"
              role="option"
              tabindex="-1"
              aria-selected={option.value === value}
              translate={option.name ? 'no' : undefined}
              onclick={() => pick(option)}>{option.label}</button
            >
          {/each}
        </div>
      {/each}
    </div>
  {/if}
</div>

<style>
  .picker {
    position: relative;
  }
  .label {
    display: block;
    margin-bottom: 6px;
    font: 500 12px / 1.4 var(--text);
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .current,
  .list button {
    display: block;
    width: 100%;
    font: 400 15px / 1.4 var(--text);
    letter-spacing: 0;
    text-align: left;
    text-transform: none;
    background: var(--paper);
    box-shadow: none;
  }
  .current {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 46px;
    padding: 10px 14px;
  }
  .current::after {
    content: "";
    flex: none;
    border: 6px solid transparent;
    border-top: 8px solid var(--ink);
    border-bottom: 0;
  }
  .current[aria-expanded="true"]::after {
    transform: rotate(180deg);
  }
  .current:hover,
  .current[aria-expanded="true"] {
    background: var(--highlight);
  }

  .list {
    position: absolute;
    z-index: 2;
    top: calc(100% + 8px);
    left: 0;
    width: 100%;
    max-height: min(420px, 60dvh);
    scroll-margin-block: 18px;
    padding: 8px;
    overflow-y: auto;
    overscroll-behavior: contain;
    border-radius: 6px;
    background: var(--paper);
    color: var(--ink);
    box-shadow: 6px 7px 0 var(--shadow);
  }
  [role="group"] + [role="group"] {
    margin-top: 8px;
    padding-top: 8px;
    border-top: 2px dashed var(--ink);
  }
  .heading {
    padding: 8px 10px 6px;
    font: 400 15px / 1.2 var(--display);
  }
  .list button {
    min-height: 44px;
    padding: 10px;
    border-radius: 4px;
  }
  .list button:hover,
  .list button[aria-selected="true"] {
    background: var(--highlight);
  }
  .list button:focus-visible {
    outline-color: var(--ink);
    outline-offset: -3px;
  }
</style>
