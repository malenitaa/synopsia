<script lang="ts">
  // What a person sees when an address has no page, or when a page failed: a void ticket with
  // the way back, instead of the framework's bare text. It never repeats the address asked
  // for or the text of the error.
  import { page } from '$app/state';
  import { useI18n } from '#ui/i18n/i18n.svelte.ts';

  const i18n = useI18n();
  const text = $derived(page.status === 404 ? i18n.t.error.notFound : i18n.t.error.failed);
</script>

<svelte:head>
  <title>{text.pageTitle}</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<article class="void-ticket" data-testid="error-page">
  <p class="kicker">{i18n.t.error.kicker(page.status)}</p>
  <h1>{text.heading}</h1>
  <p>{text.body}</p>
  <a class="way-back" href={i18n.href('/')}>{i18n.t.error.home}</a>
</article>
