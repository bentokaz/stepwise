/**
 * Checking typed Japanese. Answers can be typed in hiragana, katakana, kanji (where a kanji
 * spelling is listed) or romaji; everything is turned into hiragana and lightly normalised
 * (long vowels, small spacing and punctuation) before comparing.
 */

const ROMA: Record<string, string> = {
  kya: 'きゃ', kyu: 'きゅ', kyo: 'きょ', gya: 'ぎゃ', gyu: 'ぎゅ', gyo: 'ぎょ',
  sha: 'しゃ', shu: 'しゅ', sho: 'しょ', shi: 'し', sya: 'しゃ', syu: 'しゅ', syo: 'しょ',
  ja: 'じゃ', ju: 'じゅ', jo: 'じょ', ji: 'じ', jya: 'じゃ', jyu: 'じゅ', jyo: 'じょ', zya: 'じゃ', zyu: 'じゅ', zyo: 'じょ',
  cha: 'ちゃ', chu: 'ちゅ', cho: 'ちょ', chi: 'ち', tya: 'ちゃ', tyu: 'ちゅ', tyo: 'ちょ',
  tsu: 'つ', nya: 'にゃ', nyu: 'にゅ', nyo: 'にょ', hya: 'ひゃ', hyu: 'ひゅ', hyo: 'ひょ',
  bya: 'びゃ', byu: 'びゅ', byo: 'びょ', pya: 'ぴゃ', pyu: 'ぴゅ', pyo: 'ぴょ',
  mya: 'みゃ', myu: 'みゅ', myo: 'みょ', rya: 'りゃ', ryu: 'りゅ', ryo: 'りょ',
  fu: 'ふ', fa: 'ふぁ', fi: 'ふぃ', fe: 'ふぇ', fo: 'ふぉ', ti: 'てぃ', di: 'でぃ', she: 'しぇ', je: 'じぇ', che: 'ちぇ',
  ka: 'か', ki: 'き', ku: 'く', ke: 'け', ko: 'こ', ga: 'が', gi: 'ぎ', gu: 'ぐ', ge: 'げ', go: 'ご',
  sa: 'さ', si: 'し', su: 'す', se: 'せ', so: 'そ', za: 'ざ', zi: 'じ', zu: 'ず', ze: 'ぜ', zo: 'ぞ',
  ta: 'た', te: 'て', to: 'と', tu: 'つ', da: 'だ', de: 'で', do: 'ど', du: 'づ',
  na: 'な', ni: 'に', nu: 'ぬ', ne: 'ね', no: 'の', ha: 'は', hi: 'ひ', hu: 'ふ', he: 'へ', ho: 'ほ',
  ba: 'ば', bi: 'び', bu: 'ぶ', be: 'べ', bo: 'ぼ', pa: 'ぱ', pi: 'ぴ', pu: 'ぷ', pe: 'ぺ', po: 'ぽ',
  ma: 'ま', mi: 'み', mu: 'む', me: 'め', mo: 'も', ya: 'や', yu: 'ゆ', yo: 'よ',
  ra: 'ら', ri: 'り', ru: 'る', re: 'れ', ro: 'ろ', la: 'ら', li: 'り', lu: 'る', le: 'れ', lo: 'ろ',
  wa: 'わ', wo: 'を', a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お', va: 'ゔぁ', vi: 'ゔぃ', vu: 'ゔ', ve: 'ゔぇ', vo: 'ゔぉ',
};
const MACRON: Record<string, string> = { ā: 'aa', ī: 'ii', ū: 'uu', ē: 'ee', ō: 'ou', â: 'aa', î: 'ii', û: 'uu', ê: 'ee', ô: 'ou' };

/** Romaji (any letters in the string) to hiragana; kana and kanji pass through. */
export function romajiToKana(s: string): string {
  s = s.toLowerCase().replace(/[āīūēōâîûêô]/g, (c) => MACRON[c]);
  let out = '';
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (!/[a-z]/.test(c)) {
      out += c === '-' ? 'ー' : c;
      i++;
      continue;
    }
    // small つ for a doubled consonant (kk, tt, tch…)
    if (c !== 'n' && /[bcdfghjkmpqrstvwxyz]/.test(c) && (s[i + 1] === c || (c === 't' && s[i + 1] === 'c'))) {
      out += 'っ';
      i++;
      continue;
    }
    let hit = false;
    for (const len of [3, 2, 1]) {
      const k = s.slice(i, i + len);
      if (ROMA[k]) {
        out += ROMA[k];
        i += len;
        hit = true;
        break;
      }
    }
    if (hit) continue;
    if (c === 'n') {
      // n before a consonant, n', nn or at the end
      out += 'ん';
      i += s[i + 1] === "'" || (s[i + 1] === 'n' && !/[aiueoy]/.test(s[i + 2] ?? '')) ? 2 : 1;
      continue;
    }
    out += c;
    i++;
  }
  return out;
}

const toHira = (s: string) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
const ROW: Record<string, string> = {};
for (const [v, row] of Object.entries({ あ: 'あかさたなはまやらわがざだばぱぁゃ', い: 'いきしちにひみりぎじぢびぴぃ', う: 'うくすつぬふむゆるぐずづぶぷぅゅ', え: 'えけせてねへめれげぜでべぺぇ', お: 'おこそとのほもよろをごぞどぼぽぉょ' }))
  for (const k of row) ROW[k] = v;

/** Hiragana, no spaces or punctuation; ー becomes the vowel it lengthens (so koohii matches コーヒー). */
export function normJp(raw: string): string {
  let s = toHira(romajiToKana(raw.normalize('NFKC'))).replace(/[\s、。,.!?！？「」"'・~〜]/g, '');
  // ー repeats the vowel before it
  s = s.replace(/(.)ー/g, (_, k: string) => k + (ROW[k] ?? ''));
  return s;
}

export interface JpSpec {
  /** Any one of these, exactly (after normalising). */
  exact?: string[];
  /** Or: every key point must appear somewhere (any one spelling each). */
  points?: { label: string; any: string[] }[];
}

export function checkJp(raw: string, spec: JpSpec): { right: boolean; found: { label: string; ok: boolean }[] } {
  const t = normJp(raw);
  if (spec.exact) {
    const right = spec.exact.some((a) => normJp(a) === t);
    return { right, found: [] };
  }
  const found = (spec.points ?? []).map((p) => ({ label: p.label, ok: p.any.some((w) => t.includes(normJp(w))) }));
  return { right: found.every((f) => f.ok), found };
}
