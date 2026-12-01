/**
 * Hard music questions: no options to pick from, you write the answer.
 * Built from the same facts as the multiple-choice lessons (passed in from film.ts).
 */
import type { Written } from './written';

const FEEL = ['audience', 'feel', 'tense', 'tension', 'suspense', 'mood', 'nervous', 'scared', 'fear', 'uneas', 'excit', 'urgen', 'emotion', 'sad', 'calm', 'happ', 'danger', 'warm', 'joy', 'comfort', 'lonel', 'isolat', 'fragile', 'small', 'tender', 'lov', 'grief', 'unstable', 'climax'];
const TENSE = ['tense', 'tension', 'suspense', 'nervous', 'uneas', 'scared', 'fear', 'danger', 'anxious', 'worried', 'unsettl'];
const JOY = ['warm', 'joy', 'happ', 'comfort', 'cheer', 'love', 'safe', 'relax'];
const sub = (s: string) => `<span class="sub">${s}</span>`;
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/* ---------------- key vocabulary: name the term ---------------- */

const ALT: Record<string, string[]> = {
  'Pedal tone (drone)': ['pedal', 'drone'],
  'Timbre / instrumentation': ['timbre', 'instrumentation'],
  'Pitch / register': ['pitch', 'register'],
  Dissonant: ['dissonan'],
  Consonant: ['consonan'],
};
const nameTerm = (q: string, term: string): Written => ({
  q,
  points: [{ label: 'the right term', any: ALT[term] ?? [term.toLowerCase()] }],
  model: term,
  words: [1, 5],
});
export const hardVocab = (terms: { t: string; d: string }[], scenes: [string, string][]): Written[] => [
  ...terms.map((t) => nameTerm(`${t.d}.${sub('Type the word.')}`, t.t)),
  ...scenes.map(([scene, term]) => nameTerm(`${scene}${sub('Type the word for this.')}`, term)),
];

/* ---------------- elements and mood ---------------- */

const MOOD_WORDS: Record<string, { el: string[]; tense: string[]; warm: string[] }> = {
  Tempo: { el: ['tempo'], tense: ['slow', 'unpredict', 'speed', 'faster', 'accelerat', 'irregular'], warm: ['moderate', 'fast', 'steady', 'danc', 'upbeat', 'lively'] },
  Dynamics: { el: ['dynamic'], tense: ['quiet', 'sudden', 'loud', 'sting', 'soft', 'silen'], warm: ['full', 'swell', 'gradual', 'crescendo', 'loud'] },
  Instrumentation: { el: ['instrument', 'timbre'], tense: ['low', 'tremolo', 'dissonan', 'unusual', 'strange', 'out of tune'], warm: ['woodwind', 'orchestra', 'familiar', 'string', 'piano', 'flute', 'violin'] },
  Harmony: { el: ['harmony', 'harmonies', 'chord'], tense: ['dissonan', 'minor', 'unresolved', 'clash'], warm: ['consonan', 'major', 'resolv'] },
  Texture: { el: ['texture'], tense: ['sparse', 'dense', 'chaotic', 'thin', 'single', 'isolated'], warm: ['rich', 'layer', 'balanced', 'full', 'thick'] },
  'Pitch / register': { el: ['pitch', 'register'], tense: ['high', 'low', 'shrill'], warm: ['mid', 'middle', 'singable', 'comfortable'] },
  Articulation: { el: ['articulation'], tense: ['staccato', 'short', 'detached', 'jagged'], warm: ['legato', 'smooth', 'connected'] },
};
export const hardMood = (rows: [string, string, string][]): Written[] =>
  rows.flatMap(([el, tense, warm]) => {
    const w = MOOD_WORDS[el], name = el.toLowerCase();
    const make = (mood: string, choice: string, any: string[], feel: string[]): Written => ({
      q: `Write a full sentence: how could a composer use <b>${name}</b> to build <b>${mood}</b>?${sub('Name the element, the specific choice and the effect.')}`,
      points: [
        { label: 'names the element', any: w.el },
        { label: 'a specific choice that fits', any },
        { label: 'the effect on the audience', any: feel },
      ],
      model: `The ${name} could be ${lower(choice)}, so the audience feels ${mood}.`,
    });
    return [make('tension', tense, w.tense, TENSE), make('warmth and joy', warm, w.warm, JOY)];
  });

/* ---------------- what the music is doing ---------------- */

const FUNC_WORDS: [RegExp, string[]][] = [
  [/^Signalling/, ['leitmotif', 'signal', 'character', 'place', 'recurring']],
  [/^Setting the mood/, ['mood', 'atmosphere']],
  [/tension$/, ['tension', 'suspense', 'releas']],
  [/^Foreshadowing/, ['foreshadow', 'hint', 'warn']],
  [/^Establishing/, ['setting', 'place', 'time', 'culture', 'period', 'location']],
  [/^Guiding/, ['guid', 'emotion', 'against', 'contrast', 'opposite']],
];
const REASON = ['audience', 'feel', 'know', 'tell', 'show', 'understand', 'sense', 'sensing', 'hint', 'warn', 'mood', 'atmosphere', 'where', 'time', 'culture', 'hear', 'see', 'theme', 'build', 'release', 'because', 'emotion'];
export const hardFunc = (scenes: [string, string, string][]): Written[] =>
  scenes.map(([scene, fn, why]) => ({
    q: `${scene}${sub('What is the music doing, and how do you know? Write a full sentence.')}`,
    points: [
      { label: 'the right function', any: FUNC_WORDS.find(([re]) => re.test(fn))![1] },
      { label: 'explains why', any: REASON },
    ],
    model: `${fn}. ${why}`,
    words: [6, 200],
  }));

/* ---------------- history ---------------- */

interface FilmFact {
  film: string;
  year: number;
  who: string;
  did: string;
  matters: string;
}
const WHY: Record<string, string[]> = {
  'The Jazz Singer': ['talkie', 'synchron', 'recorded', 'live'],
  'King Kong': ['template', 'orchestra', 'symphon', 'hollywood', 'leitmotif', 'wagner'],
  Psycho: ['unsettl', 'abstract', 'dissonan', 'shriek', 'scary', 'uneas'],
  Jaws: ['orchestra', 'reviv', 'leitmotif', 'ostinato'],
  'Star Wars': ['orchestra', 'reviv', 'leitmotif'],
  'Blade Runner': ['synth', 'electronic', 'textur'],
  Inception: ['hybrid', 'electronic', 'digital', 'blend', 'combin'],
};
const surname = (who: string) => who.split(' ').pop()!.toLowerCase();
export const hardHist = (films: FilmFact[]): Written[] => [
  ...films
    .filter((f) => f.film !== 'Star Wars')
    .map((f): Written => {
      const pair = f.film === 'Jaws';
      return {
        q: `${f.did}.${sub(`Which film${f.who ? ', composer' : ''} and year?`)}`,
        points: [
          { label: 'the film', any: pair ? ['jaws', 'star wars'] : [f.film.toLowerCase(), f.film.replace('The ', '').toLowerCase()] },
          ...(f.who ? [{ label: 'the composer', any: [surname(f.who)] }] : []),
          { label: 'the year', any: pair ? ['1975', '1977'] : [String(f.year)] },
        ],
        model: `${f.film}${f.who ? `, ${f.who}` : ''}, ${f.year}`,
        words: [2, 20],
      };
    }),
  ...films.map(
    (f): Written => ({
      q: `<b>${f.film}</b>${sub(`Give the year${f.who ? ', the composer' : ''} and why its music matters. Full sentence.`)}`,
      points: [
        { label: 'the year', any: [String(f.year)] },
        ...(f.who ? [{ label: 'the composer', any: [surname(f.who)] }] : []),
        { label: 'why it matters', any: WHY[f.film] },
      ],
      model: `${f.film} (${f.year})${f.who ? `, ${f.who}` : ''}. ${f.did}. ${f.matters}.`,
    }),
  ),
];

/* ---------------- element, choice, effect: fix a weak answer ---------------- */

interface AnswerFact {
  el: string;
  choice: string;
  full: string;
  noEffect: string;
  noChoice: string;
}
const EL_WORDS: Record<string, string[]> = {
  instrumentation: ['instrument', 'timbre'],
  tempo: ['tempo'],
  dynamics: ['dynamic'],
  harmony: ['harmony', 'chord'],
  articulation: ['articulation', 'legato'],
  'pitch / register': ['pitch', 'register'],
  texture: ['texture'],
};
const CHOICE_WORDS: Record<string, string[]> = {
  'low tremolo strings': ['tremolo', 'low'],
  'gradually speeds up': ['speed', 'faster', 'accelerat'],
  'a long crescendo': ['crescendo', 'louder'],
  'dissonant, unresolved chords': ['dissonan', 'unresolved', 'minor', 'clash'],
  'smooth legato strings': ['legato', 'smooth', 'connected'],
  'a very high register': ['high'],
  'a single, sparse melody line': ['single', 'sparse', 'thin', 'one'],
  'a slow tempo': ['slow'],
};
export const hardWrite = (answers: AnswerFact[]): Written[] =>
  answers.flatMap((x) =>
    [x.noChoice, x.noEffect].map((weak) => ({
      q: `A student writes: <span class="quote">“${weak}”</span>${sub(`Rewrite it as a strong answer about <b>${x.el}</b>: element, choice, effect.`)}`,
      points: [
        { label: 'names the element', any: EL_WORDS[x.el] },
        { label: 'a specific choice', any: CHOICE_WORDS[x.choice] },
        { label: 'the effect on the audience', any: FEEL },
      ],
      model: x.full,
    })),
  );

/* ---------------- milestones: everything from memory ---------------- */

export const hardRecall = (films: FilmFact[]): Written[] => [
  ...films.map(
    (f): Written => ({
      q: `Write everything you know about the <b>${f.year}</b> film music milestone.${sub(`Film${f.who ? ', composer' : ''}, what was new, why it matters.`)}`,
      points: [
        { label: 'the film', any: [f.film.toLowerCase(), f.film.replace('The ', '').toLowerCase()] },
        ...(f.who ? [{ label: 'the composer', any: [surname(f.who)] }] : []),
        { label: 'what was new and why it matters', any: WHY[f.film] },
      ],
      model: `${f.film} (${f.year})${f.who ? `, ${f.who}` : ''}. ${f.did}. ${f.matters}.`,
      words: [8, 300],
    }),
  ),
  {
    q: `List <b>all eight</b> milestones in order, from the silent era to hybrid scoring, with the years.${sub('Give a film or a description for each.')}`,
    points: [
      { label: 'the silent era', any: ['silent', 'pianist', 'organist'] },
      ...films.map((f, i) => ({ label: `milestone ${i + 2} and its year`, any: [`${f.film.replace('The ', '').toLowerCase()} ${f.year}`, `${f.year} ${f.film.toLowerCase()}`, `${f.year} ${f.film.replace('The ', '').toLowerCase()}`] })),
    ],
    model: `Silent era (1895–1927), live pianists and organists → ${films.map((f) => `${f.film} (${f.year})`).join(' → ')}.`,
    words: [10, 400],
  },
  {
    q: `Compare the scores of <b>King Kong</b> and <b>Psycho</b>.${sub('Composers, what each sounded like, and what each one changed.')}`,
    points: [
      { label: 'King Kong’s composer', any: ['steiner'] },
      { label: 'Psycho’s composer', any: ['herrmann', 'herman'] },
      { label: 'King Kong’s sound', any: ['symphon', 'orchestra', 'lush', 'leitmotif', 'wagner'] },
      { label: 'Psycho’s sound', any: ['dissonan', 'shriek', 'screech', 'unsettl', 'abstract'] },
    ],
    model:
      'Max Steiner’s King Kong (1933) used a lush, symphonic Hollywood sound with leitmotifs inspired by Wagner, setting the template for orchestral scoring. Bernard Herrmann’s Psycho (1960) used shrieking, dissonant strings instead of a melody, showing film music could be unsettling and abstract.',
    words: [12, 400],
  },
  {
    q: `Explain how film music changed from <b>John Williams</b> to <b>Hans Zimmer</b>.${sub('Include the 1982 milestone in between.')}`,
    points: [
      { label: 'Williams and the orchestra', any: ['orchestra', 'symphon'] },
      { label: 'the 1982 film or composer', any: ['blade runner', 'vangelis'] },
      { label: 'synthesizers', any: ['synth', 'electronic'] },
      { label: 'hybrid scoring', any: ['hybrid', 'blend', 'combin', 'mix'] },
    ],
    model:
      'In the 1970s John Williams revived the full orchestra with leitmotifs in Jaws and Star Wars. In 1982 Vangelis scored Blade Runner with synthesizers, creating new textures. Hans Zimmer (Inception, 2010) combines both in hybrid scoring: orchestra blended with electronic sound design.',
    words: [12, 400],
  },
];

/* ---------------- written answers: several elements at once ---------------- */

const el = (label: string, any: string[]) => ({ label, any });
export const HARD_ESSAYS: Written[] = [
  {
    q: `A character walks alone through a dark, empty house. Use <b>three different elements</b> to build suspense, with the effect.`,
    points: [
      el('an instrument, harmony or dynamics choice', ['tremolo', 'low', 'dissonan', 'minor', 'unresolved', 'quiet', 'sting']),
      el('a texture choice', ['texture', 'sparse', 'thin', 'single', 'layer']),
      el('a tempo or articulation choice', ['tempo', 'slow', 'speed', 'staccato', 'articulation']),
      el('the effect on the audience', TENSE),
    ],
    model:
      'The instrumentation uses very quiet, low tremolo strings, so the audience feels nervous. The texture is sparse, with a single line, so the character seems isolated. The tempo is slow and unpredictable, so the suspense builds because nobody knows what is coming.',
    words: [15, 400],
  },
  {
    q: `The same picnic scene is scored <b>twice</b>: once as joyful, once as threatening. Describe the harmony and register in each.`,
    points: [
      el('joyful harmony', ['major', 'consonan', 'resolv']),
      el('threatening harmony', ['minor', 'dissonan', 'unresolved', 'clash']),
      el('names pitch / register', ['register', 'pitch']),
      el('a register choice for threat', ['low', 'high']),
      el('both effects', JOY),
    ],
    model:
      'Joyful: consonant, major chords in a comfortable mid register, so the audience feels warm and happy. Threatening: dissonant, unresolved chords with a very low register, so the audience feels that danger is coming even though the picture looks safe.',
    words: [15, 400],
  },
  {
    q: `A hero’s <b>leitmotif</b> is first heard in triumph, then after a defeat. Explain how the composer could change it and why.`,
    points: [
      el('it is a recurring theme for a character', ['recurring', 'return', 'same theme', 'theme', 'character']),
      el('a change in harmony or key', ['minor', 'key', 'dissonan', 'harmony']),
      el('a change in tempo or dynamics', ['slow', 'quiet', 'tempo', 'dynamic', 'soft']),
      el('a change in instruments', ['solo', 'brass', 'strings', 'instrument', 'piano', 'flute', 'orchestra']),
      el('why: it shows how the story changed', ['develop', 'change', 'show', 'story', 'lost', 'sad', 'defeat']),
    ],
    model:
      'A leitmotif is a recurring theme linked to the hero. In triumph it plays loudly on bold brass in a major key. After the defeat it returns slow and quiet in a minor key on solo strings. The audience still recognises the character, and the change shows how the story has developed.',
    words: [15, 400],
  },
  {
    q: `Explain the difference between an <b>ostinato</b>, a <b>pedal tone</b> and a <b>hit point</b>, with an example of each.`,
    points: [
      el('ostinato: a repeated pattern', ['repeat', 'pattern', 'over and over']),
      el('an ostinato example', ['jaws', 'shark', 'two note', 'chase']),
      el('pedal tone: a held note', ['held', 'hold', 'sustain', 'one note', 'drone']),
      el('hit point: timed to the action', ['timed', 'exact', 'match', 'moment', 'line up', 'lines up', 'sync']),
      el('a hit point example', ['cymbal', 'crash', 'fall', 'stairs', 'door', 'scale', 'punch']),
    ],
    model:
      'An ostinato is a short pattern repeated over and over, like the two notes in Jaws. A pedal tone is one note, often low, held under changing chords, like a cello note under a tense conversation. A hit point is music timed to match an exact moment of action, like a cymbal crash when someone falls.',
    words: [20, 400],
  },
  {
    q: `Plan the music for a <b>chase that ends in safety</b>. Explain how you build the tension and then release it.`,
    points: [
      el('tempo in the chase', ['tempo', 'faster', 'speed', 'accelerat']),
      el('dynamics in the chase', ['crescendo', 'louder', 'dynamic', 'loud']),
      el('articulation or ostinato', ['staccato', 'ostinato', 'articulation', 'detached']),
      el('a resolved ending', ['resolv', 'consonan', 'major']),
      el('the effect of the ending', ['relief', 'calm', 'safe', 'settled', 'ease', 'release', 'relax']),
    ],
    model:
      'In the chase the tempo gets faster, staccato brass plays an ostinato, and the dynamics rise in a long crescendo, so the audience feels urgency. When the hero is safe the music resolves onto a calm, consonant major chord, which releases the tension and gives a feeling of relief.',
    words: [15, 400],
  },
  {
    q: `“Film music is only decoration.” <b>Disagree</b>, using at least three functions of a soundtrack with examples.`,
    points: [
      el('foreshadowing', ['foreshadow', 'hint', 'warn']),
      el('mood or tension', ['mood', 'atmosphere', 'tension', 'suspense']),
      el('setting, time or culture, or character', ['setting', 'culture', 'period', 'leitmotif', 'character']),
      el('a specific example', ['jaws', 'star wars', 'vader', 'hedwig', 'psycho', 'taiko', 'shakuhachi', 'drone', 'bagpipe']),
      el('the audience’s feelings or understanding', ['audience', 'feel', 'understand', 'emotion']),
    ],
    model:
      'Film music is never only decoration. It can foreshadow danger, like a low drone growing under a happy picnic. It builds tension, like the ostinato in Jaws. It establishes setting and culture, like taiko drums for feudal Japan, and a leitmotif such as Darth Vader’s tells us about a character. Each choice shapes what the audience feels and understands.',
    words: [20, 400],
  },
  {
    q: `Cheerful music plays over a frightening scene. Explain <b>why a composer would do this</b> and describe two specific musical choices.`,
    points: [
      el('the music goes against the picture', ['against', 'contrast', 'opposite', 'clash', 'different', 'mismatch']),
      el('one cheerful choice', ['major', 'consonan', 'bouncy', 'upbeat', 'danc', 'fast']),
      el('another specific choice', ['legato', 'flute', 'woodwind', 'piano', 'high', 'steady', 'singable', 'register', 'staccato', 'texture']),
      el('the effect (more disturbing)', ['disturb', 'uneas', 'unsettl', 'creepy', 'wrong', 'scar', 'uncomfortable']),
    ],
    model:
      'Music that goes against the picture guides the audience’s emotions. A bouncy, consonant major melody with a steady tempo on a high flute sounds innocent, so the contrast makes the frightening scene feel even more disturbing.',
    words: [15, 400],
  },
  {
    q: `A film moves from <b>feudal Japan</b> to <b>a future city</b>. Explain how instrumentation and texture could show the change.`,
    points: [
      el('instruments for Japan', ['taiko', 'shakuhachi', 'koto']),
      el('instruments for the future', ['synth', 'electronic', 'digital']),
      el('texture', ['texture', 'layer', 'sparse', 'dense', 'thin', 'rich']),
      el('it tells us place and time', ['place', 'time', 'setting', 'culture', 'period', 'where', 'when']),
    ],
    model:
      'For feudal Japan the instrumentation is a solo shakuhachi flute and taiko drums with a sparse texture. For the future city it changes to synthesizers in a dense, layered texture, as in Blade Runner. The audience understands the new place and time before anyone speaks.',
    words: [15, 400],
  },
];
