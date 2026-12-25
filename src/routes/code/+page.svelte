<script lang="ts">
  // Minimal page to build the profile code. The design comes with the visual direction.
  import { type CodeLevel, codeContents } from '#domain/shared-profile.ts';
  import { useI18n } from '#ui/i18n/i18n.svelte.ts';
  import Seo from '#ui/Seo.svelte';
  import { codeContentsDescription } from '#ui/messages.ts';
  import { session } from '#ui/session.svelte.ts';
  import { page } from '$app/state';
  import { buildProfileCode, profileCodeLink } from '../../composition.ts';

  const i18n = useI18n();
  // It starts at the minimum: sharing ratings is a decision, not the default.
  let level = $state<CodeLevel>('watchlist');
  let copiedCode = $state<string | null>(null);
  let copiedLink = $state<string | null>(null);

  const code = $derived(session.history ? buildProfileCode(session.history, level) : '');
  const link = $derived(profileCodeLink(page.url.origin, code));
  const contents = $derived(session.history ? codeContents(session.history, level) : null);

  async function copy() {
    await navigator.clipboard.writeText(code);
    copiedCode = code;
  }

  async function copyLink() {
    await navigator.clipboard.writeText(link);
    copiedLink = link;
  }
</script>

<Seo title={i18n.t.code.pageTitle} description={i18n.t.code.metaDescription} />

<h1>{i18n.t.code.heading}</h1>

{#if !session.history || !contents}
  <p>{i18n.t.code.needExport}</p>
  <a href={i18n.href('/import')}>{i18n.t.nav.import}</a>
{:else}
  <p>{i18n.t.code.intro}</p>

  <fieldset>
    <legend>{i18n.t.code.whatToShare}</legend>
    <label>
      <input type="radio" bind:group={level} value="watchlist" />
      {i18n.t.code.watchlistOnly}
    </label>
    <label>
      <input type="radio" bind:group={level} value="history" />
      {i18n.t.code.withHistory}
    </label>
  </fieldset>

  <p data-testid="contents">{codeContentsDescription(i18n.t, contents)}</p>

  <!-- The link opens the comparison, which needs the history. -->
  {#if level === 'history'}
    <p>{i18n.t.code.linkIntro}</p>
    <button type="button" onclick={copyLink}>
      {copiedLink === link ? i18n.t.code.copied : i18n.t.code.copyLink}
    </button>
    <a data-testid="code-link" href={link} translate="no">{i18n.t.code.openLink}</a>
  {:else}
    <p>{i18n.t.code.watchlistIntro}</p>
  {/if}

  <!-- "Copied" only while what was copied is the code on screen. -->
  <button type="button" onclick={copy}>
    {copiedCode === code ? i18n.t.code.copied : i18n.t.code.copy}
  </button>
  <a download="synopsia-profile-code.txt" href={`data:text/plain;charset=utf-8,${code}`}>
    {i18n.t.code.download}
  </a>
  <p>{i18n.t.code.tooLong}</p>

  <label>
    {i18n.t.code.yourCode}
    <textarea data-testid="code" readonly rows="4" value={code} translate="no"></textarea>
  </label>
{/if}
