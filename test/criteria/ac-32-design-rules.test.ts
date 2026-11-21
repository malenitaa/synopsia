import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}
// Everything that ends up on a page: components, pages, styles and the texts.
const UI = [...files('src/routes'), ...files('src/ui'), 'src/app.html'].filter((f) =>
  /\.(svelte|ts|css|html)$/.test(f),
);
const read = (file: string) => readFileSync(file, 'utf8');

describe('AC-32 · hard design rules', () => {
  it('given the UI code, when it is checked, then there is no Inter, Geist or Space Grotesk', () => {
    for (const file of UI) {
      expect(read(file), file).not.toMatch(/\b(Inter|Geist|Space Grotesk)\b(?=['",;])/);
      expect(read(file), file).not.toMatch(/font-family:[^;]*\b(Inter|Geist|Space Grotesk)\b/i);
    }
  });

  it('given the UI code, when it is checked, then there are no Lucide imports', () => {
    for (const file of UI) expect(read(file), file).not.toMatch(/from\s+['"][^'"]*lucide/i);
    expect(read('package.json')).not.toMatch(/lucide/i);
  });

  it('given the UI strings, when they are checked, then there are no emojis or em dashes', () => {
    for (const file of UI) {
      expect(read(file), file).not.toMatch(/\p{Extended_Pictographic}/u);
      // Comments in code may use them; what a person reads may not.
      if (/i18n\/(en|es)\.ts$/.test(file)) expect(read(file), file).not.toContain('—');
    }
  });

  it('given the typefaces of the site, when a page loads, then they are served by the site itself', () => {
    const styles = read('src/ui/styles/base.css');
    expect(styles).toContain('League Gothic');
    expect(styles).toContain('IBM Plex Mono');
    for (const file of UI) {
      expect(read(file), file).not.toMatch(
        /fonts\.(googleapis|gstatic)\.com|use\.typekit|fonts\.bunny/,
      );
    }
  });

  it('given the styles, when they are checked, then there are no radial orbs, glass blurs or rainbow gradients', () => {
    const styles = files('src/ui/styles').map(read).join('\n');
    expect(styles).not.toMatch(/radial-gradient|backdrop-filter|conic-gradient/);
  });
});
