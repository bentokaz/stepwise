/**
 * Learn to code: Python. Eight short lessons for complete beginners.
 * Easy: read a program and pick what it prints. Medium: type what it prints, or fill in the ___ in a
 * program. Hard: write the program yourself (it runs against tests). Every output is worked out by
 * actually running the code (py.ts), so the answers are always right.
 */
import { F, R, pick, type Diff } from '../math/core';
import { dealt } from '../music/film';
import type { Problem, Topic } from '../math/topics';
import { codeBlock, escHTML, expected, normOut, outBlock, type CodeSpec, type CodeTest } from './check';
import { runPy } from './py';

const GROUP = 'Learn to code: Python';
const shuffle = <T>(a: T[]): T[] => [...a].sort(() => Math.random() - 0.5);
const NAMES = ['Ava', 'Kai', 'Mia', 'Leo', 'Zoe', 'Sam', 'Noah', 'Lily', 'Max', 'Ella', 'Ravi', 'Yuki', 'Omar', 'Ivy'];
const FOODS = ['pizza', 'tacos', 'ramen', 'sushi', 'pancakes', 'noodles', 'burgers', 'dumplings', 'curry', 'waffles'];
const PETS = ['cat', 'dog', 'hamster', 'parrot', 'turtle', 'rabbit', 'goldfish', 'lizard'];
const GAMES = ['Level up!', 'Game over', 'You win!', 'Ready?', 'New high score!', 'Go go go!'];
const two = <T>(a: readonly T[]): [T, T] => {
  const [x, y] = shuffle([...a]);
  return [x, y];
};
const q = (s: string) => `"${s}"`;

/** A program to read: the student works out what it prints. */
interface Read {
  code: string;
  inputs?: string[];
  /** Plausible wrong outputs (common mistakes). */
  wrong: string[];
  why: string;
}
/** A program to write. `blank` is the part replaced by ___ on medium. `given` is code already there on hard. */
interface Task {
  task: string;
  ref: string;
  tests?: CodeTest[];
  needs?: { label: string; re: RegExp }[];
  blank: string;
  given?: string;
  why: string;
}

const out = (code: string, inputs?: string[]) => {
  const r = runPy(code, { inputs, prompts: false, echo: false });
  if (r.error) throw new Error(`lesson code failed: ${r.error.type}: ${r.error.msg}\n${code}`);
  return normOut(r.out);
};

const inputNote = (inputs?: string[]) =>
  inputs?.length
    ? `<div class="pyin">When the program asks, the user types ${inputs.map((i) => `<kbd>${escHTML(i)}</kbd>`).join(inputs.length > 1 ? ' then ' : '')}</div>`
    : '';
const shell = (html: string) => `<div class="mq pyq">${html}</div>`;

function predict(r: Read, typed: boolean): Problem {
  const right = out(r.code, r.inputs);
  const q = shell(codeBlock(r.code) + inputNote(r.inputs));
  const model = outBlock(right);
  const work = [{ l: '', r: '', full: '' }, { l: '', r: '', why: r.why, full: model }];
  if (typed) {
    const code: CodeSpec = { mode: 'predict', out: right };
    return { inst: 'What does this program print? Type it exactly, one line per line.', q, lhs: '', ans: F(0), kind: 'code', code, model, work };
  }
  const opts = shuffle([...new Set(r.wrong.map(normOut).filter((w) => w !== right && w !== ''))]).slice(0, 3);
  const choices = shuffle([right, ...opts]).map(outBlock);
  return { inst: 'What does this program print?', q, lhs: '', ans: F(0), kind: 'choice', choices, correct: choices.indexOf(outBlock(right)), work: [work[0], { ...work[1], full: outBlock(right) }] };
}

function write(t: Task, d: Diff): Problem {
  const tests = t.tests ?? [{}];
  const spec: CodeSpec = { mode: 'write', ref: t.ref, tests, needs: t.needs };
  const want = expected(spec);
  const ex = tests[0];
  const exHTML = `<div class="pyex"><span class="eyebrow">${ex.inputs?.length || ex.after ? 'For example' : 'It should print'}</span>${
    ex.inputs?.length
      ? `<div>If the user types ${ex.inputs.map((i) => `<kbd>${escHTML(i)}</kbd>`).join(' then ')}, it prints:</div>`
      : ex.after
        ? `<div>The checker adds <code>${escHTML(ex.after)}</code> after your code. That should print:</div>`
        : ''
  }${outBlock(want[0])}</div>`;
  const fill = d === 'medium';
  if (fill && !t.ref.includes(t.blank)) throw new Error(`blank not in ref: ${t.blank}`);
  spec.start = fill ? t.ref.replace(t.blank, '___') : (t.given ?? '');
  const inst = fill ? 'Replace the ___ so the program works, then run it.' : 'Write the program, then run it.';
  const model = codeBlock(t.ref);
  return {
    inst,
    q: shell(`<div class="pytask">${t.task}</div>${exHTML}`),
    lhs: '',
    ans: F(0),
    kind: 'code',
    code: spec,
    model,
    work: [{ l: '', r: '', full: '' }, { l: '', r: '', why: t.why, full: model }],
  };
}

function lesson(id: string, d: Diff, reads: (() => Read)[], tasks: (() => Task)[]): Problem {
  if (d === 'easy') return dealt(`${id}@easy`, reads, (r) => predict(r(), false));
  if (d === 'medium') return Math.random() < 0.5 ? dealt(`${id}@mr`, reads, (r) => predict(r(), true)) : dealt(`${id}@mw`, tasks, (t) => write(t(), 'medium'));
  return dealt(`${id}@hard`, tasks, (t) => write(t(), 'hard'));
}

const has = (label: string, re: RegExp) => ({ label, re });
const LOOP = has('uses a loop (for or while)', /\b(for|while)\b/);

/* =============== 1. Printing =============== */

const PRINT_READS: (() => Read)[] = [
  () => {
    const f = pick(FOODS);
    return { code: `print("I like ${f}")`, wrong: [`"I like ${f}"`, `I like`, `print I like ${f}`], why: 'print shows the text inside the quotes. The quotes themselves are not shown.' };
  },
  () => {
    const a = R(2, 9), b = R(2, 9);
    return { code: `print(${a} + ${b})`, wrong: [`${a} + ${b}`, `${a}${b}`, `${a * b}`], why: `Numbers without quotes are maths, so Python works out ${a} + ${b} = ${a + b}.` };
  },
  () => {
    const a = R(2, 9), b = R(2, 9);
    return { code: `print("${a}" + "${b}")`, wrong: [`${a + b}`, `${a} + ${b}`, `${a} ${b}`], why: `These are in quotes, so they are text, not numbers. + joins text together: "${a}" + "${b}" is "${a}${b}".` };
  },
  () => {
    const n = R(3, 99);
    return { code: `print("Score:", ${n})`, wrong: [`Score:${n}`, `"Score:", ${n}`, `Score:, ${n}`], why: 'A comma between things in print puts a space between them.' };
  },
  () => {
    const w = pick(['ha', 'na', 'yo', 'la', 'go']), k = R(2, 4);
    return { code: `print("${w}" * ${k})`, wrong: [`${w} * ${k}`, `${w}${k}`, w.repeat(k - 1), Array(k).fill(w).join(' ')], why: `Text times a number repeats the text: "${w}" * ${k} is ${w.repeat(k)}.` };
  },
  () => {
    const a = R(3, 12), b = R(3, 12);
    return { code: `print(${a} * ${b})`, wrong: [`${a + b}`, `${a} * ${b}`, `${a}${b}`], why: `* means multiply in Python: ${a} × ${b} = ${a * b}.` };
  },
  () => {
    const b = R(2, 6), a = R(2, 9) * b;
    return { code: `print(${a} / ${b})`, wrong: [`${a / b}`, `${a} / ${b}`, `${a * b}`], why: `/ divides. Dividing always gives a decimal (a float) in Python, so ${a} / ${b} prints ${a / b}.0, not ${a / b}.` };
  },
  () => {
    const [x, y] = two(GAMES);
    return { code: `print("${x}")\nprint("${y}")`, wrong: [`${x} ${y}`, `${x}${y}`, `${y}\n${x}`], why: 'Each print starts a new line, and the lines run top to bottom.' };
  },
  () => {
    const b = R(3, 5), a = R(2, 5) * b + R(1, b - 1);
    return { code: `print(${a} // ${b}, ${a} % ${b})`, wrong: [`${a % b} ${Math.floor(a / b)}`, `${(a / b).toFixed(1)} ${a % b}`, `${Math.floor(a / b)}${a % b}`], why: `// divides and drops the remainder (${a} // ${b} = ${Math.floor(a / b)}). % gives just the remainder (${a} % ${b} = ${a % b}).` };
  },
];
const PRINT_TASKS: (() => Task)[] = [
  () => {
    const f = pick(FOODS);
    return { task: `Print this message exactly: <b>I love ${f}!</b>`, ref: `print("I love ${f}!")`, blank: `"I love ${f}!"`, why: 'Text goes inside quotes, inside the brackets of print.' };
  },
  () => {
    const a = R(13, 49), b = R(11, 29);
    return {
      task: `Use Python to work out <b>${a} × ${b}</b> and print the answer. Let Python do the maths: use <code>*</code>.`,
      ref: `print(${a} * ${b})`,
      needs: [has('uses * to multiply', /\*/)],
      blank: '*',
      why: 'No quotes, so Python does the maths before printing.',
    };
  },
  () => {
    const k = R(12, 30);
    return {
      task: `Print a line of <b>${k} dashes</b> (-) without typing them all. Hint: text times a number repeats it.`,
      ref: `print("-" * ${k})`,
      needs: [has('uses * to repeat the dash', /\*/)],
      blank: `"-" * ${k}`,
      why: `"-" * ${k} repeats the dash ${k} times.`,
    };
  },
  () => {
    const [x, y] = two(GAMES), n = pick(NAMES);
    return { task: `Print two lines: first <b>${x}</b>, then <b>${n}: ${y}</b>.`, ref: `print("${x}")\nprint("${n}: ${y}")`, blank: `print("${n}: ${y}")`, why: 'Use one print for each line.' };
  },
  () => {
    const n = R(2, 50);
    return {
      task: `Print the word <b>Level</b> and the number <b>${n}</b>, with a comma between them inside print, so it shows <b>Level ${n}</b>.`,
      ref: `print("Level", ${n})`,
      needs: [has('uses a comma in print', /print\(.*,/)],
      blank: `"Level", ${n}`,
      why: 'print("Level", 5) puts a space between the two things for you.',
    };
  },
];

/* =============== 2. Variables =============== */

const VAR_READS: (() => Read)[] = [
  () => {
    const a = R(2, 20), b = R(2, 9);
    return { code: `x = ${a}\nx = x + ${b}\nprint(x)`, wrong: [`${a}`, `${b}`, `x + ${b}`], why: `x starts as ${a}. x = x + ${b} works out ${a} + ${b} and stores ${a + b} back in x.` };
  },
  () => {
    const p = R(2, 9), q = R(10, 30);
    return { code: `a = ${p}\nb = a\na = ${q}\nprint(b)`, wrong: [`${q}`, `${p + q}`, 'a'], why: `b = a copies the value ${p} into b. Changing a afterwards doesn’t change b.` };
  },
  () => {
    const c = R(10, 40), g = R(2, 15), s = R(1, 9);
    return { code: `coins = ${c}\ncoins += ${g}\ncoins -= ${s}\nprint(coins)`, wrong: [`${c + g}`, `${c - s}`, `${c}`, `${c + g + s}`], why: `+= adds to the variable and -= takes away: ${c} + ${g} − ${s} = ${c + g - s}.` };
  },
  () => {
    const p = pick(PETS);
    return { code: `pet = "${p}"\nprint("pet")`, wrong: [p, `"pet"`, `pet = ${p}`], why: 'Quotes make it text, so print("pet") prints the word pet. To print the variable, leave the quotes off: print(pet).' };
  },
  () => {
    const n = R(3, 12);
    return { code: `score = ${n}\nscore * 2\nprint(score)`, wrong: [`${n * 2}`, `score * 2`, `${n}\n${n * 2}`], why: `score * 2 works out ${n * 2} but doesn’t store it anywhere. score is still ${n}. To change it, write score = score * 2.` };
  },
  () => {
    const a = R(11, 15);
    return { code: `age = "${a}"\nprint(age + "1")`, wrong: [`${a + 1}`, `${a} 1`, `age1`], why: `"${a}" has quotes, so it is text. Text + text joins them: "${a}" + "1" is ${a}1.` };
  },
  () => {
    const l = R(3, 6);
    return { code: `lives = ${l}\nlives = lives - 1\nlives = lives - 1\nprint(lives)`, wrong: [`${l - 1}`, `${l}`, `${l + 2}`], why: `Each line takes one away: ${l} → ${l - 1} → ${l - 2}.` };
  },
  () => {
    const [x, y] = two(PETS);
    return { code: `a = "${x}"\nb = "${y}"\na, b = b, a\nprint(a, b)`, wrong: [`${x} ${y}`, `${y} ${y}`, `b a`], why: 'a, b = b, a swaps the two values in one go.' };
  },
];
const VAR_TASKS: (() => Task)[] = [
  () => {
    const n = R(3, 9);
    return {
      task: `Make a variable called <code>lives</code> that stores <b>${n}</b>. Then lose a life by taking 1 away from <code>lives</code>, and print <code>lives</code>.`,
      ref: `lives = ${n}\nlives = lives - 1\nprint(lives)`,
      needs: [has('takes 1 away from lives (instead of typing the answer)', /lives\s*(-=\s*1|=\s*lives\s*-\s*1)/)],
      blank: 'lives - 1',
      why: 'lives = lives - 1 works out the new value and stores it back in lives. lives -= 1 does the same thing.',
    };
  },
  () => {
    const p = R(2, 9), n = R(3, 12);
    return {
      task: `The price of one ticket and how many you buy are already stored. Make a variable <code>total</code> that is the price times the quantity, then print <code>total</code>.`,
      given: `price = ${p}\nquantity = ${n}\n`,
      ref: `price = ${p}\nquantity = ${n}\ntotal = price * quantity\nprint(total)`,
      needs: [has('works out total from price and quantity', /total\s*=.*\b(price|quantity)\b/)],
      blank: 'price * quantity',
      why: 'Use the variable names, not the numbers, so the program still works if the price changes.',
    };
  },
  () => {
    const k = R(5, 25);
    return {
      task: `Start with <code>points = 0</code>. Add <b>${k}</b> to points three times using <code>+=</code>, then print points.`,
      ref: `points = 0\npoints += ${k}\npoints += ${k}\npoints += ${k}\nprint(points)`,
      needs: [has('uses += three times', /(\+=[\s\S]*){3}/)],
      blank: `points += ${k}`,
      why: `points += ${k} means “add ${k} to points”. Three times gives ${3 * k}.`,
    };
  },
  () => {
    const n = pick(NAMES), f = pick(FOODS);
    return {
      task: `The name and food are stored in variables. Print <b>${n} likes ${f}</b> using the variables <code>name</code> and <code>food</code> (don’t type ${n} or ${f} again).`,
      given: `name = "${n}"\nfood = "${f}"\n`,
      ref: `name = "${n}"\nfood = "${f}"\nprint(name, "likes", food)`,
      needs: [has('prints the name and food variables', /print\(.*\bname\b.*\bfood\b/)],
      blank: 'name, "likes", food',
      why: 'Variables have no quotes. print(name, "likes", food) prints the values with spaces between.',
    };
  },
];

/* =============== 3. Input and f-strings =============== */

const NUMS = () => String(R(2, 9));
const INPUT_READS: (() => Read)[] = [
  () => {
    const n = pick(NAMES);
    return { code: `name = input()\nprint("Hi " + name)`, inputs: [n], wrong: ['Hi name', 'Hi', `"Hi " + ${n}`], why: `input() gives back what the user typed, "${n}". Then + joins it onto "Hi ".` };
  },
  () => {
    const v = NUMS();
    return { code: `n = input()\nprint(n + n)`, inputs: [v], wrong: [`${+v * 2}`, `${v} ${v}`, `${v}`], why: `input() always gives text. "${v}" + "${v}" joins the text: ${v}${v}. To do maths, use int(input()).` };
  },
  () => {
    const v = NUMS();
    return { code: `n = int(input())\nprint(n + n)`, inputs: [v], wrong: [`${v}${v}`, `${v} + ${v}`, `${v}`], why: `int() turns the text "${v}" into the number ${v}, so + adds: ${+v * 2}.` };
  },
  () => {
    const n = pick(NAMES);
    return { code: `name = "${n}"\nprint(f"Hello {name}!")`, wrong: ['Hello {name}!', 'Hello name!', `f"Hello ${n}!"`], why: 'The f before the quotes makes it an f-string: {name} is replaced by the value of name.' };
  },
  () => {
    const a = R(2, 9), b = R(2, 9);
    return { code: `a = ${a}\nb = ${b}\nprint(f"{a} + {b} = {a + b}")`, wrong: ['{a} + {b} = {a + b}', `a + b = ${a + b}`, `${a} + ${b} = ${a}${b}`], why: `In an f-string, anything in { } is worked out: {a + b} becomes ${a + b}.` };
  },
  () => {
    const w = pick(PETS);
    return { code: `word = input()\nprint(len(word))`, inputs: [w], wrong: [w, `${w.length + 1}`, `${w.length - 1}`], why: `len() counts the characters: "${w}" has ${w.length}.` };
  },
  () => {
    const a = String(R(10, 15));
    return { code: `age = int(input())\nprint(f"Next year you'll be {age + 1}")`, inputs: [a], wrong: [`Next year you'll be ${a}1`, `Next year you'll be {age + 1}`, `Next year you'll be ${a}`], why: `int() makes ${a} a number, so {age + 1} is ${+a + 1}.` };
  },
];
const INPUT_TASKS: (() => Task)[] = [
  () => ({
    task: 'Ask for a name with <code>input()</code>, then print <b>Hello, NAME!</b> using the name they typed.',
    ref: 'name = input()\nprint(f"Hello, {name}!")',
    tests: shuffle(NAMES).slice(0, 3).map((n) => ({ inputs: [n] })),
    blank: 'input()',
    why: 'name = input() stores what they typed. An f-string puts it into the message.',
  }),
  () => ({
    task: 'Read a whole number with <code>input()</code> and print <b>double</b> it.',
    ref: 'n = int(input())\nprint(n * 2)',
    tests: [{ inputs: [NUMS()] }, { inputs: ['21'] }, { inputs: ['0'] }],
    blank: 'int(input())',
    why: 'int(input()) turns the typed text into a number, so * 2 doubles it (without int you’d get the text twice).',
  }),
  () => ({
    task: 'Read someone’s age and print <b>Next year you will be X</b>, where X is their age plus 1.',
    ref: 'age = int(input())\nprint(f"Next year you will be {age + 1}")',
    tests: [{ inputs: [String(R(9, 15))] }, { inputs: ['99'] }],
    blank: 'age + 1',
    why: 'Convert with int() first, then add 1 inside the f-string braces.',
  }),
  () => ({
    task: 'Read two whole numbers (one <code>input()</code> each) and print their sum.',
    ref: 'a = int(input())\nb = int(input())\nprint(a + b)',
    tests: [{ inputs: [NUMS(), NUMS()] }, { inputs: ['10', '25'] }, { inputs: ['7', '0'] }],
    blank: 'a + b',
    why: 'Each input() reads one thing the user types. Convert both with int() before adding.',
  }),
  () => ({
    task: 'Read a food and print <b>I love FOOD so much!</b> Use an f-string.',
    ref: 'food = input()\nprint(f"I love {food} so much!")',
    tests: shuffle(FOODS).slice(0, 3).map((f) => ({ inputs: [f] })),
    needs: [has('uses an f-string', /\bf["']/)],
    blank: 'f"I love {food} so much!"',
    why: 'Put f before the quotes and the variable inside { }.',
  }),
];

/* =============== 4. If statements =============== */

const IF_READS: (() => Read)[] = [
  () => {
    const n = R(1, 20), t = R(5, 15);
    return { code: `x = ${n}\nif x > ${t}:\n    print("big")\nelse:\n    print("small")`, wrong: [n > t ? 'small' : 'big', 'big\nsmall'], why: `${n} > ${t} is ${n > t ? 'True, so the if part runs' : 'False, so the else part runs'}.` };
  },
  () => {
    const s = R(60, 99);
    const g = s >= 90 ? 'A' : s >= 80 ? 'B' : s >= 70 ? 'C' : 'Keep going';
    return {
      code: `score = ${s}\nif score >= 90:\n    print("A")\nelif score >= 80:\n    print("B")\nelif score >= 70:\n    print("C")\nelse:\n    print("Keep going")`,
      wrong: ['A', 'B', 'C', 'Keep going', 'B\nC'].filter((x) => x !== g),
      why: `Python checks each condition from the top and runs only the first one that is True. ${s} ${g === 'Keep going' ? 'fails every check, so else runs' : `first passes the check for ${g}`}.`,
    };
  },
  () => {
    const n = R(1, 30);
    return { code: `n = ${n}\nif n % 2 == 0:\n    print("even")\nelse:\n    print("odd")`, wrong: [n % 2 ? 'even' : 'odd', `${n % 2}`], why: `n % 2 is the remainder after dividing by 2. For ${n} it’s ${n % 2}, so the number is ${n % 2 ? 'odd' : 'even'}.` };
  },
  () => {
    const p = pick(PETS), cap = p[0].toUpperCase() + p.slice(1);
    return { code: `pet = "${cap}"\nif pet == "${p}":\n    print("found it")\nelse:\n    print("not found")`, wrong: ['found it', 'found it\nnot found'], why: `Capitals matter: "${cap}" and "${p}" are different text, so == is False.` };
  },
  () => {
    const a = R(8, 22);
    return { code: `age = ${a}\nif age >= 13 and age <= 19:\n    print("teen")\nelse:\n    print("not a teen")`, wrong: [a >= 13 && a <= 19 ? 'not a teen' : 'teen'], why: `and needs both sides to be True. ${a} >= 13 is ${a >= 13 ? 'True' : 'False'} and ${a} <= 19 is ${a <= 19 ? 'True' : 'False'}.` };
  },
  () => {
    const t = R(12, 30);
    return { code: `t = ${t}\nif t > 20:\n    print("warm")\nif t > 10:\n    print("not cold")`, wrong: ['warm', 'not cold', 'warm\nnot cold'].filter((x) => x !== out(`t = ${t}\nif t > 20:\n    print("warm")\nif t > 10:\n    print("not cold")`)), why: 'These are two separate ifs (not elif), so Python checks both, and each one that is True prints.' };
  },
  () => {
    const x = R(1, 6);
    return { code: `x = ${x}\nif x > 3:\n    print("a")\n    print("b")\nprint("c")`, wrong: x > 3 ? ['a\nc', 'c', 'a\nb'] : ['a\nb\nc', 'b\nc', 'a\nc'], why: `The indented lines belong to the if. print("c") isn’t indented, so it always runs. ${x} > 3 is ${x > 3 ? 'True' : 'False'}.` };
  },
];
const IF_TASKS: (() => Task)[] = [
  () => ({
    task: 'Read a whole number. Print <b>even</b> if it’s even, otherwise print <b>odd</b>. Hint: <code>n % 2 == 0</code> is True for even numbers.',
    ref: 'n = int(input())\nif n % 2 == 0:\n    print("even")\nelse:\n    print("odd")',
    tests: [{ inputs: [String(R(1, 20) * 2)] }, { inputs: [String(R(1, 20) * 2 + 1)] }, { inputs: ['0'] }],
    needs: [has('uses if', /\bif\b/)],
    blank: 'n % 2 == 0',
    why: '% 2 gives the remainder after dividing by 2: 0 for even numbers, 1 for odd ones.',
  }),
  () => ({
    task: 'Read a temperature (a whole number). Print <b>hot</b> if it’s above 30, <b>warm</b> if it’s above 15, otherwise <b>cold</b>.',
    ref: 't = int(input())\nif t > 30:\n    print("hot")\nelif t > 15:\n    print("warm")\nelse:\n    print("cold")',
    tests: ['35', '30', '20', '15', '3'].map((v) => ({ inputs: [v] })),
    needs: [has('uses if', /\bif\b/)],
    blank: 't > 15',
    why: 'Check the biggest case first. elif is only checked if the conditions above it were False.',
  }),
  () => {
    const pw = pick(['dragon', 'pizza42', 'opensesame', 'banana', 'rocket']);
    return {
      task: `Read a password. If it is <b>${pw}</b>, print <b>Welcome!</b>, otherwise print <b>Wrong password</b>.`,
      ref: `pw = input()\nif pw == "${pw}":\n    print("Welcome!")\nelse:\n    print("Wrong password")`,
      tests: [{ inputs: [pw] }, { inputs: ['hello'] }, { inputs: [pw.toUpperCase()] }],
      needs: [has('uses if', /\bif\b/)],
      blank: `pw == "${pw}"`,
      why: 'Two equals signs == compare. One = would try to store a value instead.',
    };
  },
  () => {
    const t = R(5, 20) * 5;
    return {
      task: `Read a score. If it is <b>${t} or more</b>, print <b>You win!</b>, otherwise print <b>Try again</b>.`,
      ref: `score = int(input())\nif score >= ${t}:\n    print("You win!")\nelse:\n    print("Try again")`,
      tests: [{ inputs: [String(t)] }, { inputs: [String(t - 1)] }, { inputs: [String(t + 7)] }],
      needs: [has('uses if', /\bif\b/)],
      blank: `score >= ${t}`,
      why: `“${t} or more” means >= ${t}. Using > ${t} would make a score of exactly ${t} lose.`,
    };
  },
  () => ({
    task: 'Read a whole number. Print <b>positive</b>, <b>negative</b> or <b>zero</b>.',
    ref: 'n = int(input())\nif n > 0:\n    print("positive")\nelif n < 0:\n    print("negative")\nelse:\n    print("zero")',
    tests: ['8', '-3', '0'].map((v) => ({ inputs: [v] })),
    needs: [has('uses if', /\bif\b/)],
    blank: 'n < 0',
    why: 'Three possible answers means if, elif and else.',
  }),
];

/* =============== 5. Loops =============== */

const LOOP_READS: (() => Read)[] = [
  () => {
    const n = R(3, 5);
    const nums = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i).join('\n');
    return { code: `for i in range(${n}):\n    print(i)`, wrong: [nums(1, n), nums(0, n), `${n}`], why: `range(${n}) counts from 0 up to ${n} but doesn’t include ${n}: that’s ${n} numbers.` };
  },
  () => {
    const a = R(2, 5), b = a + R(2, 4);
    const nums = (x: number, y: number) => Array.from({ length: y - x + 1 }, (_, i) => x + i).join('\n');
    return { code: `for i in range(${a}, ${b}):\n    print(i)`, wrong: [nums(a, b), nums(a + 1, b), nums(0, b - 1)], why: `range(${a}, ${b}) starts at ${a} and stops just before ${b}.` };
  },
  () => {
    const k = R(2, 4), w = pick(['Hip hip hooray!', 'Go team!', 'Jump!', 'Beep']);
    return { code: `for i in range(${k}):\n    print("${w}")`, wrong: [w, Array(k + 1).fill(w).join('\n'), `${w}\n`.repeat(k - 1)], why: `The indented line runs once for each time round the loop: ${k} times.` };
  },
  () => {
    const n = R(3, 6);
    return { code: `total = 0\nfor i in range(1, ${n + 1}):\n    total += i\nprint(total)`, wrong: [`${(n * (n - 1)) / 2}`, `${n}`, `${(n * (n + 1)) / 2 + n + 1}`], why: `i goes 1, 2, … ${n}, and each one is added to total: ${Array.from({ length: n }, (_, i) => i + 1).join(' + ')} = ${(n * (n + 1)) / 2}.` };
  },
  () => {
    const s = R(1, 3), lim = R(20, 60);
    let n = s;
    while (n < lim) n *= 2;
    return { code: `n = ${s}\nwhile n < ${lim}:\n    n *= 2\nprint(n)`, wrong: [`${n / 2}`, `${lim}`, `${n * 2}`], why: `n doubles while it’s less than ${lim}. The loop stops as soon as n reaches ${n}, which is no longer < ${lim}.` };
  },
  () => {
    const w = pick(['cat', 'dog', 'sun', 'fox', 'map']);
    return { code: `for letter in "${w}":\n    print(letter)`, wrong: [w, [...w].join(' '), `${w}\n${w}\n${w}`], why: 'A for loop over text goes through it one character at a time.' };
  },
  () => {
    const c = R(3, 4);
    return { code: `count = ${c}\nwhile count > 0:\n    print(count)\n    count -= 1\nprint("Go!")`, wrong: [Array.from({ length: c + 1 }, (_, i) => c - i).join('\n') + '\nGo!', Array.from({ length: c }, (_, i) => c - i).join('\n'), 'Go!'], why: 'It prints count, then takes 1 away, until count is 0. Then the loop ends and Go! prints.' };
  },
  () => {
    const x = R(2, 5);
    return { code: `total = 0\nfor i in range(3):\n    total += ${x}\n    print(total)`, wrong: [`${3 * x}`, `${x}\n${x}\n${x}`, `0\n${x}\n${2 * x}`], why: 'print is indented, so it runs inside the loop and shows the total each time round.' };
  },
];
const LOOP_TASKS: (() => Task)[] = [
  () => ({
    task: 'Read a whole number <code>n</code> and print the numbers from <b>1 to n</b>, one per line.',
    ref: 'n = int(input())\nfor i in range(1, n + 1):\n    print(i)',
    tests: [{ inputs: [String(R(3, 6))] }, { inputs: ['1'] }, { inputs: ['10'] }],
    needs: [LOOP],
    blank: 'range(1, n + 1)',
    why: 'range(1, n + 1) starts at 1 and stops before n + 1, so it includes n.',
  }),
  () => {
    const k = R(4, 9), w = pick(['Hip hip hooray!', 'Go team!', 'Never give up', 'Coding is fun']);
    return {
      task: `Use a loop to print <b>${w}</b> ${k} times, one per line.`,
      ref: `for i in range(${k}):\n    print("${w}")`,
      needs: [LOOP],
      blank: `range(${k})`,
      why: `range(${k}) makes the loop run ${k} times.`,
    };
  },
  () => ({
    task: 'Read a whole number <code>n</code> and print its times table from 1 to 10, like <b>3 x 1 = 3</b>.',
    ref: 'n = int(input())\nfor i in range(1, 11):\n    print(f"{n} x {i} = {n * i}")',
    tests: [{ inputs: [String(R(2, 9))] }, { inputs: ['12'] }],
    needs: [LOOP],
    blank: 'n * i',
    why: 'i goes from 1 to 10. The f-string builds each line from n, i and n * i.',
  }),
  () => ({
    task: 'Read a whole number <code>n</code>. Count down from n to 1 (one number per line), then print <b>Liftoff!</b>',
    ref: 'n = int(input())\nwhile n > 0:\n    print(n)\n    n -= 1\nprint("Liftoff!")',
    tests: [{ inputs: [String(R(3, 6))] }, { inputs: ['1'] }],
    needs: [LOOP],
    blank: 'n -= 1',
    why: 'Take 1 away each time round, or the loop would never end. Liftoff! is not indented, so it prints once at the end.',
  }),
  () => ({
    task: 'Read a whole number <code>n</code> and print the total of all the numbers from 1 to n. (For 4 that’s 1 + 2 + 3 + 4 = 10.)',
    ref: 'n = int(input())\ntotal = 0\nfor i in range(1, n + 1):\n    total += i\nprint(total)',
    tests: [{ inputs: ['4'] }, { inputs: [String(R(5, 20))] }, { inputs: ['1'] }],
    needs: [LOOP],
    blank: 'total += i',
    why: 'Start total at 0 and add each number to it. Print after the loop, not inside it.',
  }),
];

/* =============== 6. Lists =============== */

const LIST_READS: (() => Read)[] = [
  () => {
    const f = shuffle(FOODS).slice(0, 3);
    return { code: `foods = [${f.map(q).join(', ')}]\nprint(foods[0])`, wrong: [f[1], f[2], `[${q(f[0])}]`], why: `Positions start at 0, so foods[0] is the first item: ${f[0]}.` };
  },
  () => {
    const f = shuffle(PETS).slice(0, 4);
    return { code: `pets = [${f.map(q).join(', ')}]\nprint(pets[-1])`, wrong: [f[0], f[2], 'IndexError'], why: '-1 counts from the end, so pets[-1] is the last item.' };
  },
  () => {
    const f = shuffle(PETS).slice(0, R(2, 4)), n = pick(PETS.filter((p) => !f.includes(p)));
    return { code: `pets = [${f.map(q).join(', ')}]\npets.append("${n}")\nprint(len(pets))`, wrong: [`${f.length}`, `${f.length + 2}`, n], why: `append adds one item to the end, so the list goes from ${f.length} to ${f.length + 1} items.` };
  },
  () => {
    const a = [R(1, 9), R(1, 9), R(1, 9)], d = R(10, 20);
    return { code: `nums = [${a.join(', ')}]\nnums.append(${d})\nprint(nums)`, wrong: [`${[...a, d].join(', ')}`, `[${a.join(', ')}]`, `[${d}, ${a.join(', ')}]`], why: 'Printing a list shows it with its square brackets. append put the new number on the end.' };
  },
  () => {
    const a = [R(1, 9), R(1, 9), R(1, 9)];
    return { code: `nums = [${a.join(', ')}]\nfor x in nums:\n    print(x * 2)`, wrong: [a.join('\n'), `[${a.map((x) => x * 2).join(', ')}]`, a.map((x) => x * 2).join(' ')], why: 'The loop takes each item in turn as x and prints double it, one per line.' };
  },
  () => {
    const a = [R(2, 20), R(2, 20), R(2, 20), R(2, 20)];
    return { code: `scores = [${a.join(', ')}]\nprint(sum(scores), max(scores))`, wrong: [`${Math.max(...a)} ${a.reduce((x, y) => x + y)}`, `${a.reduce((x, y) => x + y)} ${Math.min(...a)}`, `${a.length} ${Math.max(...a)}`], why: 'sum adds up every item and max picks the biggest.' };
  },
  () => {
    const f = shuffle(PETS).slice(0, 3), n = pick(PETS.filter((p) => !f.includes(p)));
    return { code: `pets = [${f.map(q).join(', ')}]\npets[1] = "${n}"\nprint(pets)`, wrong: [`[${[n, f[1], f[2]].map((x) => `'${x}'`).join(', ')}]`, `[${f.map((x) => `'${x}'`).join(', ')}]`, `[${[f[0], f[1], n].map((x) => `'${x}'`).join(', ')}]`], why: 'pets[1] is the second item (positions start at 0), and = replaces it.' };
  },
  () => {
    const f = shuffle(PETS).slice(0, 3), look = Math.random() < 0.5 ? f[R(0, 2)] : pick(PETS.filter((p) => !f.includes(p)));
    return { code: `pets = [${f.map(q).join(', ')}]\nprint("${look}" in pets)`, wrong: [f.includes(look) ? 'False' : 'True', look], why: `in checks whether the item is in the list. ${look} ${f.includes(look) ? 'is' : 'isn’t'}, so it prints ${f.includes(look) ? 'True' : 'False'}.` };
  },
];
const LIST_TASKS: (() => Task)[] = [
  () => {
    const f = shuffle(PETS).slice(0, R(3, 4));
    const given = `pets = [${f.map(q).join(', ')}]\n`;
    return {
      task: 'Use a <code>for</code> loop to print each pet in the list on its own line.',
      given,
      ref: `${given}for pet in pets:\n    print(pet)`,
      needs: [has('uses a for loop', /\bfor\b/)],
      blank: 'print(pet)',
      why: 'for pet in pets: takes each item in turn and stores it in pet.',
    };
  },
  () => {
    const a = Array.from({ length: 5 }, () => R(10, 99));
    const given = `scores = [${a.join(', ')}]\n`;
    return {
      task: 'Print the highest score on one line, then the total of all the scores on the next line. Use <code>max</code> and <code>sum</code>.',
      given,
      ref: `${given}print(max(scores))\nprint(sum(scores))`,
      needs: [has('uses max', /\bmax\(/), has('uses sum', /\bsum\(/)],
      blank: 'sum(scores)',
      why: 'max(list) gives the biggest item and sum(list) adds them all up.',
    };
  },
  () => ({
    task: 'Make an empty list. Read 3 words with <code>input()</code>, <code>append</code> each one to the list, then print the list.',
    ref: 'words = []\nfor i in range(3):\n    words.append(input())\nprint(words)',
    tests: [{ inputs: shuffle(FOODS).slice(0, 3) }, { inputs: shuffle(PETS).slice(0, 3) }],
    needs: [has('uses append', /\.append\(/)],
    blank: 'words.append(input())',
    why: '[] is an empty list. append adds each word to the end.',
  }),
  () => {
    const a = Array.from({ length: 6 }, () => R(1, 25));
    const given = `nums = [${a.join(', ')}]\n`;
    return {
      task: 'Count how many numbers in the list are <b>greater than 10</b>, and print the count.',
      given,
      ref: `${given}count = 0\nfor n in nums:\n    if n > 10:\n        count += 1\nprint(count)`,
      needs: [LOOP],
      blank: 'n > 10',
      why: 'Start a counter at 0 and add 1 every time a number passes the check.',
    };
  },
  () => {
    const f = shuffle(FOODS).slice(0, 3), n = pick(FOODS.filter((x) => !f.includes(x)));
    const given = `menu = [${f.map(q).join(', ')}]\n`;
    return {
      task: `Add <b>${n}</b> to the end of the menu with <code>append</code>, then print the menu, then print how many items it has with <code>len</code>.`,
      given,
      ref: `${given}menu.append("${n}")\nprint(menu)\nprint(len(menu))`,
      needs: [has('uses append', /\.append\(/), has('uses len', /\blen\(/)],
      blank: `menu.append("${n}")`,
      why: 'append changes the list itself. len counts the items.',
    };
  },
];

/* =============== 7. Functions =============== */

const FUNC_READS: (() => Read)[] = [
  () => {
    const k = R(2, 12);
    return { code: `def double(n):\n    return n * 2\n\nprint(double(${k}))`, wrong: [`${k}`, `${k}${k}`, `double(${k})`], why: `double(${k}) runs the function with n = ${k}, and return sends back ${k * 2}.` };
  },
  () => {
    const k = R(2, 6);
    return { code: `def double(n):\n    return n * 2\n\nprint(double(double(${k})))`, wrong: [`${k * 2}`, `${k * 8}`, `${k}`], why: `The inner call happens first: double(${k}) is ${k * 2}, then double(${k * 2}) is ${k * 4}.` };
  },
  () => {
    const n = pick(NAMES);
    return { code: `def greet(name):\n    return "Hi " + name + "!"\n\nprint(greet("${n}"))`, wrong: ['Hi name!', `Hi ${n}`, `greet(${n})`], why: `name becomes "${n}" inside the function, and the joined text is returned and printed.` };
  },
  () => {
    const p = R(2, 9), r = R(2, 9);
    return { code: `def add(a, b):\n    return a + b\n\nx = add(${p}, ${r})\nprint(x * 2)`, wrong: [`${p + r}`, `${p + r * 2}`, `${(p + r) * 4}`], why: `add(${p}, ${r}) returns ${p + r}, which is stored in x. Then x * 2 = ${(p + r) * 2}.` };
  },
  () => ({ code: 'def hello():\n    print("hello")\n\nprint("bye")', wrong: ['hello\nbye', 'hello', 'bye\nhello'], why: 'def only creates the function. Its code doesn’t run until something calls hello().' }),
  () => {
    const n = pick(NAMES);
    return { code: `def cheer():\n    print("Go ${n}!")\n\ncheer()\ncheer()`, wrong: [`Go ${n}!`, `Go ${n}!\nGo ${n}!\nGo ${n}!`, 'cheer()\ncheer()'], why: 'Each call runs the function’s code once, so it prints twice.' };
  },
  () => ({ code: 'def f():\n    print("hi")\n\nx = f()\nprint(x)', wrong: ['hi\nhi', 'hi', 'None'], why: 'f() prints hi, but it has no return, so it gives back None. Then print(x) shows None.' }),
  () => {
    const b = R(2, 5);
    return { code: `def power(n, p=2):\n    return n ** p\n\nprint(power(${b}), power(2, 3))`, wrong: [`${b * 2} 6`, `${b ** 2} 9`, `${b} 8`], why: `p=2 is a default: power(${b}) uses p = 2, giving ${b ** 2}. power(2, 3) is 2 × 2 × 2 = 8.` };
  },
];
const call = (fn: string, args: (string | number)[][]) => args.map((a) => ({ after: `print(${fn}(${a.map((x) => (typeof x === 'string' ? q(x) : x)).join(', ')}))` }));
const FUNC_TASKS: (() => Task)[] = [
  () => ({
    task: 'Write a function <code>square(n)</code> that <b>returns</b> n times n. (Don’t call it or print anything: the checker calls it for you.)',
    ref: 'def square(n):\n    return n * n',
    tests: call('square', [[4], [R(5, 12)], [0], [-3]]),
    needs: [has('defines square with def', /def\s+square\s*\(/), has('uses return', /\breturn\b/)],
    blank: 'return n * n',
    why: 'return sends the answer back to whoever called the function.',
  }),
  () => ({
    task: 'Write a function <code>is_even(n)</code> that returns <b>True</b> if n is even, otherwise <b>False</b>.',
    ref: 'def is_even(n):\n    return n % 2 == 0',
    tests: call('is_even', [[4], [7], [0], [R(10, 50)]]),
    needs: [has('defines is_even with def', /def\s+is_even\s*\(/), has('uses return', /\breturn\b/)],
    blank: 'n % 2 == 0',
    why: 'n % 2 == 0 is already True or False, so you can return it directly. An if/else returning True or False works too.',
  }),
  () => ({
    task: 'Write a function <code>area(width, height)</code> that returns the area of a rectangle.',
    ref: 'def area(width, height):\n    return width * height',
    tests: call('area', [[3, 4], [R(2, 12), R(2, 12)], [10, 1]]),
    needs: [has('defines area with def', /def\s+area\s*\(/), has('uses return', /\breturn\b/)],
    blank: 'width * height',
    why: 'Two parameters, separated by a comma. Area is width times height.',
  }),
  () => ({
    task: 'Write a function <code>shout(text)</code> that returns the text in capitals with <b>!</b> on the end. Hint: <code>text.upper()</code> gives capitals.',
    ref: 'def shout(text):\n    return text.upper() + "!"',
    tests: call('shout', [['hello'], [pick(FOODS)], ['go team']]),
    needs: [has('defines shout with def', /def\s+shout\s*\(/), has('uses return', /\breturn\b/)],
    blank: 'text.upper() + "!"',
    why: '.upper() makes a capital-letter copy of the text, then + "!" adds the exclamation mark.',
  }),
  () => ({
    task: 'Write a function <code>greet(name)</code> that <b>prints</b> <b>Hello, NAME!</b> (This one prints instead of returning.)',
    ref: 'def greet(name):\n    print(f"Hello, {name}!")',
    tests: shuffle(NAMES).slice(0, 2).map((n) => ({ after: `greet("${n}")` })),
    needs: [has('defines greet with def', /def\s+greet\s*\(/)],
    blank: 'f"Hello, {name}!"',
    why: 'Inside the function, name is whatever was passed in.',
  }),
  () => ({
    task: 'Write a function <code>biggest(a, b)</code> that returns whichever number is larger. Use an <code>if</code>.',
    ref: 'def biggest(a, b):\n    if a > b:\n        return a\n    return b',
    tests: call('biggest', [[3, 9], [12, 5], [7, 7], [-2, -8]]),
    needs: [has('defines biggest with def', /def\s+biggest\s*\(/), has('uses if', /\bif\b/)],
    blank: 'a > b',
    why: 'return ends the function straight away, so the last line only runs when a is not bigger.',
  }),
];

/* =============== 8. Fix the bug =============== */

interface Bug {
  broken: string;
  fixed: string;
  inputs?: string[][];
  /** What's wrong, in words (the right option on easy). */
  what: string;
  /** Wrong descriptions for the easy multiple choice. */
  not: string[];
}
const BUGS: (() => Bug)[] = [
  () => {
    const n = R(5, 15);
    return {
      broken: `score = ${n}\nif score > 10\n    print("High score!")`,
      fixed: `score = ${n}\nif score > 10:\n    print("High score!")`,
      what: 'The if line is missing a colon : at the end',
      not: ['score needs quotes around it', 'print should be Print', 'It should be score == 10'],
    };
  },
  () => {
    const g = pick(['Hello', 'Welcome', 'Good morning']);
    return {
      broken: `print(${g})`,
      fixed: `print("${g}")`,
      what: 'The text needs quotes around it',
      not: ['print needs a capital P', 'There should be a colon at the end', 'print needs square brackets'],
    };
  },
  () => {
    const n = R(3, 99);
    return {
      broken: `score = ${n}\nprint("Score: " + score)`,
      fixed: `score = ${n}\nprint("Score: " + str(score))`,
      what: 'You can’t + text and a number: use str(score) or an f-string',
      not: ['score needs quotes: "score"', 'The = should be ==', 'print can only show numbers'],
    };
  },
  () => ({
    broken: 'n = input()\nprint(n * 2)',
    fixed: 'n = int(input())\nprint(n * 2)',
    inputs: [['4'], ['10']],
    what: 'input() gives text, so it needs int() to become a number',
    not: ['n * 2 should be n ** 2', 'print needs quotes around n * 2', 'input needs a capital I'],
  }),
  () => {
    const pw = pick(['dragon', 'rocket', 'banana']);
    return {
      broken: `pw = input()\nif pw = "${pw}":\n    print("Welcome!")`,
      fixed: `pw = input()\nif pw == "${pw}":\n    print("Welcome!")`,
      inputs: [[pw], ['nope']],
      what: 'Comparing needs == (two equals signs), not =',
      not: ['The password needs no quotes', 'if should be If', 'The print line shouldn’t be indented'],
    };
  },
  () => {
    const k = R(3, 5);
    return {
      broken: `for i in range(${k}):\nprint("Jump!")`,
      fixed: `for i in range(${k}):\n    print("Jump!")`,
      what: 'The line inside the loop must be indented',
      not: [`range(${k}) should be range(1, ${k})`, 'Jump! needs no quotes', 'for needs brackets around it'],
    };
  },
  () => ({
    broken: 'n = int(input())\nfor i in range(1, n):\n    print(i)',
    fixed: 'n = int(input())\nfor i in range(1, n + 1):\n    print(i)',
    inputs: [['5'], ['3']],
    what: 'range stops before its end number, so it should be range(1, n + 1)',
    not: ['range should start at 0', 'i needs to be printed with quotes', 'int(input()) should be input()'],
  }),
  () => {
    const f = shuffle(PETS).slice(0, 3);
    return {
      broken: `pets = [${f.map(q).join(', ')}]\n# print the first pet\nprint(pets[1])`,
      fixed: `pets = [${f.map(q).join(', ')}]\n# print the first pet\nprint(pets[0])`,
      what: 'Positions start at 0, so the first pet is pets[0]',
      not: ['The list needs round brackets', 'pets[1] needs quotes', 'Lists can’t hold text'],
    };
  },
  () => {
    const n = R(3, 5);
    return {
      broken: `count = ${n}\nwhile count > 0:\n    print(count)\nprint("Done")`,
      fixed: `count = ${n}\nwhile count > 0:\n    print(count)\n    count -= 1\nprint("Done")`,
      what: 'count never changes, so the loop never ends: add count -= 1 inside it',
      not: ['while should be for', 'count > 0 should be count = 0', 'Done shouldn’t have quotes'],
    };
  },
  () => ({
    broken: 'name = input()\nPrint("Hi " + name)',
    fixed: 'name = input()\nprint("Hi " + name)',
    inputs: [[pick(NAMES)]],
    what: 'print must be lowercase: Python cares about capitals',
    not: ['name needs quotes around it', 'input() needs int()', 'Hi should be a variable'],
  }),
  () => ({
    broken: 'def double(n):\n    n * 2\n\nprint(double(5))',
    fixed: 'def double(n):\n    return n * 2\n\nprint(double(5))',
    what: 'The function needs return, or it gives back None',
    not: ['def should be function', 'double(5) needs quotes', 'n * 2 should be n ** 2'],
  }),
];

function debug(d: Diff): Problem {
  return dealt(`py-debug@${d}`, BUGS, (mk) => {
    const b = mk();
    const tests = (b.inputs ?? [undefined]).map((inputs) => ({ inputs }));
    const r = runPy(b.broken, { inputs: tests[0].inputs, prompts: false, maxSteps: 3000 });
    const want = expected({ mode: 'write', ref: b.fixed, tests });
    const said = r.error
      ? `<div class="pyerr"><span class="eyebrow">Python says</span><code>${escHTML(`Line ${r.error.line}: ${r.error.type}: ${r.error.msg}`)}</code></div>`
      : `<div class="pyerr"><span class="eyebrow">It runs, but prints</span>${outBlock(r.out)}</div>`;
    const ex = `<div class="pyex"><span class="eyebrow">It should print</span>${tests[0].inputs ? `<div>If the user types ${tests[0].inputs.map((i) => `<kbd>${escHTML(i)}</kbd>`).join(' then ')}:</div>` : ''}${outBlock(want[0])}</div>`;
    const why = `${b.what}.`;
    if (d === 'easy') {
      const choices = shuffle([b.what, ...b.not.slice(0, 3)]);
      return {
        inst: 'This program has a bug. What’s wrong?',
        q: shell(codeBlock(b.broken) + said),
        lhs: '',
        ans: F(0),
        kind: 'choice',
        choices,
        correct: choices.indexOf(b.what),
        work: [{ l: '', r: '', full: '' }, { l: '', r: '', why: `Fixed version:${codeBlock(b.fixed)}`, full: b.what }],
      };
    }
    const spec: CodeSpec = { mode: 'write', start: b.broken, ref: b.fixed, tests };
    const model = codeBlock(b.fixed);
    return {
      inst: d === 'medium' ? 'Fix the bug, then run it.' : 'Something is wrong. Find it and fix it, then run it.',
      q: shell(d === 'medium' ? said + ex : ex),
      lhs: '',
      ans: F(0),
      kind: 'code',
      code: spec,
      model,
      work: [{ l: '', r: '', full: '' }, { l: '', r: '', why, full: model }],
    };
  });
}

/* =============== lessons =============== */

const pre = (s: string) => `<pre class="code">${s}</pre>`;
const INTRO: Record<string, string> = {
  'py-print': `<p><code>print</code> shows things on the screen. Text goes in quotes:</p>${codeBlock('print("Hi!")')}<p>Numbers don’t need quotes, and Python does the maths: <code>print(2 + 3)</code> shows 5. Use <code>*</code> for times and <code>/</code> for divide.</p><p><code>"ab" + "cd"</code> joins text. A comma puts a space between things: <code>print("Age:", 13)</code> shows <b>Age: 13</b>.</p>`,
  'py-vars': `<p>A <b>variable</b> is a name that stores a value. <code>=</code> means “store”, not “equals”:</p>${codeBlock('score = 10\nscore = score + 5   # now 15\nscore += 5          # shortcut: now 20\nprint(score)')}<p>No quotes around variable names: <code>print(score)</code> shows 20, but <code>print("score")</code> shows the word score.</p>`,
  'py-input': `<p><code>input()</code> waits for the user to type something and gives it back as <b>text</b>:</p>${codeBlock('name = input("Name? ")\nage = int(input("Age? "))\nprint(f"Hi {name}! Next year: {age + 1}")')}<p>Text that looks like a number is still text: <code>"4" + "4"</code> is <b>44</b>. <code>int()</code> turns it into a real number.</p><p>An <b>f-string</b> (an f before the quotes) puts values inside text with <code>{ }</code>.</p>`,
  'py-if': `<p><code>if</code> runs code only when something is True. The line ends with a colon, and the code inside is indented 4 spaces:</p>${codeBlock('if score >= 10:\n    print("You win!")\nelif score >= 5:\n    print("Close!")\nelse:\n    print("Try again")')}<p>Compare with <code>==</code> (equal), <code>!=</code> (not equal), <code>&lt;</code>, <code>&gt;</code>, <code>&lt;=</code>, <code>&gt;=</code>. One <code>=</code> stores; two <code>==</code> compares.</p>`,
  'py-loops': `<p>A <code>for</code> loop repeats code. <code>range(5)</code> gives 0, 1, 2, 3, 4 (it stops <i>before</i> 5):</p>${codeBlock('for i in range(1, 4):\n    print(i)        # 1, 2, 3')}<p>A <code>while</code> loop repeats while its condition is True. Change something inside it, or it never stops!</p>${codeBlock('n = 3\nwhile n > 0:\n    print(n)\n    n -= 1')}`,
  'py-lists': `<p>A <b>list</b> holds several values in order:</p>${codeBlock('pets = ["cat", "dog", "fish"]\nprint(pets[0])   # cat\nprint(pets[-1])  # fish (the last)\npets.append("frog")\nprint(len(pets)) # 4\nfor pet in pets:\n    print(pet)')}<p>Positions start at <b>0</b>, so the first item is <code>pets[0]</code>.</p>}`,
  'py-func': `<p>A <b>function</b> is a named recipe you can reuse. <code>def</code> makes one; <code>return</code> sends the answer back:</p>${codeBlock('def double(n):\n    return n * 2\n\nprint(double(4))     # 8\nx = double(10)       # x is 20')}<p><code>n</code> is a <b>parameter</b>: the value you pass in the brackets when you call it.</p>`,
  'py-debug': `<p>Every coder writes bugs. The trick is reading the error. Python tells you the <b>line</b> and the <b>type</b> of problem:</p>${pre('Line 2: NameError: name \'scor\' is not defined')}<p>Common ones: a missing colon <code>:</code>, missing quotes, wrong capitals (<code>Print</code>), forgetting to indent, <code>=</code> instead of <code>==</code>, and forgetting <code>int()</code> around <code>input()</code>.</p>`,
};

export const PY_TOPICS: Topic[] = [
  { id: 'py-print', group: GROUP, name: '1. Printing', op: '', sample: '<code class="pysamp">print("Hello!")</code>', gen: (d: Diff = 'medium') => lesson('py-print', d, PRINT_READS, PRINT_TASKS) },
  { id: 'py-vars', group: GROUP, name: '2. Variables', op: '', sample: '<code class="pysamp">score = score + 5</code>', gen: (d: Diff = 'medium') => lesson('py-vars', d, VAR_READS, VAR_TASKS) },
  { id: 'py-input', group: GROUP, name: '3. Input and f-strings', op: '', sample: '<code class="pysamp">name = input()</code>', gen: (d: Diff = 'medium') => lesson('py-input', d, INPUT_READS, INPUT_TASKS) },
  { id: 'py-if', group: GROUP, name: '4. If statements', op: '', sample: '<code class="pysamp">if score &gt;= 10:</code>', gen: (d: Diff = 'medium') => lesson('py-if', d, IF_READS, IF_TASKS) },
  { id: 'py-loops', group: GROUP, name: '5. Loops', op: '', sample: '<code class="pysamp">for i in range(10):</code>', gen: (d: Diff = 'medium') => lesson('py-loops', d, LOOP_READS, LOOP_TASKS) },
  { id: 'py-lists', group: GROUP, name: '6. Lists', op: '', sample: '<code class="pysamp">pets.append("frog")</code>', gen: (d: Diff = 'medium') => lesson('py-lists', d, LIST_READS, LIST_TASKS) },
  { id: 'py-func', group: GROUP, name: '7. Functions', op: '', sample: '<code class="pysamp">def double(n):</code>', gen: (d: Diff = 'medium') => lesson('py-func', d, FUNC_READS, FUNC_TASKS) },
  { id: 'py-debug', group: GROUP, name: '8. Fix the bug', op: '', sample: '<code class="pysamp">NameError: name…</code>', gen: (d: Diff = 'medium') => debug(d) },
].map((t) => ({ ...t, intro: INTRO[t.id] }));
