import { en, type Messages } from './en.ts';

/** The catalog every component reads its strings from. The site is in English only. */
export const useI18n = (): { t: Messages } => ({ t: en });
