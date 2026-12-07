/**
 * Japanese test prep: Unit 2 かいもの, Phase 2. Built from the class vocab list, kanji sheets,
 * 第12課・第13課 slides and the two task sheets (writing: restaurant blog post; speaking: choosing clothes).
 * Typed answers can be kana, kanji or romaji (see kana.ts).
 */
import { F, R, pick, type Diff } from '../math/core';
import { dealt } from '../music/film';
import type { Problem, Topic } from '../math/topics';
import type { JpSpec } from './kana';

const GROUP = 'Japanese test prep';
const shuffle = <T>(a: T[]): T[] => [...a].sort(() => Math.random() - 0.5);
const listen = (jp: string) => `<button type="button" class="say" data-say="${jp.replace(/<[^>]+>/g, '')}">▶ Listen</button>`;
const mq = (s: string) => `<div class="mq jpq">${s}</div>`;
const TYPE = 'Type in Japanese or romaji.';

function choice(inst: string, q: string, right: string, wrong: string[], why: string): Problem {
  const choices = shuffle([right, ...shuffle([...new Set(wrong)].filter((w) => w !== right)).slice(0, 3)]);
  return { inst, q, lhs: '', ans: F(0), kind: 'choice', choices, correct: choices.indexOf(right), work: [{ l: '', r: '', full: '' }, { l: '', r: '', why, full: right }] };
}
function typed(inst: string, q: string, jp: JpSpec, model: string, why: string, sentence = false): Problem {
  return {
    inst,
    q,
    lhs: '',
    ans: F(0),
    kind: 'jp',
    jp,
    model,
    words: sentence ? [1, 400] : [1, 12],
    work: [{ l: '', r: '', full: '' }, { l: '', r: '', why: `${why} ${listen(model)}`, full: model }],
  };
}

/* ---------------- vocabulary (class list + 第12・13課 + colours and sizes for the speaking task) ---------------- */

type V = [jp: string, en: string, kanji?: string];
const VOCAB: V[] = [
  ['かばん', 'bag'], ['かさ', 'umbrella'], ['とけい', 'watch / clock', '時計'], ['ふく', 'clothes', '服'], ['スカート', 'skirt'], ['くつした', 'socks'],
  ['はんずぼん', 'shorts'], ['Tシャツ', 'T-shirt'], ['ワンピース', 'dress'], ['くつ', 'shoes'], ['ベルト', 'belt'], ['ぼうし', 'hat'], ['マフラー', 'scarf (winter)'],
  ['ジャケット', 'jacket'], ['カーディガン', 'cardigan'], ['セーター', 'sweater'], ['ながずぼん', 'trousers'], ['アクセサリー', 'accessories'], ['みずぎ', 'swimsuit'],
  ['ねだん', 'price', '値段'], ['おつり', 'change (money back)'], ['プレゼント', 'present'], ['レジぶくろ', 'shopping bag (plastic)'], ['エコバッグ', 'eco bag'],
  ['デパート', 'department store'], ['スーパー', 'supermarket'], ['レストラン', 'restaurant'], ['みせ', 'shop', '店'],
  ['あかい', 'red', '赤い'], ['あおい', 'blue', '青い'], ['しろい', 'white', '白い'], ['くろい', 'black', '黒い'], ['きいろい', 'yellow'], ['みどり', 'green'], ['ちゃいろい', 'brown'], ['ピンク', 'pink'], ['むらさき', 'purple'], ['グレー', 'grey'],
  ['サイズ', 'size'], ['ちょうどいい', 'just right (fits)'], ['おおきすぎます', 'is too big'], ['ちいさすぎます', 'is too small'],
  ['カジュアル', 'casual'], ['クール', 'cool (style)'], ['シンプル', 'simple'], ['スポーティー', 'sporty'], ['おしゃれな', 'fashionable'], ['かっこいい', 'cool, stylish'], ['かわいい', 'cute'],
  ['たかい', 'expensive', '高い'], ['やすい', 'cheap', '安い'], ['あたらしい', 'new', '新しい'], ['ふるい', 'old', '古い'], ['おもい', 'heavy', '重い'], ['かるい', 'light (weight)', '軽い'],
  ['おいしい', 'delicious'], ['つまらない', 'boring'], ['ひまな', 'free (not busy)', '暇な'], ['べんりな', 'convenient'], ['しんせつな', 'kind', '親切な'], ['にぎやかな', 'lively'], ['しずかな', 'quiet', '静かな'],
  ['あまい', 'sweet', '甘い'], ['からい', 'spicy', '辛い'], ['ひろい', 'spacious', '広い'], ['せまい', 'cramped, narrow', '狭い'], ['たいへんな', 'tough, hard'],
  ['うります', 'to sell', '売ります'], ['えらびます', 'to choose', '選びます'], ['さがします', 'to look for', '探します'], ['はらいます', 'to pay', '払います'],
  ['しちゃくします', 'to try on clothes', '試着します'], ['きめます', 'to decide', '決めます'], ['ちゅうもんします', 'to order', '注文します'], ['くらべます', 'to compare', '比べます'],
  ['うりきれます', 'to sell out', '売り切れます'], ['へんぴんします', 'to return (an item)', '返品します'], ['こうかんします', 'to exchange', '交換します'], ['あいます', 'to fit (size)', '合います'],
  ['きます', 'to wear (top half)', '着ます'], ['はきます', 'to wear (bottom half, shoes)'], ['かいます', 'to buy', '買います'], ['かいものします', 'to go shopping', '買い物します'],
  ['しょくじします', 'to have a meal', '食事します'], ['ほしい', 'want (a thing)', '欲しい'], ['あいています', 'is open', '開いています'], ['しまっています', 'is closed', '閉まっています'],
  ['まいにち', 'every day', '毎日'], ['しゅうまつ', 'weekend', '週末'], ['へいじつ', 'weekday', '平日'], ['ていしょく', 'set meal', '定食'], ['ぎゅうどん', 'beef bowl', '牛丼'],
  ['ぎゅうにく', 'beef', '牛肉'], ['ぶたにく', 'pork', '豚肉'], ['とりにく', 'chicken', '鶏肉'], ['さかな', 'fish', '魚'], ['たまご', 'egg', '卵'], ['やさい', 'vegetables', '野菜'],
  ['どちら', 'which (of two)'], ['いちばん', 'the most, number one', '一番'], ['ごちゅうもんは？', 'What would you like to order?'], ['しょうしょうおまちください', 'Please wait a moment'],
];
const vocabEx = ([jp, , k]: V) => [jp, ...(k ? [k] : []), jp.replace(/な$/, '')];

function vocab(d: Diff): Problem {
  return dealt(`jp-vocab@${d}`, VOCAB, (v) => {
    const [jp, en] = v;
    const others = shuffle(VOCAB.filter((o) => o !== v));
    if (d === 'easy') return choice('What does this mean?', mq(`<b>${jp}</b>`), en, others.map((o) => o[1]), `${jp} = ${en}.`);
    if (d === 'medium') return choice('Which is the Japanese for this?', mq(`<b>${en}</b>`), jp, others.map((o) => o[0]), `${en} = ${jp}.`);
    return typed(`Type the Japanese. ${TYPE}`, mq(`<b>${en}</b>`), { exact: vocabEx(v) }, jp, `${en} = ${jp}.`);
  });
}

/* ---------------- kanji (かんじ１・２) ---------------- */

type K = [kanji: string, reading: string, en: string];
const KANJI: K[] = [
  ['百', 'ひゃく', 'hundred'], ['千', 'せん', 'thousand'], ['万', 'まん', 'ten thousand'], ['円', 'えん', 'yen'], ['大きい', 'おおきい', 'big'], ['多い', 'おおい', 'many'],
  ['小さい', 'ちいさい', 'small'], ['店', 'みせ', 'shop'], ['高い', 'たかい', 'expensive / tall'], ['安い', 'やすい', 'cheap'], ['古い', 'ふるい', 'old'], ['買う', 'かう', 'to buy'],
  ['何本', 'なんぼん', 'how many (long things)'], ['何時', 'なんじ', 'what time'], ['何分', 'なんぷん', 'how many minutes'], ['上', 'うえ', 'above, on top'], ['右', 'みぎ', 'right'],
  ['後ろ', 'うしろ', 'behind'], ['会う', 'あう', 'to meet'], ['前', 'まえ', 'in front, before'], ['行く', 'いく', 'to go'], ['下', 'した', 'below, under'],
];
function kanji(d: Diff): Problem {
  return dealt(`jp-kanji@${d}`, KANJI, (k) => {
    const [kj, rd, en] = k;
    const others = shuffle(KANJI.filter((o) => o !== k));
    if (d === 'easy') return choice('What does this kanji word mean?', mq(`<span class="kj">${kj}</span>`), en, others.map((o) => o[2]), `${kj}（${rd}） = ${en}.`);
    if (d === 'medium') return choice('How do you read this?', mq(`<span class="kj">${kj}</span>`), rd, [...others.map((o) => o[1]), rd.replace('ん', 'う'), rd + 'い'].filter((w) => w !== rd), `${kj} is read ${rd} (${en}).`);
    return typed(`Type the reading. ${TYPE}`, mq(`<span class="kj">${kj}</span><span class="sub">${en}</span>`), { exact: [rd] }, rd, `${kj} is read ${rd}.`);
  });
}

/* ---------------- prices ---------------- */

const DIG = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
const KDIG = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const HUND: Record<number, string> = { 1: 'ひゃく', 3: 'さんびゃく', 6: 'ろっぴゃく', 8: 'はっぴゃく' };
const THOU: Record<number, string> = { 1: 'せん', 3: 'さんぜん', 8: 'はっせん' };
/** How a price is read, with the sound changes (さんびゃく, ろっぴゃく, はっせん…). */
export function readYen(n: number): string {
  const m = Math.floor(n / 10000), t = Math.floor(n / 1000) % 10, h = Math.floor(n / 100) % 10, te = Math.floor(n / 10) % 10, u = n % 10;
  return (
    (m ? DIG[m] + 'まん' : '') +
    (t ? (THOU[t] ?? DIG[t] + 'せん') : '') +
    (h ? (HUND[h] ?? DIG[h] + 'ひゃく') : '') +
    (te ? (te === 1 ? '' : DIG[te]) + 'じゅう' : '') +
    (u ? DIG[u] : '') +
    'えん'
  );
}
const kanjiYen = (n: number) => {
  const part = (d: number, k: string) => (d ? (d === 1 && k !== '万' ? '' : KDIG[d]) + k : '');
  const m = Math.floor(n / 10000), t = Math.floor(n / 1000) % 10, h = Math.floor(n / 100) % 10, te = Math.floor(n / 10) % 10;
  return (m ? KDIG[m] + '万' : '') + part(t, '千') + part(h, '百') + part(te, '十') + '円';
};
/** Readings with the sound changes left out: the usual mistakes. */
const naive = (n: number) => readYen(n).replace('さんびゃく', 'さんひゃく').replace('ろっぴゃく', 'ろくひゃく').replace('はっぴゃく', 'はちひゃく').replace('さんぜん', 'さんせん').replace('はっせん', 'はちせん');
function price(d: Diff): Problem {
  let n: number;
  do n = d === 'easy' ? R(1, 9) * 100 + (Math.random() < 0.5 ? 0 : R(1, 9) * 10) : d === 'medium' ? R(1, 9) * 1000 + R(0, 9) * 100 : R(1, 9) * 10000 + R(0, 9) * 1000 + R(0, 9) * 100 + R(0, 9) * 10;
  while (d !== 'easy' && !/[368]/.test(String(n)) && Math.random() < 0.7); // mostly practise the tricky digits
  const rd = readYen(n);
  const q = d === 'medium' ? mq(`<span class="kj">${kanjiYen(n)}</span>`) : mq(`<span class="kj">${n.toLocaleString('en')}円</span>`);
  const why = `${n.toLocaleString('en')}円 is ${rd}. Watch for the sound changes: 300 さんびゃく, 600 ろっぴゃく, 800 はっぴゃく, 3,000 さんぜん, 8,000 はっせん.`;
  if (d === 'hard') return typed(`How do you say this price? ${TYPE}`, q, { exact: [rd] }, rd, why);
  const wrong = new Set([naive(n)].filter((w) => w !== rd));
  for (const k of [100, 1000, 10, 200, 2000, 20, 300]) {
    if (wrong.size >= 3) break;
    const m = n + (Math.random() < 0.5 ? k : -k);
    if (m > 0) wrong.add(readYen(m));
  }
  wrong.delete(rd);
  return choice('How do you say this price?', q, rd, [...wrong], why);
}

/* ---------------- adjective and noun forms (第12課) ---------------- */

type Adj = [plain: string, en: string, kind: 'i' | 'na' | 'n'];
const ADJ: Adj[] = [
  ['たかい', 'expensive', 'i'], ['やすい', 'cheap', 'i'], ['おおきい', 'big', 'i'], ['ちいさい', 'small', 'i'], ['あたらしい', 'new', 'i'], ['ふるい', 'old', 'i'], ['おいしい', 'delicious', 'i'],
  ['かわいい', 'cute', 'i'], ['あつい', 'hot', 'i'], ['さむい', 'cold', 'i'], ['たのしい', 'fun', 'i'], ['むずかしい', 'difficult', 'i'], ['いそがしい', 'busy', 'i'], ['からい', 'spicy', 'i'],
  ['あまい', 'sweet', 'i'], ['ひろい', 'spacious', 'i'], ['いい', 'good', 'i'], ['かっこいい', 'cool', 'i'],
  ['きれい', 'pretty / clean', 'na'], ['しずか', 'quiet', 'na'], ['にぎやか', 'lively', 'na'], ['ゆうめい', 'famous', 'na'], ['べんり', 'convenient', 'na'], ['ひま', 'free', 'na'],
  ['しんせつ', 'kind', 'na'], ['かんたん', 'easy', 'na'], ['おしゃれ', 'fashionable', 'na'], ['シンプル', 'simple', 'na'], ['あめ', 'rain', 'n'], ['やすみ', 'a day off', 'n'],
];
type Form = 'neg' | 'past' | 'pastneg' | 'te';
const FORM_EN: Record<Form, string> = { neg: 'not … (present negative)', past: 'was … (past)', pastneg: 'was not … (past negative)', te: '… and (joining form)' };
/** The forms of an adjective/noun: the first of each list is the textbook one, the rest are also accepted. */
function forms(a: Adj): Record<Form, string[]> {
  const [w, , k] = a;
  if (k === 'i') {
    const st = w === 'いい' ? 'よ' : w.endsWith('いい') && w !== 'いい' ? w.slice(0, -2) + 'よ' : w.slice(0, -1);
    return {
      neg: [st + 'くないです', st + 'くありません'],
      past: [st + 'かったです'],
      pastneg: [st + 'くなかったです', st + 'くありませんでした'],
      te: [st + 'くて'],
    };
  }
  return {
    neg: [w + 'じゃありません', w + 'じゃないです', w + 'ではありません'],
    past: [w + 'でした'],
    pastneg: [w + 'じゃありませんでした', w + 'じゃなかったです', w + 'ではありませんでした'],
    te: [w + 'で'],
  };
}
/** Typical wrong forms. */
function wrongForms(a: Adj, f: Form): string[] {
  const [w, , k] = a;
  const ifs = forms([w, '', 'i']), nfs = forms([w, '', 'na']);
  const asI = ifs[f][0], asNa = nfs[f][0];
  const extra: Record<Form, string[]> = {
    neg: [w + 'くないです', w + 'じゃありません', w + 'ないです'],
    past: [w + 'でした', w + 'かったです', w.replace(/い$/, '') + 'でした'],
    pastneg: [w + 'くないでした', w + 'じゃないでした', w.replace(/い$/, '') + 'くないでした'],
    te: [w + 'くて', w + 'で', w + 'て'],
  };
  return [...(k === 'i' ? [asNa] : [asI]), ...extra[f]].filter((x) => !forms(a)[f].includes(x));
}
function adjForm(d: Diff): Problem {
  const pool = d === 'easy' ? ADJ.filter((a) => a[0] !== 'いい' && a[0] !== 'かっこいい') : ADJ;
  const a = pick(pool);
  const f: Form = pick(d === 'easy' ? ['neg', 'past'] : ['neg', 'past', 'pastneg', 'te']);
  const right = forms(a)[f];
  const kind = a[2] === 'i' ? 'い-adjective' : a[2] === 'na' ? 'な-adjective' : 'noun';
  const rule: Record<Form, string> = {
    neg: a[2] === 'i' ? 'い-adjectives: drop い, add くないです.' : 'な-adjectives and nouns: add じゃありません.',
    past: a[2] === 'i' ? 'い-adjectives: drop い, add かったです.' : 'な-adjectives and nouns: add でした.',
    pastneg: a[2] === 'i' ? 'い-adjectives: drop い, add くなかったです.' : 'な-adjectives and nouns: add じゃありませんでした.',
    te: a[2] === 'i' ? 'い-adjectives: drop い, add くて.' : 'な-adjectives and nouns: add で.',
  };
  const why = `${a[0]} is a ${kind}. ${rule[f]}${a[0].endsWith('いい') ? ' いい is irregular: it uses よ (よくない, よかった).' : ''}`;
  const q = mq(`<b>${a[0]}</b><span class="sub">${a[1]} → ${FORM_EN[f]}</span>`);
  if (d === 'hard') return typed(`Change the form. ${TYPE}`, q, { exact: right }, right[0], why);
  return choice('Which is the right form?', q, right[0], wrongForms(a, f), why);
}

/* ---------------- sentence patterns (第12・13課 and the task sheets) ---------------- */

interface Blank {
  s: string;
  en: string;
  a: string;
  alt?: string[];
  wrong: string[];
  why: string;
}
const BLANKS: Blank[] = [
  { s: 'このシャツは あのシャツ＿＿ やすいです。', en: 'This shirt is cheaper than that shirt.', a: 'より', wrong: ['のほうが', 'が', 'いちばん'], why: 'A は B より …: A is more … than B.' },
  { s: 'あかいスカート＿＿ かわいいです。', en: 'The red skirt is cuter. (comparing two)', a: 'のほうが', wrong: ['より', 'は', 'いちばん'], why: 'Answering “which of the two?”: A のほうが …' },
  { s: 'この みせで どれ＿＿ いちばん やすいですか。', en: 'Which is the cheapest in this shop?', a: 'が', wrong: ['を', 'は', 'に'], why: '…で どれが いちばん …ですか: question words take が.' },
  { s: 'ジャケットと コートと ＿＿が すきですか。', en: 'Which do you like better, the jacket or the coat?', a: 'どちら', alt: ['どっち'], wrong: ['どれ', 'なに', 'どこ'], why: 'Choosing between two: AとBと どちらが …ですか.' },
  { s: 'この スカートが ＿＿ かわいいです。', en: 'This skirt is the cutest.', a: 'いちばん', alt: ['一番'], wrong: ['より', 'もっと', 'とても'], why: 'The most …: いちばん.' },
  { s: 'あたらしい くつ＿＿ ほしいです。', en: 'I want new shoes.', a: 'が', wrong: ['を', 'に', 'で'], why: 'N が ほしいです.' },
  { s: 'すしを ＿＿たいです。', en: 'I want to eat sushi.', a: 'たべ', alt: ['食べ'], wrong: ['たべる', 'たべて', 'たべます'], why: 'Verb ます-stem + たいです: たべます → たべたいです.' },
  { s: 'デパートへ くつを かい＿＿ いきます。', en: 'I’m going to the department store to buy shoes.', a: 'に', wrong: ['へ', 'を', 'で'], why: 'Place へ (ます-stem) に いきます: going somewhere to do something.' },
  { s: 'こうえんへ さんぽ＿＿ いきます。', en: 'I’m going to the park for a walk.', a: 'に', wrong: ['を', 'で', 'へ'], why: 'Place へ (する noun) に いきます.' },
  { s: 'かわいい＿＿、この ワンピースに します。', en: 'Because it’s cute, I’ll take this dress.', a: 'から', alt: ['ので'], wrong: ['が', 'まで', 'より'], why: 'Reason + から, then the decision.' },
  { s: 'やすかった＿＿、これを かいました。', en: 'It was cheap, so I bought this. (polite reason)', a: 'ので', alt: ['から'], wrong: ['のに', 'けど', 'より'], why: 'ので also gives a reason; it sounds softer than から.' },
  { s: 'これ＿＿ します。', en: 'I’ll take this one. (deciding)', a: 'に', wrong: ['を', 'が', 'で'], why: 'Making a decision: N に します.' },
  { s: 'この シャツは あか＿＿ かわいいです。', en: 'This shirt is red and cute.', a: 'くて', wrong: ['いで', 'で', 'いくて'], why: 'Joining い-adjectives: あかい → あかくて.' },
  { s: 'この レストランは しずか＿＿ きれいです。', en: 'This restaurant is quiet and clean.', a: 'で', wrong: ['くて', 'と', 'が'], why: 'Joining な-adjectives: しずか → しずかで.' },
  { s: 'この ラーメンには たまごが ＿＿います。', en: 'This ramen has egg in it.', a: 'はいって', alt: ['入って'], wrong: ['あって', 'いれて', 'はいり'], why: 'Ingredients: N が はいっています.' },
  { s: 'きのう、すしやさん＿＿ すしを たべました。', en: 'Yesterday I ate sushi at a sushi restaurant.', a: 'で', wrong: ['に', 'へ', 'を'], why: 'Where an action happens: place で + verb.' },
  { s: 'この みせは 11じ＿＿ 9じまで あいています。', en: 'This shop is open from 11 to 9.', a: 'から', wrong: ['まで', 'に', 'で'], why: 'Opening hours: …から …まで あいています.' },
  { s: 'この ふくは おおき＿＿ます。', en: 'These clothes are too big.', a: 'すぎ', wrong: ['すぎる', 'くて', 'かった'], why: 'Too …: drop い, add すぎます (おおきい → おおきすぎます).' },
  { s: 'きのうの パーティーは たのし＿＿です。', en: 'Yesterday’s party was fun.', a: 'かった', wrong: ['い', 'くない', 'でした'], why: 'Past い-adjective: たのしい → たのしかったです.' },
  { s: 'せんしゅうは ひま＿＿＿。', en: 'Last week I was free.', a: 'でした', wrong: ['かったです', 'です', 'くなかったです'], why: 'Past な-adjective: ひま → ひまでした.' },
  { s: 'わたしは しゅう＿＿ いっかい この みせに いきます。', en: 'I go to this shop once a week.', a: 'に', wrong: ['で', 'を', 'が'], why: 'Frequency: しゅうに いっかい (once a week), つきに にかい (twice a month).' },
  { s: 'ぜひ たべて＿＿ ください。', en: 'Please do try it!', a: 'みて', wrong: ['いて', 'きて', 'あって'], why: '〜てみてください: please try (doing) it. Good for a call to action.' },
];
function pattern(d: Diff): Problem {
  return dealt(`jp-pattern@${d}`, BLANKS, (b) => {
    const q = mq(`${b.s.replace(/＿+/, '<span class="blank">＿＿</span>')}<span class="sub">${b.en}</span>`);
    const full = b.s.replace(/＿+/, b.a);
    if (d === 'hard') return typed(`Type the missing part. ${TYPE}`, q, { exact: [b.a, ...(b.alt ?? [])] }, b.a, `${b.why} ${full}`);
    const wrong = d === 'easy' ? b.wrong.slice(0, 2) : b.wrong;
    return choice('Fill in the blank.', q, b.a, wrong, `${b.why} ${full}`);
  });
}

/* ---------------- speaking: choosing clothes for a friend ---------------- */

type Item = { col: string; colEn: string; type: string; price: number; size: string };
const COLS: [string, string][] = [['あかい', 'red'], ['あおい', 'blue'], ['しろい', 'white'], ['くろい', 'black'], ['きいろい', 'yellow']];
const TYPES = ['Tシャツ', 'ジャケット', 'セーター', 'スカート', 'ワンピース', 'ぼうし', 'くつ'];
const STYLE: [string, string, string][] = [['かわいい', 'かわいくて', 'cute'], ['かっこいい', 'かっこよくて', 'cool'], ['おしゃれ', 'おしゃれで', 'fashionable'], ['シンプル', 'シンプルで', 'simple']];
function shop(n: number): Item[] {
  const t = pick(TYPES), cols = shuffle(COLS).slice(0, n);
  const prices = shuffle([R(15, 30), R(31, 50), R(51, 90)].slice(0, n)).map((p) => p * 100);
  return cols.map(([c, e], i) => ({ col: c, colEn: e, type: t, price: prices[i], size: pick(['S', 'M', 'L']) }));
}
const card = (it: Item[]) =>
  `<div class="shop">${it.map((x) => `<div><b>${x.col} ${x.type}</b><span>${x.price.toLocaleString('en')}円 · ${x.size}</span></div>`).join('')}</div>`;
const iname = (x: Item) => `${x.col}${x.type}`;
const nameAny = (x: Item) => [x.col.replace(/い$/, ''), x.colEn];

interface Task {
  q: string;
  points: JpSpec['points'];
  model: string;
  bank: string[];
}
const TASKS: ((d: Diff) => Task)[] = [
  () => {
    const [a, b] = shop(2), cheap = a.price < b.price ? a : b, dear = cheap === a ? b : a;
    return {
      q: `${card([a, b])}Compare them using <b>より</b>: which is cheaper?`,
      points: [{ label: 'より', any: ['より'] }, { label: 'cheap', any: ['やすい', '安い'] }, { label: `the ${cheap.colEn} one first`, any: nameAny(cheap) }],
      model: `${iname(cheap)}は ${iname(dear)}より やすいです。`,
      bank: ['より', 'やすいです', iname(cheap), iname(dear)],
    };
  },
  () => {
    const [a, b] = shop(2), dear = a.price > b.price ? a : b;
    return {
      q: `${card([a, b])}Your teacher asks: どちらが たかいですか。 Answer with <b>のほうが</b>.`,
      points: [{ label: 'のほうが', any: ['のほうが', 'の方が'] }, { label: 'expensive', any: ['たかい', '高い'] }, { label: `the ${dear.colEn} one`, any: nameAny(dear) }],
      model: `${iname(dear)}のほうが たかいです。`,
      bank: ['のほうが', 'たかいです', iname(dear)],
    };
  },
  () => {
    const its = shop(3), cheap = [...its].sort((x, y) => x.price - y.price)[0];
    return {
      q: `${card(its)}Which is the cheapest? Use <b>いちばん</b>.`,
      points: [{ label: 'いちばん', any: ['いちばん', '一番'] }, { label: 'cheap', any: ['やすい', '安い'] }, { label: `the ${cheap.colEn} one`, any: nameAny(cheap) }],
      model: `${iname(cheap)}が いちばん やすいです。`,
      bank: ['いちばん', 'やすいです', 'が', iname(cheap)],
    };
  },
  () => {
    const [x] = shop(1), s = pick(STYLE);
    const te = x.col.replace(/い$/, 'くて');
    return {
      q: `${card([x])}Describe it with <b>two adjectives</b> joined together: its colour and “${s[2]}”.`,
      points: [{ label: `${x.colEn}, joined with 〜くて`, any: [te] }, { label: s[2], any: [s[0]] }],
      model: `この ${x.type}は ${te} ${s[0]}です。`,
      bank: [te, s[0] + 'です', `この ${x.type}は`],
    };
  },
  () => {
    const its = shop(3), fav = pick(its), s = pick(STYLE);
    return {
      q: `${card(its)}Your friend likes <b>${fav.colEn}</b> and wears size <b>${fav.size}</b>. Recommend one and give a reason with <b>から</b>.`,
      points: [
        { label: `the ${fav.colEn} one`, any: nameAny(fav) },
        { label: 'a reason with から / ので', any: ['から', 'ので'] },
        { label: 'a recommendation or decision (にします / がいいです / おすすめ)', any: ['にします', 'がいい', 'おすすめ', 'いいとおもいます'] },
      ],
      model: `ともだちは ${fav.col.replace(/い$/, '')}が すきですから、${iname(fav)}に します。${s[0]}です。`,
      bank: ['すきですから', 'にします', iname(fav), 'ともだちは'],
    };
  },
  () => {
    const [x] = shop(1), big = Math.random() < 0.5;
    return {
      q: `${card([x])}You tried it on. Say it is <b>too ${big ? 'big' : 'small'}</b>.`,
      points: [{ label: big ? 'big' : 'small', any: big ? ['おおき', '大き'] : ['ちいさ', '小さ'] }, { label: 'すぎます (too …)', any: ['すぎ'] }],
      model: `この ${x.type}は ${big ? 'おおきすぎます' : 'ちいさすぎます'}。`,
      bank: [big ? 'おおきすぎます' : 'ちいさすぎます', `この ${x.type}は`],
    };
  },
  () => ({
    q: 'Step 1: ask your partner what <b>colour</b> they like.',
    points: [{ label: 'colour', any: ['いろ', '色'] }, { label: 'like', any: ['すき', '好き'] }, { label: 'question (か)', any: ['か'] }],
    model: 'なにいろが すきですか。',
    bank: ['なにいろ', 'が', 'すきですか'],
  }),
  () => ({
    q: 'Step 1: ask your partner what <b>kind of clothes</b> they like.',
    points: [{ label: 'what kind (どんな)', any: ['どんな'] }, { label: 'clothes / style', any: ['ふく', '服', 'タイプ'] }, { label: 'like … ?', any: ['すきですか', '好きですか'] }],
    model: 'どんな タイプの ふくが すきですか。',
    bank: ['どんな', 'タイプの ふくが', 'すきですか'],
  }),
  () => ({
    q: 'Step 1: ask your partner what <b>size</b> they wear.',
    points: [{ label: 'size', any: ['サイズ'] }, { label: 'which / what', any: ['なん', 'なに', 'どの', 'どれ', '何'] }, { label: 'question (か)', any: ['か'] }],
    model: 'サイズは なんですか。',
    bank: ['サイズは', 'なんですか'],
  }),
  () => {
    const [a, b] = shop(2), s = pick(STYLE);
    return {
      q: `${card([a, b])}Say which one you think is better for your friend, using <b>のほうが</b> and <b>から</b>.`,
      points: [{ label: 'のほうが', any: ['のほうが', 'の方が'] }, { label: 'a reason (から)', any: ['から', 'ので'] }, { label: 'one of them', any: [...nameAny(a), ...nameAny(b)] }],
      model: `${iname(a)}のほうが いいと おもいます。${s[0]}ですから。`,
      bank: ['のほうが', 'いいと おもいます', `${s[0]}ですから`, iname(a)],
    };
  },
];

function speaking(d: Diff): Problem {
  const t = pick(TASKS)(d);
  const help = d === 'easy' ? `<span class="sub">Use: ${shuffle(t.bank).join(' ・ ')}</span>` : d === 'medium' ? `<span class="sub">Include: ${t.points!.map((p) => p.label).join('; ')}</span>` : '';
  return typed(`Say it in Japanese (type it). ${TYPE}`, mq(t.q + help), { points: t.points }, t.model, 'A full answer:', true);
}

/* ---------------- writing: restaurant blog sentences ---------------- */

interface Req {
  ask: string;
  points: NonNullable<JpSpec['points']>;
  model: string;
  /** Phase 2 extras are only asked on medium and hard. */
  p2?: boolean;
}
const REQS: Req[] = [
  { ask: 'An inviting opening: ask readers a question, then say you will introduce a restaurant.', points: [{ label: 'a question to the reader (…か)', any: ['ですか', 'ますか'] }, { label: 'しょうかいします (introduce)', any: ['しょうかい', '紹介'] }], model: 'ラーメンが すきですか。きょうは おいしい ラーメンやさんを しょうかいします！' },
  { ask: 'Say where you ate, with place + で + verb (past).', points: [{ label: 'the place + で', any: ['で'] }, { label: 'a verb in the past (たべました, のみました…)', any: ['たべました', '食べました', 'のみました', '飲みました', 'しょくじしました', '食事しました', 'ちゅうもんしました', '注文しました'] }], model: 'せんしゅうまつ、さくらラーメンで みそラーメンを たべました。' },
  { ask: 'Give the opening and closing times.', points: [{ label: '〜から', any: ['から'] }, { label: '〜まで', any: ['まで'] }, { label: 'is open (あいています)', any: ['あいています', '開いています', 'やっています', 'えいぎょう', '営業'] }], model: 'ひるの 11じから よるの 9じまで あいています。' },
  { ask: 'Say which day it is closed.', points: [{ label: 'a day of the week', any: ['ようび', '曜日'] }, { label: 'closed / day off', any: ['やすみ', '休み', 'しまって', '閉まって'] }], model: 'げつようびは やすみです。' },
  { ask: 'Say how often you go there (a frequency expression).', points: [{ label: 'how often', any: ['しゅうに', 'つきに', 'まいにち', 'まいしゅう', 'まいつき', 'よく', 'ときどき', 'たまに', '毎週', '毎日', '週に', '月に'] }, { label: 'go (いきます)', any: ['いきます', '行きます'] }], model: 'わたしは しゅうに いっかい ぐらい いきます。' },
  { ask: 'Say the price of your recommended dish.', points: [{ label: 'a price in yen', any: ['えん', '円'] }, { label: 'the dish', any: ['ラーメン', 'らーめん', 'すし', 'カレー', 'ていしょく', 'パスタ', 'ピザ', 'ハンバーガー'] }], model: 'みそラーメンは きゅうひゃくえんです。やすいですね！' },
  { ask: 'Recommend one menu item, and say it is the most popular.', points: [{ label: 'おすすめ (recommend)', any: ['おすすめ', 'お勧め', 'お薦め', 'オススメ'] }, { label: 'いちばん', any: ['いちばん', '一番'] }], model: 'おすすめは みそラーメンです。この みせで いちばん にんきが あります。' },
  { ask: 'Describe the atmosphere with two な-adjectives joined by で.', points: [{ label: 'な-adjective + で', any: ['しずかで', 'きれいで', 'にぎやかで', 'おしゃれで', '静かで'] }, { label: 'a second adjective', any: ['です'] }], model: 'みせは しずかで きれいです。' },
  { ask: 'Say the staff are kind.', points: [{ label: 'staff', any: ['てんいん', '店員', 'スタッフ', 'みせのひと', '店の人'] }, { label: 'kind (しんせつ)', any: ['しんせつ', '親切'] }], model: 'てんいんさんは とても しんせつです。' },
  { ask: 'Your experience: when you went, who with, and how you felt (past).', points: [{ label: 'who with (〜と)', any: ['かぞくと', 'ともだちと', '家族と', '友達と', 'ははと', 'ちちと', 'あねと', 'あにと'] }, { label: 'went (いきました)', any: ['いきました', '行きました'] }, { label: 'a past い-adjective (〜かったです)', any: ['かったです'] }], model: 'せんしゅうの どようびに かぞくと いきました。とても たのしかったです。' },
  { ask: 'Call to action: tell readers to go and try it.', points: [{ label: 'ぜひ', any: ['ぜひ', '是非'] }, { label: '〜てください', any: ['てください', 'でください'] }], model: 'みなさんも ぜひ いって みて ください！' },
  { ask: 'Say what is in your dish (ingredients).', points: [{ label: 'はいっています', any: ['はいって', '入って'] }, { label: 'an ingredient', any: ['たまご', 'ぶたにく', 'とりにく', 'ぎゅうにく', 'やさい', 'さかな', 'チーズ', 'ねぎ', '卵', '野菜', '肉'] }], model: 'この ラーメンには たまごと ぶたにくが はいっています。', p2: true },
  { ask: 'Recommend the place and give a reason with ので or から, joining two い-adjectives with くて.', points: [{ label: '〜くて', any: ['くて'] }, { label: 'ので / から', any: ['ので', 'から'] }, { label: 'recommend', any: ['おすすめ', 'お勧め', 'オススメ'] }], model: 'やすくて おいしいので、とても おすすめです。', p2: true },
  { ask: 'Explain why you did NOT order something, with ので or から.', points: [{ label: 'ので / から', any: ['ので', 'から'] }, { label: 'a negative (〜ません / 〜ない)', any: ['ません', 'ない', 'じゃない'] }], model: 'からい たべものが すきじゃないので、カレーは ちゅうもんしませんでした。', p2: true },
  { ask: 'Use a different tense: say you want to go again (〜たいです).', points: [{ label: '〜たいです', any: ['たいです'] }, { label: 'again (また)', any: ['また', '又'] }], model: 'また いきたいです！', p2: true },
  { ask: 'Compare it with another restaurant using より.', points: [{ label: 'より', any: ['より'] }, { label: 'an adjective', any: ['おいしい', 'やすい', 'たかい', 'しずか', 'ひろい', 'にぎやか', '安い', '高い'] }], model: 'この みせは えきの まえの みせより やすくて おいしいです。', p2: true },
];
const COMBOS: [number, number][] = [[1, 2], [5, 6], [11, 12], [9, 10], [7, 13]];

function blog(d: Diff): Problem {
  const pool = d === 'easy' ? REQS.filter((r) => !r.p2) : REQS;
  let r: Req;
  if (d === 'hard' && Math.random() < 0.4) {
    const [i, j] = pick(COMBOS);
    r = { ask: `${REQS[i].ask} Then: ${REQS[j].ask.charAt(0).toLowerCase() + REQS[j].ask.slice(1)}`, points: [...REQS[i].points, ...REQS[j].points], model: `${REQS[i].model}${REQS[j].model}` };
  } else r = pick(pool);
  const help =
    d === 'easy' ? `<span class="sub">Example to adapt: ${r.model}</span>` : d === 'medium' ? `<span class="sub">Include: ${r.points.map((p) => p.label).join('; ')}</span>` : '';
  return typed(`Write a sentence for your restaurant blog. ${TYPE}`, mq(`${r.ask}${help}`), { points: r.points }, r.model, 'An example that does it:', true);
}

export const JP_TOPICS: Topic[] = [
  { id: 'jp-blog', group: GROUP, name: 'Writing: restaurant blog', op: '', sample: '<span class="msamp">おすすめは… ぜひ いってみてください！</span>', gen: (d: Diff = 'medium') => blog(d) },
  { id: 'jp-speak', group: GROUP, name: 'Speaking: choosing clothes', op: '', sample: '<span class="msamp">あかいTシャツのほうが やすいです</span>', gen: (d: Diff = 'medium') => speaking(d) },
  { id: 'jp-pattern', group: GROUP, name: 'Sentence patterns', op: '', sample: '<span class="msamp">より・のほうが・いちばん・から</span>', gen: (d: Diff = 'medium') => pattern(d) },
  { id: 'jp-forms', group: GROUP, name: 'Adjective forms', op: '', sample: '<span class="msamp">たかい → たかかったです</span>', gen: (d: Diff = 'medium') => adjForm(d) },
  { id: 'jp-vocab', group: GROUP, name: 'Unit 2 vocabulary', op: '', sample: '<span class="msamp">しちゃくします · ねだん · セーター</span>', gen: (d: Diff = 'medium') => vocab(d) },
  { id: 'jp-kanji', group: GROUP, name: 'Kanji', op: '', sample: '<span class="msamp">百 千 万 円 高い 安い 店</span>', gen: (d: Diff = 'medium') => kanji(d) },
  { id: 'jp-price', group: GROUP, name: 'Prices (円)', op: '', sample: '<span class="msamp">3,800円 → さんぜんはっぴゃくえん</span>', gen: (d: Diff = 'medium') => price(d) },
];
