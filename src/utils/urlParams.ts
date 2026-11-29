import {
  parseStrictInteger,
  RAMANUJAN_DATE,
  RAMANUJAN_NUMBERS,
  splitDateString,
} from '../math/solver';

export type InputMode = 'birthday' | 'custom';

export interface AppUrlState {
  mode: InputMode;
  dateStr: string;
  customInputs: [string, string, string, string];
  recipientName: string;
}

/**
 * Reads initial state from URL parameters (?d=YYYY-MM-DD&n=Name or ?nums=A,B,C,D&n=Name).
 * Never reads or unlocks any secret state from URL parameters.
 */
export function parseUrlState(): AppUrlState {
  const defaultState: AppUrlState = {
    mode: 'birthday',
    dateStr: RAMANUJAN_DATE,
    customInputs: RAMANUJAN_NUMBERS.map(String) as [string, string, string, string],
    recipientName: '',
  };

  if (typeof window === 'undefined') {
    return defaultState;
  }

  const params = new URLSearchParams(window.location.search);
  const rawName = (params.get('n') ?? '').trim().slice(0, 28);
  const rawNums = params.get('nums');
  const rawDate = params.get('d');

  if (rawNums) {
    const parts = rawNums.split(',').map((s) => s.trim());
    if (parts.length === 4 && parts.every((p) => parseStrictInteger(p) !== null)) {
      return {
        mode: 'custom',
        dateStr: RAMANUJAN_DATE,
        customInputs: [parts[0], parts[1], parts[2], parts[3]],
        recipientName: rawName,
      };
    }
  }

  if (rawDate && splitDateString(rawDate) !== null) {
    const split = splitDateString(rawDate)!;
    return {
      mode: 'birthday',
      dateStr: rawDate,
      customInputs: split.map(String) as [string, string, string, string],
      recipientName: rawName,
    };
  }

  return {
    ...defaultState,
    recipientName: rawName,
  };
}

/**
 * Builds a clean shareable URL representing the current valid inputs and optional recipient name.
 */
export function buildShareUrl(state: AppUrlState): string {
  if (typeof window === 'undefined') return '';

  const url = new URL(window.location.href);
  url.search = '';

  if (state.mode === 'birthday') {
    url.searchParams.set('d', state.dateStr);
  } else {
    url.searchParams.set('nums', state.customInputs.map((v) => v.trim()).join(','));
  }

  const cleanName = state.recipientName.trim();
  if (cleanName) {
    url.searchParams.set('n', cleanName);
  }

  return url.toString();
}

/**
 * Syncs URL query params using replaceState without reloading or pushing history entries.
 */
export function syncUrlParams(state: AppUrlState, isValidSquare: boolean): void {
  if (typeof window === 'undefined' || !isValidSquare) return;

  const isDefault =
    state.mode === 'birthday' &&
    state.dateStr === RAMANUJAN_DATE &&
    state.recipientName.trim() === '';

  const url = new URL(window.location.href);
  if (isDefault) {
    if (url.search !== '') {
      url.search = '';
      window.history.replaceState(null, '', url.toString());
    }
    return;
  }

  const shareUrl = buildShareUrl(state);
  if (shareUrl !== window.location.href) {
    window.history.replaceState(null, '', shareUrl);
  }
}
