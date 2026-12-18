/** Kana, how they're read, a memory trick for each basic shape, look-alikes, and real words to read. */

export type Script = 'hira' | 'kata';
export interface Kana {
  k: string;
  /** The usual romaji, then other accepted spellings. */
  r: string[];
  script: Script;
  /** basic = the 46, daku = が/ぱ etc., combo = きゃ etc. */
  set: 'basic' | 'daku' | 'combo';
  /** Row id, like 'hira-ka': kana are taught a row at a time. */
  row: string;
  tip: string;
}

export const SCRIPT_NAME: Record<Script, string> = { hira: 'Hiragana', kata: 'Katakana' };

const BASIC_ROWS: [string, string, string][] = [
  ['a', 'あいうえお', 'a i u e o'],
  ['ka', 'かきくけこ', 'ka ki ku ke ko'],
  ['sa', 'さしすせそ', 'sa shi su se so'],
  ['ta', 'たちつてと', 'ta chi tsu te to'],
  ['na', 'なにぬねの', 'na ni nu ne no'],
  ['ha', 'はひふへほ', 'ha hi fu he ho'],
  ['ma', 'まみむめも', 'ma mi mu me mo'],
  ['ya', 'やゆよ', 'ya yu yo'],
  ['ra', 'らりるれろ', 'ra ri ru re ro'],
  ['wa', 'わをん', 'wa wo n'],
];
const DAKU_ROWS: [string, string, string, string][] = [
  ['ga', 'がぎぐげご', 'ga gi gu ge go', 'k'],
  ['za', 'ざじずぜぞ', 'za ji zu ze zo', 's'],
  ['da', 'だぢづでど', 'da ji zu de do', 't'],
  ['ba', 'ばびぶべぼ', 'ba bi bu be bo', 'h'],
  ['pa', 'ぱぴぷぺぽ', 'pa pi pu pe po', 'h'],
];
const COMBO_ROWS: [string, string, string][] = [
  ['kya', 'き', 'ky'], ['sha', 'し', 'sh'], ['cha', 'ち', 'ch'], ['nya', 'に', 'ny'], ['hya', 'ひ', 'hy'], ['mya', 'み', 'my'],
  ['rya', 'り', 'ry'], ['gya', 'ぎ', 'gy'], ['ja', 'じ', 'j'], ['bya', 'び', 'by'], ['pya', 'ぴ', 'py'],
];
/** Other spellings people type. */
const ALT: Record<string, string[]> = {
  し: ['si'], ち: ['ti'], つ: ['tu'], ふ: ['hu'], を: ['o'], ん: ['nn'], じ: ['zi'], ぢ: ['di', 'zi'], づ: ['du', 'dzu'],
  しゃ: ['sya'], しゅ: ['syu'], しょ: ['syo'], ちゃ: ['tya'], ちゅ: ['tyu'], ちょ: ['tyo'], じゃ: ['jya', 'zya'], じゅ: ['jyu', 'zyu'], じょ: ['jyo', 'zyo'],
};

/* Original memory tricks, matched to the printed shapes. */
const TIPS: Record<string, string> = {
  あ: 'The loop at the bottom is an apple with a stem through it: “a” as in father.',
  い: 'Two strokes standing side by side, like two eels: “i” sounds like “ee”.',
  う: 'A bent back under a heavy bag: “uuh!”',
  え: 'Someone running with one leg kicked out, off to exercise: “e” as in exercise.',
  お: 'Like あ, but with a ball flying off to the right: “oh, there it goes!”',
  か: 'A dancer with one arm out and a kick: “ka-pow!” The small stroke on the right is the kick.',
  き: 'Looks like an old key: two teeth on top, the handle below.',
  く: 'An open beak: “ku-ku” says the cuckoo.',
  け: 'A keg standing next to its tap.',
  こ: 'Two koi fish swimming one above the other.',
  さ: 'Like き with one line fewer: one tooth of the key snapped off, how sad.',
  し: 'A fishing hook: she caught a fish.',
  す: 'A straw with a loop in it: “suu”, slurping soup.',
  せ: 'A mouth with one big tooth, ready to say something.',
  そ: 'One zigzag thread: sewing, “so, so, so”.',
  た: 'The left part looks like a “t” and the right like a small “a”: t-a, ta.',
  ち: 'Like a 5: a cheerleader’s puffed-out chest. さ bulges left, ち bulges right.',
  つ: 'One big wave: tsu, as in tsunami.',
  て: 'A bent arm holding out a tray: “te” is also the Japanese word for hand.',
  と: 'A big toe with a splinter in it.',
  な: 'A person praying by a cross with a knotted rope: “na-na”, not now.',
  に: 'A leg on the left and a bent knee on the right: “ni” for knee.',
  ぬ: 'Noodles with a loop at the end: “nu”. め has no loop.',
  ね: 'A cat by a post, its tail curled into a loop: “ne” as in neko (cat).',
  の: 'A no-entry sign: one curve with a slash through it. No!',
  は: 'A post on the left, and a cross with a loop on the right: “ha!” ほ has one extra line on top.',
  ひ: 'A wide grin: “hee hee”.',
  ふ: 'Mount Fuji with snow blowing off it: fu.',
  へ: 'A low hill: “heh, easy to climb”.',
  ほ: 'は with an extra bar on top: “ho ho ho” is bigger than “ha”.',
  ま: 'Two bars on a pole with a loop at the bottom: mama’s hair tied up.',
  み: 'Like a lucky 21: “Who won? Mi!” (me).',
  む: 'A cow’s face with a curly tail and a horn on the right: “moo”.',
  め: 'An eye with make-up: “me” is the Japanese word for eye. No loop, unlike ぬ.',
  も: 'A fishing hook with two worms on it: you catch more fish with more worms.',
  や: 'A yak’s head with one horn sticking up.',
  ゆ: 'A unique fish, seen from the side.',
  よ: 'A hand holding a yo-yo string with a loop at the bottom.',
  ら: 'A rabbit sitting up, with one ear on top: “ra”.',
  り: 'Two reeds by a river, the right one longer.',
  る: 'A route that ends in a loop. ろ has no loop.',
  れ: 'Someone by a post kicking a leg outwards. ね ends in a loop, わ curves in.',
  ろ: 'る without the loop: a plain road.',
  わ: 'A post and one big round curve: “wa, so round!” No loop, unlike ね.',
  を: 'Someone stepping into water: “whoa!” Used only as a small grammar word, and sounds like “o”.',
  ん: 'Looks like a handwritten “n”, and that’s exactly what it is.',
  ア: 'An axe head with its handle: “a” for axe, but say it “ah”.',
  イ: 'An easel seen from the side: “ee”.',
  ウ: 'A hat with a point, over う’s curve. “Ooh, nice hat.”',
  エ: 'A steel beam, the kind an engineer uses.',
  オ: 'Someone with one arm out and a leg kicked back: “oh no, I’m falling!”',
  カ: 'か without the small extra stroke.',
  キ: 'The top half of き: just the key’s teeth.',
  ク: 'A cook’s hat with a long side: “ku”. ワ is wider, with no point sticking out.',
  ケ: 'A tilted letter K that lost its way.',
  コ: 'Two corners of a box: a corner is “ko”.',
  サ: 'A saddle with two legs hanging down.',
  シ: 'A smiling face: the long stroke goes UP, and the two dots stack downwards. “She” is smiling.',
  ス: 'A swimmer diving down to the left with a leg out: “su”.',
  セ: 'Nearly the same as せ: still a mouth with something to say.',
  ソ: 'One dot and a long stroke going DOWN: a needle sewing. ン’s stroke goes up.',
  タ: 'ク with a dash inside: a tasty bite in the middle.',
  チ: 'A cheerleader with both arms straight out.',
  ツ: 'Two dots side by side and a stroke going DOWN: つ’s wave, falling. シ goes up.',
  テ: 'A telephone pole with wires: te.',
  ト: 'A totem pole with one branch.',
  ナ: 'A knife: “na”. One line straight across.',
  ニ: 'Two lines. “Ni” is the Japanese word for two.',
  ヌ: 'ス with a slash through it: chopsticks crossing noodles.',
  ネ: 'A necktie on a hanger, with the ends spread out.',
  ノ: 'One slash, like the line through a no-entry sign.',
  ハ: 'Two strokes falling apart, laughing: “ha ha”.',
  ヒ: 'A heel and a foot, seated: “hee”.',
  フ: 'A flag blowing in the wind: “fuu”.',
  ヘ: 'The same low hill as へ.',
  ホ: 'A pole with rays coming off it: holy!',
  マ: 'A mouth open wide, calling “mama!”',
  ミ: 'Three lines. Three missiles flying: “mi”.',
  ム: 'A cow’s nose from the side: “moo”.',
  メ: 'An X marking the spot: “meet me here”.',
  モ: 'も with its hook straightened out: still more worms.',
  ヤ: 'や with the curves made straight: the same yak.',
  ユ: 'A U-boat: a submarine with a flat deck.',
  ヨ: 'A comb, or a backwards E with three teeth: “yo!”',
  ラ: 'A rapper’s flat cap with a brim: “ra”.',
  リ: 'り made straight: the same two reeds.',
  ル: 'Two roots spreading out from a tree.',
  レ: 'One stroke bent upwards, like a ray bouncing off the floor.',
  ロ: 'A square robot’s head.',
  ワ: 'A wine glass without a stem: “wa”. Wider and flatter than ク.',
  ヲ: 'ワ with an extra line: “wo”. You’ll almost never see it.',
  ン: 'One dot and a stroke going UP: “nnn”, lifting something heavy. ソ goes down.',
};

export const toKata = (s: string): string => s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));

function build(): Kana[] {
  const out: Kana[] = [];
  const add = (script: Script, h: string, r: string, set: Kana['set'], row: string, tip: string) => {
    const k = script === 'hira' ? h : toKata(h);
    out.push({ k, r: [r, ...(ALT[h] ?? [])], script, set, row: `${script}-${row}`, tip: TIPS[k] ?? tip });
  };
  const basic = (s: Script) => BASIC_ROWS.forEach(([row, ks, rs]) => [...ks].forEach((k, i) => add(s, k, rs.split(' ')[i], 'basic', row, '')));
  const daku = (s: Script) =>
    DAKU_ROWS.forEach(([row, ks, rs, from]) =>
      [...ks].forEach((k, i) => {
        const t = (x: string) => (s === 'hira' ? x : toKata(x));
        const r = rs.split(' ')[i], b = t(k.normalize('NFD')[0]);
        const same = k === 'ぢ' || k === 'づ' ? ` It’s rare, and sounds the same as ${t(k === 'ぢ' ? 'じ' : 'ず')}.` : '';
        add(s, k, r, 'daku', row, row === 'pa' ? `${b} with a small circle: the h sound pops into a p.` : `${b} with two small dashes: the ${from} sound becomes ${r.replace(/[aiueo]$/, '')}.${same}`);
      }),
    );
  const combo = (s: Script) =>
    COMBO_ROWS.forEach(([row, k, r]) =>
      ['ゃ', 'ゅ', 'ょ'].forEach((y, i) => {
        const t = (x: string) => (s === 'hira' ? x : toKata(x));
        add(s, k + y, r + 'auo'[i], 'combo', row, `${t(k)} with a small ${t(y)}: squeeze them into one quick sound. The small size is the clue.`);
      }),
    );
  // the order new kana are taught in: the useful ones first, the squeezed-together ones last
  basic('hira');
  daku('hira');
  basic('kata');
  daku('kata');
  combo('hira');
  combo('kata');
  return out;
}
export const KANA: Kana[] = build();
const BY_K = new Map(KANA.map((x) => [x.k, x]));
export const kana = (k: string): Kana => BY_K.get(k)!;
export const isKana = (k: string): boolean => BY_K.has(k);

/** Groups that are easy to mix up. */
const ALIKE =
  'あお いり うつ えん きさち くへ けはほ こに しつ すむ せや そて たな ぬめね ねれわ のめぬ まもほ みむ ゆよ らちろう るろ をち ' +
  'アマム イトリ ウワフラ エユコ オホネ カヤク キチテ クタケワ コユヨロ シツンソ スヌク セヤヒ ソンリノ ナメチ ニコミ ヌスメ ノメソ ハルヘ モチヨ ラウフ ルレハ ロコ ヲラフ';
export const LOOKALIKE: Record<string, string[]> = {};
for (const g of ALIKE.split(' '))
  for (const a of g)
    for (const b of g) {
      const xs = (LOOKALIKE[a] ??= []);
      if (a !== b && !xs.includes(b)) xs.push(b);
    }

/** What sets apart the pairs people mix up most. */
const PAIR_TIP: Record<string, string> = {
  シツ: 'シ: dots stacked, long stroke goes up. ツ: dots side by side, long stroke comes down.',
  ソン: 'ソ: the long stroke comes down from the top. ン: the long stroke sweeps up from the bottom.',
  さち: 'さ bulges to the left, ち bulges to the right.',
  ぬめ: 'ぬ ends in a loop, め doesn’t.',
  るろ: 'る ends in a loop, ろ doesn’t.',
  ねれ: 'ね ends in a loop, れ kicks outwards.',
  ねわ: 'ね ends in a loop, わ is just a round curve.',
  れわ: 'れ kicks outwards at the end, わ curves inwards.',
  はほ: 'ほ has an extra bar on top, は doesn’t.',
  きさ: 'き has two bars, さ has one.',
  クワ: 'ク has a point sticking out at the top left, ワ is flat on top.',
  クタ: 'タ has a small dash inside, ク is empty.',
  ウワ: 'ウ has a little stroke on top, ワ doesn’t.',
  スヌ: 'ヌ has a stroke crossing through, ス doesn’t.',
  コユ: 'ユ’s bottom line sticks out to the right, コ’s doesn’t.',
  アマ: 'ア’s second stroke is long and curves down, マ’s is a short dash.',
  あお: 'お has a separate dash at the top right.',
};
export const pairTip = (a: string, b: string): string => PAIR_TIP[a + b] ?? PAIR_TIP[b + a] ?? '';

/* ---------------- words ---------------- */

export interface Word {
  w: string;
  en: string;
  /** Kana in it, one per sound (きゃ is one; っ and ー are kept as they are). */
  units: string[];
  script: Script;
}
/** Splits a word into kana, keeping きゃ etc. together. */
export function units(w: string): string[] {
  const out: string[] = [];
  for (const c of w) {
    if (/[ゃゅょャュョ]/.test(c) && out.length) out[out.length - 1] += c;
    else out.push(c);
  }
  return out;
}

const HIRA_WORDS =
  'いえ house|あお blue|あい love|うえ above|いいえ no|かお face|あき autumn|いけ pond|えき station|かい shell|きく to listen|あか red|こえ voice|いす chair|すし sushi|さけ salmon|あさ morning|しお salt|せかい world|うそ lie|かさ umbrella|おかし sweets|たけ bamboo|くち mouth|つき moon|て hand|とけい clock|ちかてつ subway|いと thread|くつ shoes|ねこ cat|いぬ dog|にく meat|なつ summer|さかな fish|おかね money|なに what|はな flower|ひと person|ふね ship|へそ belly button|ほし star|はこ box|ひこうき aeroplane|まち town|みみ ear|むし insect|あめ rain|もも peach|うみ sea|のみもの drink|やま mountain|ゆき snow|よる night|やさい vegetables|ふゆ winter|さくら cherry blossom|とり bird|くるま car|れきし history|しろ white|くすり medicine|さる monkey|わたし I, me|にわ garden|ほん book|せんせい teacher|みかん mandarin|でんわ phone|かぎ key|みぎ right (direction)|ごはん rice, meal|げんき energetic|みず water|かぜ wind|ぞう elephant|ともだち friend|でんしゃ train|まど window|ぼうし hat|かばん bag|ぶた pig|たべもの food|さんぽ a walk|えんぴつ pencil|てんぷら tempura|きって stamp|がっこう school|ざっし magazine|おちゃ tea|いしゃ doctor|しゃしん photo|きょう today|べんきょう study|やきゅう baseball|りょこう travel|ぎゅうにゅう milk|じゅぎょう lesson|ひゃく hundred|としょかん library|あかちゃん baby|びょういん hospital|りょうり cooking|きんぎょ goldfish|にんじゃ ninja|おねがいします please|ありがとう thank you|こんにちは hello';
const KATA_WORDS =
  'アイス ice cream|ケーキ cake|キス kiss|コアラ koala|スキー skiing|タクシー taxi|テスト test|ソース sauce|ネクタイ necktie|ナイフ knife|テニス tennis|カヌー canoe|ノート notebook|コーヒー coffee|ハム ham|トマト tomato|メモ memo|ミルク milk|カメラ camera|ホテル hotel|ワイン wine|レモン lemon|サラダ salad|メロン melon|ライオン lion|ロシア Russia|タイヤ tyre|ユーモア humour|ヨット yacht|マスク mask|トイレ toilet|ラーメン ramen|アメリカ America|フランス France|カナダ Canada|クラス class|サッカー football|ロケット rocket|ペン pen|パン bread|バス bus|ゲーム game|テレビ TV|ピアノ piano|ドア door|ギター guitar|ズボン trousers|ベッド bed|ペット pet|ポスト post box|バナナ banana|ビデオ video|プール pool|ガム chewing gum|ハンバーガー hamburger|スーパー supermarket|アパート apartment|デパート department store|エレベーター lift|ゴルフ golf|スプーン spoon|ダンス dance|ロボット robot|ドイツ Germany|インド India|コップ cup|シャツ shirt|ジュース juice|チョコ chocolate|シャワー shower|ニュース news|キャベツ cabbage|ジョギング jogging|キャンプ camping|コンピューター computer|スケジュール schedule|メニュー menu|ショップ shop|バーベキュー barbecue';
const parse = (s: string, script: Script): Word[] =>
  s.split('|').map((x) => {
    const i = x.indexOf(' '), w = x.slice(0, i);
    return { w, en: x.slice(i + 1), units: units(w), script };
  });
export const WORDS: Word[] = [...parse(HIRA_WORDS, 'hira'), ...parse(KATA_WORDS, 'kata')];
