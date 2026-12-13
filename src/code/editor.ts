/** Keyboard help for code boxes: Enter keeps the indent (and adds one after a colon), Tab indents, Ctrl/⌘+Enter runs. */
export function codeKeys(e: KeyboardEvent, txt: HTMLTextAreaElement, opts: { indent: boolean; run: () => void }): void {
  if (e.isComposing || e.keyCode === 229) return;
  const v = txt.value, a = txt.selectionStart, b = txt.selectionEnd;
  const lineStart = v.lastIndexOf('\n', a - 1) + 1;
  const put = (text: string, from = a, to = b, caret = from + text.length) => {
    txt.setRangeText(text, from, to, 'end');
    txt.setSelectionRange(caret, caret);
    txt.dispatchEvent(new Event('input'));
  };
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    return opts.run();
  }
  if (!opts.indent || txt.readOnly) return;
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    const line = v.slice(lineStart, a);
    const indent = /^ */.exec(line)![0] + (/:\s*(#.*)?$/.test(line) ? '    ' : '');
    return put('\n' + indent);
  }
  if (e.key === 'Tab' && !e.altKey && !e.ctrlKey && !e.metaKey) {
    e.preventDefault();
    if (e.shiftKey) {
      const n = /^ {1,4}/.exec(v.slice(lineStart))?.[0].length ?? 0;
      if (n) put('', lineStart, lineStart + n, Math.max(lineStart, a - n));
      return;
    }
    return put('    ');
  }
  if (e.key === 'Backspace' && a === b && a > lineStart && /^ +$/.test(v.slice(lineStart, a))) {
    e.preventDefault();
    const n = (a - lineStart) % 4 || 4;
    return put('', a - n, a);
  }
}
