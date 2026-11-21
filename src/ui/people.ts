// How a person is shown when there is no photo of them.

/** The first letter of the first and of the last word of a name: "Guillermo del Toro" is GT. */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? '';
  const last = words.length > 1 ? (words.at(-1)?.[0] ?? '') : '';
  return (first + last).toUpperCase();
}
