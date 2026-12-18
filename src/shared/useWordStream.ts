import { useEffect, useRef, useState } from 'react';

export interface WordStreamOptions {
  /** Pause before the first word, as if the advisor were thinking. */
  thinkingMs?: number;
  /** Base delay between words. */
  wordMs?: number;
  /** Set to false to show everything at once (reduced motion, tests). */
  enabled?: boolean;
  onDone?: () => void;
}

export interface WordStream {
  /** How many words are revealed so far. */
  count: number;
  status: 'thinking' | 'streaming' | 'done';
}

/**
 * Splits text into words, keeping each word's trailing space so joins are lossless.
 * Only breaking whitespace separates words: a non-breaking space stays inside its
 * word, so "62\u00A0000\u00A0km" arrives as one piece instead of three.
 */
export function splitWords(text: string): string[] {
  return text.match(/[^ \t\n]+[ \t\n]*/g) ?? [];
}

function delayAfter(word: string, base: number): number {
  const jitter = (Math.random() - 0.5) * base * 0.8;
  const trimmed = word.trimEnd();
  if (/[.!?]$/.test(trimmed)) return base + jitter + 220;
  if (/[,;:–]$/.test(trimmed)) return base + jitter + 80;
  return base + jitter;
}

/**
 * Fakes a streamed answer from local text: a short "thinking" pause, then whole
 * words at an uneven pace with longer pauses after punctuation, the way a live
 * model response arrives. Restarts whenever `streamKey` changes.
 *
 * It only tracks a word count; the caller decides how revealed and unrevealed
 * words look. Render the full text from the first frame (unrevealed part
 * transparent) so the layout never jumps.
 */
export function useWordStream(
  words: string[],
  streamKey: string | number,
  { thinkingMs = 550, wordMs = 34, enabled = true, onDone }: WordStreamOptions = {},
): WordStream {
  // Progress is stored together with the key it belongs to. When the key changes,
  // the stale progress is simply ignored, so no reset has to be pushed into state.
  const [progress, setProgress] = useState({ key: streamKey, count: 0 });

  const latest = useRef({ words, onDone });
  useEffect(() => {
    latest.current = { words, onDone };
  });

  useEffect(() => {
    if (!enabled) return;

    let index = 0;
    let timer: ReturnType<typeof setTimeout>;

    const step = () => {
      const all = latest.current.words;
      // Occasionally reveal two or three words at once, like a network burst.
      const burst = Math.random() < 0.15 ? 2 + Math.floor(Math.random() * 2) : 1;
      index = Math.min(index + burst, all.length);
      setProgress({ key: streamKey, count: index });

      if (index >= all.length) {
        latest.current.onDone?.();
        return;
      }
      timer = setTimeout(step, delayAfter(all[index - 1], wordMs));
    };

    timer = setTimeout(step, thinkingMs);
    return () => clearTimeout(timer);
  }, [streamKey, enabled, thinkingMs, wordMs]);

  if (!enabled) return { count: words.length, status: 'done' };

  const count = progress.key === streamKey ? progress.count : 0;
  if (count >= words.length) return { count: words.length, status: 'done' };
  return { count, status: count === 0 ? 'thinking' : 'streaming' };
}
