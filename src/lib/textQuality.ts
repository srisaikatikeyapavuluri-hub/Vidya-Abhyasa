/**
 * Shared Unicode-aware text quality helpers for student check-ins.
 * Used on the client for immediate field-level validation and on the server
 * to guard Learning Patterns analysis against placeholder or keyboard-mash entries.
 *
 * Note: This is a lightweight deterministic heuristic for obvious random/repeated
 * input, not semantic grading or language understanding.
 */

const UNICODE_LETTER_RE = /\p{L}/gu;
const UNICODE_WORD_RE = /[\p{L}\p{M}]+/gu;
const LATIN_ONLY_WORD_RE = /^[a-z]+$/;
const LATIN_VOWEL_RE = /[aeiouy]/;
const CJK_OR_THAI_CHAR_RE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}]/u;

// Common keyboard-row sequences (checked forward and reversed for substrings of length >= 4)
const KEYBOARD_ROWS = [
  'qwertyuiop',
  'asdfghjkl',
  'zxcvbnm',
  'poiuytrewq',
  'lkjhgfdsa',
  'mnbvcxz',
  '1234567890',
  '0987654321',
];

const PLACEHOLDER_PHRASES = new Set([
  'na',
  'n/a',
  'none',
  'nil',
  'nothing',
  'idk',
  'test',
  'testing',
  'asdf',
  'asdfg',
  'asdfgh',
  'qwerty',
  'qwer',
  'zxcv',
  'hjkl',
  'jkl',
  'fghj',
  'ghjk',
  'ok',
  'okay',
  'yes',
  'no',
  'yep',
  'nope',
  'done',
  'same',
  'stuff',
  'things',
  'whatever',
  'todo',
  'tbd',
  'xyz',
  'abc',
  'abcd',
  'abcde',
  'lol',
  'lmao',
  'haha',
  'hahaha',
  'blah',
  'meh',
  'hmm',
  'hmmm',
  'random',
  'idk yet',
  'no idea',
]);

// Short Latin technical/study terms without standard vowels that should be allowed
const ALLOWED_CONSONANT_TERMS = new Set([
  'html',
  'css',
  'sql',
  'http',
  'https',
  'json',
  'xml',
  'api',
  'sdk',
  'cli',
  'git',
  'oop',
  'jvm',
  'jdk',
  'jre',
  'dom',
  'npm',
  'ssh',
  'tcp',
  'udp',
  'dns',
  'csv',
  'pdf',
  'mvc',
  'orm',
  'jwt',
  'aws',
  'gcp',
  'cpp',
  'tsx',
  'jsx',
  'svg',
  'png',
  'jpg',
  'gif',
  'url',
  'uri',
  'ide',
  'src',
  'dev',
  'env',
  'pkg',
  'app',
  'docs',
  'pts',
  'hrs',
  'min',
  'sec',
  'nth',
  'ctrl',
  'cmd',
  'btn',
  'img',
  'nav',
  'div',
  'str',
  'int',
  'fn',
  'db',
  'js',
  'ts',
  'py',
  'ci',
  'cd',
  'ml',
  'ai',
  'vr',
  'ar',
  'os',
  'io',
  'ui',
  'ux',
  'ch',
  'pt',
  'ex',
  'hw',
  'vs',
  'hr',
  'wk',
  'yr',
  'pg',
  'pp',
]);

function normalizeLatinForChecks(word: string): string {
  return word.toLowerCase().normalize('NFKC');
}

function hasRepeatedChunkPattern(str: string): boolean {
  // Detects "abab", "jkjkj", "asdasd", "jkljkl", "aaaa"
  if (str.length < 4) return false;
  for (let period = 1; period <= 3; period++) {
    if (period * 2 > str.length) continue;
    let matches = true;
    for (let i = period; i < str.length; i++) {
      if (str[i] !== str[i % period]) {
        matches = false;
        break;
      }
    }
    if (matches) return true;
  }
  return false;
}

function hasKeyboardRun(str: string): boolean {
  if (str.length < 4) return false;
  for (let i = 0; i <= str.length - 4; i++) {
    const sub = str.slice(i, i + 4);
    if (KEYBOARD_ROWS.some((row) => row.includes(sub))) {
      return true;
    }
  }
  return false;
}

function hasLongIdenticalCharRun(str: string): boolean {
  return /(.)\1{3,}/u.test(str);
}

function isKeyboardMashLatinWord(rawWord: string): boolean {
  const word = normalizeLatinForChecks(rawWord);
  if (word.length < 2) return false;
  if (ALLOWED_CONSONANT_TERMS.has(word)) return false;

  // Placeholder word check
  if (PLACEHOLDER_PHRASES.has(word)) return true;

  // 4+ identical characters in a row (e.g. "aaaa", "jjjjj")
  if (hasLongIdenticalCharRun(word)) return true;

  // Repeating 1-3 char pattern (e.g. "jkjkj", "jkljkl", "asdasd", "ababab")
  if (hasRepeatedChunkPattern(word)) return true;

  // Keyboard-row run (e.g. "asdfg", "qwerty", "hjkl", "zxcvb")
  if (hasKeyboardRun(word)) return true;

  const uniqueChars = new Set(word).size;

  // Single repeated character (e.g. "hh", "hhh", "jjj", "kkk")
  if (uniqueChars === 1) return true;

  // 4+ chars with only 1-2 unique characters (e.g. "jjkk", "hhkh", "jkjk", "jkjkj", "fggf")
  if (word.length >= 4 && uniqueChars <= 2) return true;

  // 4+ Latin letters with no vowels at all (e.g. "hhkh", "jjkkl", "sdfg", "bcdfgh", "kjhdf")
  if (word.length >= 4 && !LATIN_VOWEL_RE.test(word)) return true;

  // Vowel-poor long mash (e.g. "jkjklkjh", "sdfghjk") — > 6 chars with 0 or 1 vowel
  if (word.length >= 7) {
    const vowels = (word.match(/[aeiouy]/g) ?? []).length;
    if (vowels <= 1 && uniqueChars <= 5) return true;
  }

  return false;
}

export function extractUnicodeLetters(text: string): string[] {
  return text.normalize('NFKC').match(UNICODE_LETTER_RE) ?? [];
}

export function extractUnicodeWords(text: string): string[] {
  return text.normalize('NFKC').match(UNICODE_WORD_RE) ?? [];
}

export function hasNonLatinWordScript(text: string): boolean {
  return CJK_OR_THAI_CHAR_RE.test(text);
}

/**
 * Returns true if the provided string is empty, symbols/numbers only,
 * repeated characters, placeholder text, or obvious Latin keyboard mash.
 * Non-Latin scripts (Hindi, Tamil, Japanese, Chinese, Korean, Arabic, etc.)
 * are accepted as long as they contain enough Unicode letters and aren't
 * just one repeated character.
 */
export function isMeaninglessCheckInText(
  rawText: string,
  options?: { minLetters?: number },
): boolean {
  const minLetters = options?.minLetters ?? 4;
  const trimmed = rawText.normalize('NFKC').trim();
  if (!trimmed) return true;

  const lower = trimmed.toLowerCase();
  if (PLACEHOLDER_PHRASES.has(lower)) return true;

  const letters = extractUnicodeLetters(trimmed);
  if (letters.length < minLetters) return true;

  // Entire input uses only 1 or 2 distinct letters (e.g. "aaaa", "jkjkj", "jjkk", "hhkh", "ああああ")
  const uniqueLetters = new Set(letters.map((c) => c.toLowerCase())).size;
  if (letters.length >= 4 && uniqueLetters <= 2) return true;

  // 4+ identical characters in a row anywhere with no meaningful words left
  const words = extractUnicodeWords(trimmed);
  if (words.length === 0) return true;

  // Check if all extracted words are meaningless / mash / placeholders
  let meaningfulWordCount = 0;
  for (const word of words) {
    const lw = word.toLowerCase();
    if (hasLongIdenticalCharRun(lw)) continue;
    if (lw.length >= 4 && hasRepeatedChunkPattern(lw)) continue;

    if (LATIN_ONLY_WORD_RE.test(lw)) {
      if (ALLOWED_CONSONANT_TERMS.has(lw)) {
        meaningfulWordCount++;
        continue;
      }
      if (isKeyboardMashLatinWord(lw)) continue;
      if (lw.length >= 2) meaningfulWordCount++;
    } else {
      // Non-Latin or accented script word (e.g. "Estudié", "जावा", "読書した")
      // Reject only if it's a single repeated glyph (e.g. "ああああ" or "कककक")
      const uniq = new Set(lw).size;
      if (lw.length >= 4 && uniq <= 2 && !CJK_OR_THAI_CHAR_RE.test(lw)) continue;
      if (lw.length >= 3 && uniq === 1) continue;
      meaningfulWordCount++;
    }
  }

  return meaningfulWordCount === 0;
}

export const CHECK_IN_RANDOM_INPUT_MESSAGE =
  'Please write a short note about what you did while learning (avoid random keyboard text or repeated letters).';

export const CHECK_IN_OPTIONAL_RANDOM_INPUT_MESSAGE =
  'Write a brief meaningful note here, or leave this optional field blank.';
