import { describe, expect, it } from 'vitest';
import { checkJp, normJp, romajiToKana } from '../src/japanese/kana';

describe('romaji and kana', () => {
  it('converts romaji', () => {
    expect(romajiToKana('takai')).toBe('たかい');
    expect(romajiToKana('kippu')).toBe('きっぷ');
    expect(romajiToKana('shinbun')).toBe('しんぶん');
    expect(romajiToKana("kin'en")).toBe('きんえん');
    expect(romajiToKana('chotto matte')).toBe('ちょっと まって');
    expect(romajiToKana('sanbyakuen')).toBe('さんびゃくえん');
    expect(romajiToKana('ichiban')).toBe('いちばん');
  });
  it('matches katakana, romaji and long vowels', () => {
    expect(normJp('コーヒー')).toBe(normJp('koohii'));
    expect(normJp('セーター')).toBe(normJp('se-ta-'));
    expect(normJp('とうきょう')).toBe(normJp('tōkyō'));
    expect(normJp('おおきい')).toBe(normJp('ookii'));
    expect(normJp('Tシャツ')).toBe(normJp('ｔしゃつ'));
  });
  it('checks exact answers and key points', () => {
    expect(checkJp('takakatta desu', { exact: ['たかかったです'] }).right).toBe(true);
    expect(checkJp('takai desu', { exact: ['たかかったです'] }).right).toBe(false);
    const pts = { points: [{ label: 'より', any: ['より'] }, { label: 'cheap', any: ['やすい', '安い'] }] };
    expect(checkJp('このシャツはあのシャツより安いです', pts).right).toBe(true);
    expect(checkJp('kono shatsu wa ano shatsu yori yasui desu', pts).right).toBe(true);
    expect(checkJp('このシャツはやすいです', pts).right).toBe(false);
  });
});
