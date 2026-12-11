import { describe, expect, it } from 'vitest';
import { runPy } from '../src/code/py';

const out = (src: string, inputs?: string[]) => {
  const r = runPy(src, { inputs });
  if (r.error) throw new Error(`${r.error.type}: ${r.error.msg} (line ${r.error.line})`);
  return r.out;
};
const err = (src: string, inputs?: string[]) => runPy(src, { inputs }).error;

describe('python basics', () => {
  it('prints like Python', () => {
    expect(out('print("Hello, world!")')).toBe('Hello, world!\n');
    expect(out('print(1, "a", True, None, 2.5)')).toBe('1 a True None 2.5\n');
    expect(out('print("a", "b", sep="-", end="!")')).toBe('a-b!');
    expect(out('print()')).toBe('\n');
    expect(out("print([1, 'a', \"it's\", [2.0]])")).toBe(`[1, 'a', "it's", [2.0]]\n`);
  });

  it('does maths like Python', () => {
    expect(out('print(7 / 2, 6 / 2, 7 // 2, -7 // 2, -7 % 3, 2 ** 10, 2 ** -1)')).toBe('3.5 3.0 3 -4 2 1024 0.5\n');
    expect(out('print(0.1 + 0.2)')).toBe('0.30000000000000004\n');
    expect(out('print(3 * 1.0, 10 - 2 * 3, (10 - 2) * 3, -2 ** 2)')).toBe('3.0 4 24 -4\n');
    expect(out('print(round(2.5), round(3.5), round(3.14159, 2), abs(-4))')).toBe('2 4 3.14 4\n');
    expect(out('print(int("42") + 1, float("2"), int(7.9), str(5) + "5")')).toBe('43 2.0 7 55\n');
    expect(out('print(True + 1)')).toBe('2\n');
  });

  it('handles strings', () => {
    expect(out('s = "Hello"\nprint(s[0], s[-1], s[1:3], s[::-1], len(s), s.upper(), s * 2)')).toBe('H o el olleH 5 HELLO HelloHello\n');
    expect(out('print("a,b,c".split(","), "-".join(["x", "y"]), "banana".count("a"), "hi there".title())')).toBe("['a', 'b', 'c'] x-y 3 Hi There\n");
    expect(out('name = "Ava"\nage = 13\nprint(f"{name} is {age + 1} next year. {3.14159:.2f} {1234567:,}")')).toBe('Ava is 14 next year. 3.14 1,234,567\n');
    expect(out('print("ell" in "hello", "z" not in "hello")')).toBe('True True\n');
  });

  it('runs if, loops and functions', () => {
    expect(
      out(`x = 15
if x > 20:
    print("big")
elif x > 10:
    print("medium")
else:
    print("small")`),
    ).toBe('medium\n');
    expect(out('for i in range(3):\n    print(i)')).toBe('0\n1\n2\n');
    expect(out('t = 0\nfor i in range(1, 11):\n    t += i\nprint(t)')).toBe('55\n');
    expect(out('n = 1\nwhile n < 100:\n    n *= 3\nprint(n)')).toBe('243\n');
    expect(out('for c in "ab":\n    for k in range(2):\n        if k == 1:\n            break\n        print(c, k)')).toBe('a 0\nb 0\n');
    expect(out('def sq(n):\n    return n * n\nprint(sq(4), sq(sq(2)))')).toBe('16 16\n');
    expect(out('def hi(name="you"):\n    print("hi", name)\nhi()\nhi("Sam")\nprint(hi("x"))')).toBe('hi you\nhi Sam\nhi x\nNone\n');
    expect(out('def f(n):\n    if n <= 1:\n        return 1\n    return n * f(n - 1)\nprint(f(5))')).toBe('120\n');
    expect(out('if True: print("one line")')).toBe('one line\n');
    expect(out('a, b = 1, 2\na, b = b, a\nprint(a, b)')).toBe('2 1\n');
    expect(out('print("even" if 4 % 2 == 0 else "odd")')).toBe('even\n');
  });

  it('handles lists', () => {
    expect(out('a = [3, 1, 2]\na.append(5)\na[0] = 9\nprint(a, len(a), max(a), min(a), sum(a), sorted(a))')).toBe('[9, 1, 2, 5] 4 9 1 17 [1, 2, 5, 9]\n');
    expect(out('a = [1, 2, 3]\nprint(a.pop(), a, 2 in a, a + [4], a * 2, list(range(3)))')).toBe('3 [1, 2] True [1, 2, 4] [1, 2, 1, 2] [0, 1, 2]\n');
  });

  it('reads input', () => {
    expect(out('name = input("Name? ")\nprint("Hi " + name)', ['Kai'])).toBe('Name? Hi Kai\n');
    expect(runPy('n = int(input("N? "))\nprint(n * 2)', { inputs: ['4'], prompts: false }).out).toBe('8\n');
    expect(out('n = input()\nprint(n + n)', ['4'])).toBe('44\n');
  });
});

describe('python errors', () => {
  it('names the error and the line', () => {
    expect(err('print(x)')).toMatchObject({ type: 'NameError', msg: "name 'x' is not defined", line: 1 });
    expect(err('x = 5\nprint("Score: " + x)')).toMatchObject({ type: 'TypeError', msg: 'can only concatenate str (not "int") to str', line: 2 });
    expect(err('print(1 / 0)')?.type).toBe('ZeroDivisionError');
    expect(err('a = [1]\nprint(a[3])')).toMatchObject({ type: 'IndexError', line: 2 });
    expect(err('n = int("abc")')).toMatchObject({ type: 'ValueError', msg: "invalid literal for int() with base 10: 'abc'" });
    expect(err('Print("hi")')?.hint).toMatch(/write print/);
  });

  it('explains syntax and indentation mistakes', () => {
    expect(err('if 3 > 2\n    print("x")')).toMatchObject({ type: 'SyntaxError', line: 1 });
    expect(err('if 3 > 2:\nprint("x")')?.type).toBe('IndentationError');
    expect(err('print("hi)')?.msg).toMatch(/unterminated/);
    expect(err('print "hi"')?.msg).toMatch(/Missing parentheses/);
    expect(err('x = 5\nif x = 5:\n    print(x)')?.msg).toMatch(/'=='/);
    expect(err('print("a")\n    print("b")')).toMatchObject({ type: 'IndentationError', line: 2 });
    expect(err('print(“hi”)')?.msg).toMatch(/straight quotes/);
    expect(err('print((1 + 2)')?.msg).toMatch(/never closed/);
    expect(err('5 = x')?.msg).toMatch(/cannot assign/);
    expect(err('import math')?.msg).toMatch(/isn’t part/);
  });

  it('stops loops that never end', () => {
    expect(err('x = 1\nwhile x > 0:\n    x += 1')?.type).toBe('Timeout');
    expect(err('while True:\n    print("hi")')?.type).toMatch(/Timeout|OutputLimit/);
    expect(err('def f():\n    return f()\nf()')?.type).toBe('RecursionError');
  });

  it('keeps what was printed before the error', () => {
    const r = runPy('print("one")\nprint(two)');
    expect(r.out).toBe('one\n');
    expect(r.error?.line).toBe(2);
  });
});
