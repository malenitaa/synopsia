// Turns domain errors and facts into the sentence a person reads.

import type { LetterboxdError } from '#adapters/letterboxd-public/read-profile.ts';
import type { DiceError } from '#domain/dice.ts';
import type { GroupError } from '#domain/group-watchlist.ts';
import type { History, ImportError } from '#domain/history.ts';
import type { CodeContents, CodeError } from '#domain/shared-profile.ts';
import type { Messages } from './i18n/en.ts';

export function importErrorMessage(
  t: Messages,
  error: ImportError,
  source: History['source'] = 'letterboxd',
  { codes }: { codes: boolean } = { codes: false },
): string {
  if (source === 'imdb') {
    if (error.kind === 'missing-columns') {
      return t.import.errors.imdbMissingColumns(error.missing.join(', '));
    }
    if (error.kind === 'unreadable-file') return t.import.errors.imdbUnreadable;
    if (error.kind === 'invalid-value') {
      return t.import.errors.imdbInvalidValue(error.row, error.column);
    }
  }
  switch (error.kind) {
    case 'unreadable-file':
      return t.import.errors.unreadableFile(error.file);
    case 'unreadable-zip':
      return t.import.errors.unreadableZip;
    case 'not-an-export':
      return t.import.errors.notAnExport;
    case 'missing-columns':
      return t.import.errors.missingColumns(error.file, error.missing.join(', '));
    case 'invalid-value':
      return t.import.errors.invalidValue(error.file, error.row, error.column);
    case 'missing-files':
      return t.import.errors.missingFiles(error.files.join(', '));
    case 'unknown-file':
      return codes ? t.import.errors.unknownFileOrCode : t.import.errors.unknownFile;
    case 'several-exports':
      return t.import.errors.severalExports;
  }
}

export function letterboxdErrorMessage(t: Messages, error: LetterboxdError): string {
  switch (error.kind) {
    case 'invalid-username':
      return t.compare.letterboxd.invalidUsername;
    case 'no-such-profile':
      return t.compare.letterboxd.noSuchProfile;
    case 'profile-unreadable':
      return t.compare.letterboxd.unreadable;
    case 'no-films':
      return t.compare.letterboxd.noFilms;
  }
}

export function diceErrorMessage(t: Messages, error: DiceError): string {
  switch (error.kind) {
    case 'empty-watchlist':
      return t.dice.emptyWatchlist;
  }
}

export function codeErrorMessage(t: Messages, error: CodeError): string {
  switch (error.kind) {
    case 'unreadable-code':
      return t.code.errors.unreadable;
    case 'unknown-version':
      return t.code.errors.unknownVersion(error.version);
    case 'invalid-code':
      return t.code.errors.invalid;
  }
}

export function codeContentsDescription(t: Messages, contents: CodeContents): string {
  return contents.watched === 0
    ? t.code.watchlistOnlyContents(contents.inWatchlist)
    : t.code.historyContents(contents.inWatchlist, contents.watched, contents.rated);
}

export function groupErrorMessage(t: Messages, error: GroupError): string {
  switch (error.kind) {
    case 'group-size':
      return t.group.groupSize(error.min, error.max, error.people);
  }
}
