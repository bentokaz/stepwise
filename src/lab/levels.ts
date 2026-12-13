/**
 * Code Lab levels. Each teaches one idea and links it to the Scratch block it replaces.
 * Paint, output and speech targets come from running `ref`, so they are always reachable.
 */
import type { Level } from './world';

const sb = (cat: 'motion' | 'looks' | 'control' | 'sensing' | 'vars' | 'pen' | 'my', text: string) => `<span class="sb sb-${cat}">${text}</span>`;
/** "In Scratch: [block] → In Python: code" */
const scratch = (block: string, py: string) => `<div class="s2p"><span class="eyebrow">In Scratch</span>${block}<span class="arrow">→</span><span class="eyebrow">In Python</span><code>${py}</code></div>`;
const has = (label: string, re: RegExp) => ({ label, re });


/**
 * Builds a one-square-wide path map from steps ("forward", "right", "left"), starting facing right.
 * With `tiles`, the square where each turn happens gets a coloured floor tile (red = right, blue = left).
 */
function trailMap(steps: string[], tiles = false): string[] {
  const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
  let x = 0, y = 0, d = 0;
  const open = new Map<string, string>([['0,0', 'S']]);
  for (const st of steps) {
    if (st === 'forward') {
      x += DX[d];
      y += DY[d];
      if (!open.has(`${x},${y}`)) open.set(`${x},${y}`, '.');
    } else {
      d = (d + (st === 'right' ? 1 : 3)) % 4;
      if (tiles) open.set(`${x},${y}`, st === 'right' ? 'r' : 'b');
    }
  }
  open.set(`${x},${y}`, 'F');
  const xs = [...open.keys()].map((k) => +k.split(',')[0]), ys = [...open.keys()].map((k) => +k.split(',')[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys);
  const rows: string[] = [];
  for (let yy = y0; yy <= Math.max(...ys); yy++) {
    let row = '';
    for (let xx = x0; xx <= Math.max(...xs); xx++) row += open.get(`${xx},${yy}`) ?? '#';
    rows.push(row);
  }
  return rows;
}
const steps = (s: string) => s.split(' ').map((c) => (c === 'F' ? 'forward' : c === 'R' ? 'right' : 'left'));
const PATHS = ['F F F R F F L F F', 'F R F F F L F F R F R F', 'F F L F F F R F F F F R F F'].map(steps);
const TURNS = ['F F F R F F F L F F', 'F F R F F L F F F L F F R F', 'F R F F F F L F F R F F L F'].map(steps);

export const LEVELS: Level[] = [
  /* ---------- 1. First moves ---------- */
  {
    id: 'hello',
    chapter: '1. First moves',
    title: 'Hello, Pip',
    goal: 'Get Pip to the flag.',
    learn: `<p>Pip runs your code from top to bottom, one line at a time. Press <b>Run</b> and watch.</p>${scratch(sb('motion', 'move (10) steps'), 'move(4)')}<p>Pip moves in squares. The number in the brackets is how many.</p>`,
    maps: [['#######', '#S...F#', '#######']],
    ref: 'move(4)',
    needFlag: true,
    hints: ['Count the squares between Pip and the flag.', 'Write move( ) with that number inside the brackets.'],
    starter: '# Write your code below. Then press Run.\n',
    xp: 15,
  },
  {
    id: 'corner',
    chapter: '1. First moves',
    title: 'Round the corner',
    goal: 'Get Pip round the corner to the flag.',
    learn: `${scratch(sb('motion', 'turn ↻ (90) degrees'), 'turn_right()')}<p>Each command goes on its own line. <code>turn_right()</code> needs its brackets even though nothing goes inside them.</p><p>Watch which way Pip’s eye is pointing: that’s the way it will move.</p>`,
    maps: [['S...#', '###.#', '###.#', '###F#']],
    ref: 'move(3)\nturn_right()\nmove(3)',
    needFlag: true,
    hints: ['Move to the corner first, then turn, then move again.', 'There’s also turn_left(). Which one points Pip down?'],
    xp: 15,
  },
  {
    id: 'stars',
    chapter: '1. First moves',
    title: 'Star collector',
    goal: 'Collect all the stars, then reach the flag.',
    learn: '<p>Pip picks up a star by moving onto it. If Pip bumps into a wall, the program stops and the line that crashed turns red. That’s a <b>bug</b>: fix the line and run it again.</p>',
    maps: [['S*.##', '##*.#', '###*F']],
    ref: 'move(2)\nturn_right()\nmove(1)\nturn_left()\nmove(1)\nturn_right()\nmove(1)\nturn_left()\nmove(1)',
    needFlag: true,
    needStars: true,
    hints: ['Plan it one piece at a time: move, then turn, then move.', 'Use Step instead of Run to go one line at a time and see exactly where it goes wrong.'],
    xp: 20,
  },
  {
    id: 'say',
    chapter: '1. First moves',
    title: 'Say something',
    goal: 'Get to the flag, then make Pip say <b>I made it!</b>',
    learn: `${scratch(sb('looks', 'say [Hello!]'), 'say("Hello!")')}<p>Text goes inside quotes. Without quotes Python thinks it’s a variable name and gets confused.</p>`,
    maps: [['S..', '#.#', '#.F']],
    ref: 'move(1)\nturn_right()\nmove(2)\nturn_left()\nmove(1)\nsay("I made it!")',
    needFlag: true,
    needSay: true,
    hints: ['Get to the flag first, then add the say line at the end.', 'Capitals and the ! count: it has to be exactly I made it!'],
    xp: 20,
  },

  /* ---------- 2. Loops ---------- */
  {
    id: 'stairs',
    chapter: '2. Loops',
    title: 'The staircase',
    goal: 'Climb the stairs to the flag, using <b>5 lines or fewer</b>.',
    learn: `${scratch(sb('control', 'repeat (5)'), 'for i in range(5):')}<p>The lines that repeat go <b>underneath</b>, indented by 4 spaces (press Tab). The colon <code>:</code> at the end of the for line is important.</p><pre class="code">for i in range(3):\n    move(1)\n    say("hi")</pre>`,
    maps: [['#####F', '####..', '###..#', '##..##', '#..###', 'S.####']],
    ref: 'for i in range(5):\n    move(1)\n    turn_left()\n    move(1)\n    turn_right()',
    needFlag: true,
    maxLines: 5,
    needs: [has('use a for loop', /\bfor\b/)],
    hints: ['Find the pattern for one step: what does Pip do to climb one stair?', 'One stair is: move, turn left, move, turn right. Put those 4 lines inside a loop.'],
    xp: 25,
  },
  {
    id: 'square',
    chapter: '2. Loops',
    title: 'Paint a square',
    goal: 'Paint the dotted outline, using <b>4 lines or fewer</b>.',
    learn: `${scratch(sb('pen', 'pen down'), 'pen_down()')}<p>After <code>pen_down()</code>, Pip paints every square it moves onto. <code>pen_up()</code> stops painting.</p>`,
    maps: [['......', '.S....', '......', '......', '......', '......']],
    ref: 'pen_down()\nfor i in range(4):\n    move(3)\n    turn_right()',
    needPaint: true,
    maxLines: 4,
    hints: ['A square is the same thing 4 times: one side, then a turn.', 'pen_down() goes before the loop, not inside it.'],
    xp: 25,
  },
  {
    id: 'zigzag',
    chapter: '2. Loops',
    title: 'Zigzag',
    goal: 'Collect every star and reach the flag, using <b>5 lines or fewer</b>.',
    learn: '<p>Look for the part that repeats, write it once, and let the loop do the rest. This is how coders avoid copying and pasting.</p>',
    maps: [['S*.####', '##*####', '##.*.##', '####*##', '####.*.', '######*', '######F']],
    ref: 'for i in range(3):\n    move(2)\n    turn_right()\n    move(2)\n    turn_left()',
    needFlag: true,
    needStars: true,
    maxLines: 5,
    hints: ['Where does the path start repeating itself?', 'One zig is: move 2, turn right, move 2, turn left.'],
    xp: 30,
  },
  {
    id: 'countdown',
    chapter: '2. Loops',
    title: 'Countdown',
    goal: 'Use <code>print</code> to show <b>5 4 3 2 1</b> in the console (one per line) while Pip moves up one square per number. Then use <code>say</code> to make Pip say <b>Liftoff!</b>',
    learn: `<p>In <code>for i in range(5):</code>, <code>i</code> is a variable that changes each time round. Watch it in the <b>Variables</b> box as the program runs.</p><p><code>range(5, 0, -1)</code> counts <b>down</b>: 5, 4, 3, 2, 1 (it stops before 0).</p><p>This level uses <b>two different</b> commands:</p>${scratch(sb('looks', 'say [Liftoff!]'), 'say("Liftoff!")')}<p><code>say</code> makes Pip’s speech bubble, just like in Scratch.</p>${scratch(sb('vars', 'add (i) to [list]'), 'print(i)')}<p><code>print</code> writes a new line in the <b>Console</b> box under the map. Pip doesn’t say it out loud. It’s like adding an item to a list in Scratch.</p>`,
    maps: [['#F#', '#.#', '#.#', '#.#', '#.#', '#S#']],
    dir: 3,
    ref: 'for i in range(5, 0, -1):\n    print(i)\n    move(1)\nsay("Liftoff!")',
    needFlag: true,
    needOut: true,
    needSay: true,
    maxLines: 4,
    hints: ['Print the number first, then move, both inside the loop.', 'say("Liftoff!") should only happen once, so it must not be indented.'],
    xp: 30,
  },

  /* ---------- 3. Variables ---------- */
  {
    id: 'score',
    chapter: '3. Variables',
    title: 'Score keeper',
    goal: 'Collect the 5 stars. Add 10 to a <code>score</code> variable for each one and <code>print</code> the score each time (10, 20, … 50). At the end, make Pip <code>say</code> <b>Score: 50</b>.',
    learn: `${scratch(sb('vars', 'set [score] to (0)'), 'score = 0')}${scratch(sb('vars', 'change [score] by (10)'), 'score += 10')}<p>An f-string puts a variable inside text: <code>f"Score: {score}"</code>.</p>`,
    maps: [['S*****#']],
    ref: 'score = 0\nfor i in range(5):\n    move(1)\n    score += 10\n    print(score)\nsay(f"Score: {score}")',
    needStars: true,
    needOut: true,
    needSay: true,
    needs: [has('use a variable called score', /\bscore\b/)],
    hints: ['Make score = 0 before the loop starts.', 'Inside the loop: move, add 10 to score, print it.'],
    xp: 30,
  },
  {
    id: 'spiral',
    chapter: '3. Variables',
    title: 'Spiral',
    goal: 'Paint the spiral. Each side is one square longer than the last. Use <b>6 lines or fewer</b>.',
    learn: '<p>A variable can grow while the loop runs. If <code>n</code> starts at 1 and you do <code>n += 1</code> every time round, Pip can move 1, then 2, then 3… with one <code>move(n)</code> line.</p>',
    maps: [['.........', '.........', '.........', '.........', '....S....', '.........', '.........', '.........', '.........']],
    ref: 'pen_down()\nn = 1\nfor i in range(8):\n    move(n)\n    turn_right()\n    n += 1',
    needPaint: true,
    maxLines: 6,
    needs: [has('use a variable that grows (like n += 1)', /\+=|=\s*\w+\s*\+/)],
    hints: ['Start with n = 1 and use move(n) inside the loop.', 'The spiral has 8 sides, so the loop runs 8 times. Make n bigger at the end of each one.'],
    xp: 35,
  },

  /* ---------- 4. If and sensing ---------- */
  {
    id: 'wall',
    chapter: '4. If and sensing',
    title: 'Walk to the wall',
    goal: 'Walk to the flag. <b>Your code is tested on 3 maps</b> with different lengths, so you can’t just count!',
    learn: `${scratch(sb('control', 'repeat until &lt;touching wall?&gt;'), 'while not wall_ahead():')}<p><code>wall_ahead()</code> is True when there’s a wall (or the edge) right in front of Pip. <code>while</code> keeps repeating as long as its condition is True.</p>`,
    maps: [['S..F'], ['S......F'], ['S.........F']],
    ref: 'while not wall_ahead():\n    move()',
    needFlag: true,
    needs: [has('use a while loop', /\bwhile\b/)],
    hints: ['move() with nothing in the brackets moves 1 square.', 'Keep moving while there is NOT a wall ahead.'],
    xp: 30,
  },
  {
    id: 'bend',
    chapter: '4. If and sensing',
    title: 'Round the bend',
    goal: 'Reach the flag on all 3 maps. The corner is in a different place on each.',
    learn: '<p>You can use more than one loop. Walk until you hit the wall, turn, then walk until the next wall.</p><p>Click the map tabs to see each map. After you run, click a red one to watch what went wrong there.</p>',
    maps: [['S..#', '##.#', '##F#'], ['S....#', '####.#', '####.#', '####F#'], ['S.#', '#.#', '#.#', '#.#', '#F#']],
    ref: 'while not wall_ahead():\n    move()\nturn_right()\nwhile not wall_ahead():\n    move()',
    needFlag: true,
    needs: [has('use a while loop', /\bwhile\b/)],
    hints: ['Two while loops, with a turn in between.', 'Make sure turn_right() isn’t indented, or it runs every time round the first loop.'],
    xp: 35,
  },
  {
    id: 'count',
    chapter: '4. If and sensing',
    title: 'Star counter',
    goal: 'Walk to the flag, counting the stars on the way. At the flag, say how many (just the number, like <b>2</b>). Tested on 3 maps.',
    learn: `${scratch(sb('control', 'if &lt;&gt; then'), 'if star_here():')}<p><code>star_here()</code> is True when Pip is standing on a square that had a star. The lines under an <code>if</code> only run when it’s True.</p><pre class="code">if star_here():\n    count += 1</pre>`,
    maps: [['S.*..*.F'], ['S***...F'], ['S......F']],
    ref: 'count = 0\nwhile not wall_ahead():\n    move()\n    if star_here():\n        count += 1\nsay(count)',
    needFlag: true,
    needSay: true,
    needs: [has('use if', /\bif\b/)],
    hints: ['Start count at 0 before the loop.', 'Inside the loop: move, then check star_here(). The say goes after the loop.'],
    xp: 40,
  },
  {
    id: 'maze',
    chapter: '4. If and sensing',
    title: 'Maze runner',
    goal: 'Get through all 3 mazes to the flag with the same code.',
    learn: `<p>Pip can check walls in front and to each side: <code>wall_ahead()</code>, <code>wall_right()</code>, <code>wall_left()</code>. And <code>at_flag()</code> is True when Pip is on the flag.</p>${scratch(sb('control', 'if &lt;&gt; then … else'), 'if …:  elif …:  else:')}<pre class="code">if not wall_ahead():\n    move()\nelif not wall_right():\n    turn_right()\nelse:\n    turn_left()</pre>`,
    maps: [['S...#', '###.#', '#...#', '#.###', '#..F#'], ['S.#..F', '#.#.##', '#...##'], ['S...', '###.', 'F...']],
    ref: 'while not at_flag():\n    if not wall_ahead():\n        move()\n    elif not wall_right():\n        turn_right()\n    else:\n        turn_left()',
    needFlag: true,
    needs: [has('use if', /\bif\b/), has('use a while loop', /\bwhile\b/)],
    hints: ['Repeat until Pip is at the flag: while not at_flag():', 'Each time round, decide ONE thing: move if the way ahead is clear, otherwise turn towards the open side.'],
    xp: 50,
  },

  /* ---------- 5. Functions ---------- */
  {
    id: 'block',
    chapter: '5. Make a block',
    title: 'Make a block',
    goal: 'Paint the 3 squares. Make a <code>square()</code> function and use it 3 times.',
    learn: `${scratch(sb('my', 'define [square]'), 'def square():')}<p><code>def</code> makes your own command, like making a block in Scratch. The code inside only runs when you call it: <code>square()</code>.</p><pre class="code">def hop():\n    move(2)\n    turn_around()\n\nhop()\nhop()</pre>`,
    maps: [['.........', '.........', '.........']],
    ref: 'def square():\n    pen_down()\n    for i in range(4):\n        move(2)\n        turn_right()\n    pen_up()\n\nsquare()\nmove(3)\nsquare()\nmove(3)\nsquare()',
    needPaint: true,
    needs: [has('define a function with def', /\bdef\s+\w+\s*\(/)],
    hints: ['Inside square(): pen down, then a loop of 4 sides of 2, then pen up.', 'Between squares, move 3 with the pen up so you don’t paint the gap.'],
    xp: 45,
  },
  {
    id: 'sizes',
    chapter: '5. Make a block',
    title: 'Blocks with inputs',
    goal: 'Paint the 3 dotted squares: sizes <b>2</b>, <b>4</b> and <b>6</b>, all starting from Pip’s corner. Make <b>one</b> function, <code>square(size)</code>, and use it for all three.',
    learn: `<p>In the last level, <code>square()</code> always made the same size. Now give your block an <b>input</b>, so one block can draw any size.</p>${scratch(sb('my', 'define [square] (size)'), 'def square(size):')}<p><code>size</code> is a <b>parameter</b>: a variable that gets its value when you call the block. <code>square(4)</code> runs the code inside with <code>size</code> set to 4. Watch it appear in the Variables box.</p><p>Here’s a different example with an input:</p><pre class="code">def walk_back(steps):\n    move(steps)\n    turn_around()\n    move(steps)\n\nwalk_back(3)\nwalk_back(1)</pre><p><b>Size</b> means how many squares Pip moves along each side.</p>`,
    maps: [['.......', '.......', '.......', '.......', '.......', '.......', 'S......']],
    dir: 3,
    ref: 'def square(size):\n    for i in range(4):\n        move(size)\n        turn_right()\n\npen_down()\nsquare(2)\nsquare(4)\nsquare(6)',
    needPaint: true,
    needs: [has('define a function with a parameter, like def square(size):', /\bdef\s+\w+\s*\(\s*\w+/)],
    hints: [
      'Inside the function: a loop that runs 4 times, with move(size) and a turn. Don’t forget pen_down() before you start.',
      'After a square, Pip is back in the corner facing up again, so the next square can start straight away: square(2), then square(4), then square(6).',
    ],
    xp: 50,
  },


  /* ---------- 6. Lists ---------- */
  {
    id: 'rainbow',
    chapter: '6. Lists',
    title: 'Rainbow road',
    goal: 'Paint the road in rainbow order: red, orange, yellow, green, blue, purple, pink. Use a <b>list</b> and <b>6 lines or fewer</b>.',
    learn: `${scratch(sb('vars', 'make a list'), 'colors = ["red", "blue"]')}<p>A <b>list</b> holds many values in order, inside square brackets. A for loop can go through a list one item at a time:</p><pre class="code">for c in ["red", "blue"]:\n    say(c)</pre><p>Each time round, <code>c</code> is the next item. Watch it change in Variables.</p><p>Remember: when the pen is down, <code>set_color</code> repaints the square Pip is standing on.</p>`,
    maps: [['S......']],
    ref: 'colors = ["red", "orange", "yellow", "green", "blue", "purple", "pink"]\npen_down()\nfor c in colors:\n    set_color(c)\n    if not wall_ahead():\n        move()',
    needPaint: true,
    maxLines: 6,
    needs: [has('use a list (square brackets)', /\[/), has('use a for loop', /\bfor\b/)],
    hints: ['Make the list first: colors = ["red", "orange", …]. Then loop through it.', 'Each time round: set the colour, then move. The last square has no room to move into, so check wall_ahead() first.'],
    xp: 55,
  },
  {
    id: 'directions',
    chapter: '6. Lists',
    title: 'Follow the directions',
    goal: 'Get to the flag by following the directions from <code>scan()</code>. Each map gives different directions, so your code has to <b>read</b> them.',
    learn: `<p><code>scan()</code> gives you a list of directions, like <code>["forward", "right", "forward"]</code>. It’s shown above the map.</p><p>Go through the list and do what each one says. Compare text with <code>==</code>:</p><pre class="code">if step == "forward":</pre><p>This is how real programs work: the code stays the same, but the <b>data</b> changes.</p>`,
    maps: PATHS.map((p) => trailMap(p)),
    data: PATHS,
    ref: 'for step in scan():\n    if step == "forward":\n        move()\n    elif step == "right":\n        turn_right()\n    else:\n        turn_left()',
    needFlag: true,
    needs: [has('use scan()', /scan\s*\(\s*\)/), has('loop through the directions with a for loop', /\bfor\b/)],
    hints: ['Start with: for step in scan():', 'Inside the loop, an if / elif / else picks what to do for "forward", "right" and "left".'],
    xp: 60,
  },
  {
    id: 'biggest',
    chapter: '6. Lists',
    title: 'Find the biggest',
    goal: '<code>scan()</code> gives a list of numbers. Move Pip forward by the <b>biggest</b> one to land on the flag. You can’t use <code>max()</code> or <code>sorted()</code>: work it out yourself!',
    learn: `<p>How do <i>you</i> find the biggest number in a list? You look at each one and remember the biggest so far. Code does the same:</p><ol><li>Make a variable <code>best</code> and set it to the first number: <code>best = nums[0]</code></li><li>Go through the numbers. If one is bigger than <code>best</code>, it becomes the new <code>best</code>.</li></ol><p><code>nums[0]</code> means item number 0, which is the <b>first</b> item. Python counts from 0!</p>`,
    maps: [['S........'], ['S........'], ['S........']].map((m, i) => [m[0].slice(0, [7, 5, 8][i]) + 'F' + m[0].slice([7, 5, 8][i] + 1)]),
    data: [[3, 7, 2], [5, 1, 4, 5, 2], [2, 6, 8, 1, 7]],
    ref: 'nums = scan()\nbest = nums[0]\nfor n in nums:\n    if n > best:\n        best = n\nmove(best)',
    needFlag: true,
    needs: [has('use scan()', /scan\s*\(\s*\)/), has('use if', /\bif\b/)],
    bans: [{ label: 'don’t use max() or sorted()', re: /\b(max|sorted|sort)\s*\(/ }],
    hints: ['nums = scan() saves the list in a variable so you can use it more than once.', 'Inside the loop: if n > best: then best = n. After the loop, move(best).'],
    xp: 60,
  },

  /* ---------- 7. Functions that answer ---------- */
  {
    id: 'room',
    chapter: '7. Functions that answer',
    title: 'Measure the room',
    goal: 'Pip is in the corner of an empty room. Find out how many squares the room has (width × height) and <code>say</code> the number. Tested on 3 rooms.',
    learn: `<p>A function can <b>give back</b> an answer with <code>return</code>. Then you can save the answer in a variable:</p><pre class="code">def double(n):\n    return n * 2\n\nx = double(5)   # x is 10</pre><p>Make a function that walks to the wall and <b>returns how many squares it moved</b>. Use it once for the width and once for the height.</p><p>Careful: if Pip moves 3 squares, the row is 4 squares long (it includes the square Pip started on).</p>`,
    maps: [['S...', '....', '....'], ['S.....', '......', '......', '......', '......'], ['S..', '...', '...', '...', '...', '...', '...']],
    ref: 'def walk():\n    n = 0\n    while not wall_ahead():\n        move()\n        n += 1\n    return n\n\nw = walk() + 1\nturn_right()\nh = walk() + 1\nsay(w * h)',
    needSay: true,
    needs: [has('define a function with def', /\bdef\s+\w+/), has('return a value', /\breturn\s+\S/)],
    hints: ['def walk(): with count = 0, then a while loop that moves and adds 1 each time, then return count.', 'width = walk() + 1, turn right, height = walk() + 1, then say(width * height).'],
    xp: 65,
  },
  {
    id: 'colors',
    chapter: '7. Functions that answer',
    title: 'Read the floor',
    goal: 'Follow the coloured squares to the flag. <b>Red</b> means turn right. <b>Blue</b> means turn left. Tested on 3 paths.',
    learn: `${scratch(sb('sensing', 'touching color [red]?'), 'floor_color() == "red"')}<p><code>floor_color()</code> <b>returns</b> the colour of the square Pip is on, like <code>"red"</code>. On a plain square it returns <code>None</code>, which means “nothing”.</p><p>It’s a function that answers a question, just like the one you wrote last level.</p>`,
    maps: TURNS.map((t) => trailMap(t, true)),
    ref: 'while not at_flag():\n    move()\n    if floor_color() == "red":\n        turn_right()\n    elif floor_color() == "blue":\n        turn_left()',
    needFlag: true,
    needs: [has('use floor_color()', /floor_color\s*\(\s*\)/)],
    hints: ['Keep going until Pip is at the flag. Each time round: move one square, then check the floor.', 'Two checks: if floor_color() == "red": … elif floor_color() == "blue": …'],
    xp: 65,
  },
  {
    id: 'copy',
    chapter: '7. Functions that answer',
    title: 'Copy the colours',
    goal: 'Walk along the top row and remember its colours. Then paint the bottom row so each square matches the colour <b>above</b> it. Tested on 3 maps.',
    learn: `<p>A list can grow while the program runs, using <code>append</code>:</p><pre class="code">seen = []\nseen.append("red")\nseen.append("blue")\n# seen is now ["red", "blue"]</pre><p>Coming back along the bottom row, Pip faces the <b>other way</b>, so it meets the colours in reverse order. <code>seen.reverse()</code> flips a list round.</p>`,
    maps: [['rgbyr', '.....'], ['bbrygpo', '.......'], ['yrrb', '....']],
    ref: 'seen = [floor_color()]\nwhile not wall_ahead():\n    move()\n    seen.append(floor_color())\nturn_right()\nmove()\nturn_right()\nseen.reverse()\npen_down()\nfor c in seen:\n    set_color(c)\n    if not wall_ahead():\n        move()',
    needPaint: true,
    needs: [has('use append', /\.append\s*\(/)],
    hints: ['Start the list with the first square: seen = [floor_color()]. Then move along, appending each colour.', 'To get to the bottom row: turn right, move, turn right. Then reverse the list and paint like in Rainbow road.'],
    xp: 70,
  },

  /* ---------- 8. Loops inside loops ---------- */
  {
    id: 'bars',
    chapter: '8. Loops inside loops',
    title: 'Bar chart',
    goal: 'Paint a bar chart. <code>scan()</code> gives the height of each bar, from left to right. Tested on 3 charts.',
    learn: `<p>Pip starts at the bottom-left, facing up. For each number, paint a bar that many squares tall, then come back down and step right to the next column.</p><p>A loop inside a loop is called a <b>nested loop</b>. It’s like a <code>repeat</code> block inside another <code>repeat</code> in Scratch. Here the outer loop goes through the bars, and the moving inside each bar is the inner part.</p>`,
    maps: [5, 6, 4].map((w) => Array.from({ length: 6 }, (_, y) => (y === 5 ? 'S' + '.'.repeat(w - 1) : '.'.repeat(w)))),
    data: [[3, 5, 2, 4, 1], [1, 2, 3, 4, 5, 6], [6, 2, 5, 3]],
    dir: 3,
    ref: 'for h in scan():\n    pen_down()\n    move(h - 1)\n    pen_up()\n    turn_around()\n    move(h - 1)\n    turn_left()\n    if not wall_ahead():\n        move()\n    turn_left()',
    needPaint: true,
    needs: [has('use scan()', /scan\s*\(\s*\)/)],
    hints: ['A bar of height 3 is the square Pip is on, plus 2 more: pen_down(), then move(h - 1).', 'Then lift the pen, turn around, come back down, and turn so you can step right. Turn again to face up for the next bar.'],
    xp: 70,
  },
  {
    id: 'fill',
    chapter: '8. Loops inside loops',
    title: 'Paint the whole room',
    goal: 'Paint <b>every</b> square of the room. Tested on 3 rooms of different sizes.',
    learn: '<p>Go along a row, drop down one, come back along the next row, drop down, and so on, like mowing a lawn. Stop when there’s no row left.</p><p><code>break</code> jumps straight out of a loop. It’s handy with <code>while True:</code>, a loop that would go on forever without one:</p><pre class="code">while True:\n    move()\n    if at_flag():\n        break</pre>',
    maps: [['S...', '....', '....'], ['S.....', '......', '......', '......'], ['S..', '...', '...', '...', '...']],
    ref: 'def row():\n    while not wall_ahead():\n        move()\n\npen_down()\nrow()\nwhile True:\n    turn_right()\n    if wall_ahead():\n        break\n    move()\n    turn_right()\n    row()\n    turn_left()\n    if wall_ahead():\n        break\n    move()\n    turn_left()\n    row()',
    needPaint: true,
    hints: ['Make a function row() that paints to the wall. You’ll use it lots.', 'After a row going right, you turn right twice to come back. After a row going left, you turn left twice. Before each drop, check for the bottom wall.'],
    xp: 75,
  },
  {
    id: 'checker',
    chapter: '8. Loops inside loops',
    title: 'Checkerboard',
    goal: 'Paint a 6×6 checkerboard of <b>red</b> and <b>yellow</b>. The top-left square is red.',
    learn: `<p>Use one loop for the rows, and another loop inside it for the squares in each row.</p><p><code>%</code> gives the <b>remainder</b> after dividing. <code>n % 2</code> is 0 for even numbers and 1 for odd numbers. So if <code>(x + y) % 2 == 0</code>, that square is red.</p><p>To paint just one square: <code>pen_down()</code> then <code>pen_up()</code> straight away.</p>`,
    maps: [['S.....', '......', '......', '......', '......', '......']],
    ref: 'for y in range(6):\n    for x in range(6):\n        if (x + y) % 2 == 0:\n            set_color("red")\n        else:\n            set_color("yellow")\n        pen_down()\n        pen_up()\n        if x < 5:\n            move()\n    if y < 5:\n        turn_around()\n        move(5)\n        turn_left()\n        move()\n        turn_left()',
    needPaint: true,
    needs: [has('use a loop inside a loop', /for[^\n]*:\s*\n(\s+)[^\n]*\n?(?:\1[^\n]*\n)*?\s+for\b/)],
    hints: ['for y in range(6): and inside it for x in range(6): x and y say which square you’re on.', 'At the end of each row, go back to the left side and down one: turn around, move 5, turn left, move, turn left.'],
    xp: 80,
  },

  /* ---------- 9. Boss levels ---------- */
  {
    id: 'hunt',
    chapter: '9. Boss levels',
    title: 'Star hunt',
    goal: 'Search the whole room, collect <b>every</b> star, then <code>say</code> how many you found. Tested on 3 rooms.',
    learn: '<p>You don’t know where the stars are, so check every square. Reuse your lawn-mowing idea from <b>Paint the whole room</b>, and count the stars as you go.</p><p>Don’t forget the square Pip starts on!</p>',
    maps: [['S..*', '*...', '..*.'], ['S....*', '......', '.*..*.', '......'], ['S*.', '...', '..*', '*..', '.*.']],
    ref: 'count = 0\n\ndef row():\n    found = 0\n    while not wall_ahead():\n        move()\n        if star_here():\n            found += 1\n    return found\n\nif star_here():\n    count += 1\ncount += row()\nwhile True:\n    turn_right()\n    if wall_ahead():\n        break\n    move()\n    if star_here():\n        count += 1\n    turn_right()\n    count += row()\n    turn_left()\n    if wall_ahead():\n        break\n    move()\n    if star_here():\n        count += 1\n    turn_left()\n    count += row()\nsay(count)',
    needStars: true,
    needSay: true,
    hints: ['A function can’t change a variable from outside it, but it can return a number: make row() return how many stars it found.', 'Check for a star after every single move, including the drops between rows.'],
    xp: 85,
  },
  {
    id: 'bigmaze',
    chapter: '9. Boss levels',
    title: 'The real maze',
    goal: 'Escape all 3 mazes. These have <b>dead ends</b>, so the old Maze runner trick won’t work.',
    learn: '<p>There’s a famous trick for mazes: <b>keep your right hand on the wall</b>. If you can turn right, do it and step forward. If not, go straight. If you can’t go straight either, turn left. You’ll always find the way out (in mazes like these).</p><p>Press <b>Step</b> and watch how Pip goes into a dead end and comes back out.</p>',
    maps: [
      ['S.#....', '#.#.##.', '#...#..', '####.#.', '#....#.', '#.##.#.', '#..#..F'],
      ['S...#..', '.##.#.#', '.#....#', '.#.##.#', '...#..#', '##.#.##', '...#..F'],
      ['S......', '#####.#', '...#...', '.#.#.##', '.#...#.', '.####..', '......F'],
    ],
    ref: 'while not at_flag():\n    if not wall_right():\n        turn_right()\n        move()\n    elif not wall_ahead():\n        move()\n    else:\n        turn_left()',
    needFlag: true,
    needs: [has('use a while loop', /\bwhile\b/)],
    hints: ['Check the right side first. If it’s open: turn right AND move.', 'Order matters: right first, then ahead, then turn left as the last choice.'],
    xp: 90,
  },

  /* ---------- Sandbox ---------- */
  {
    id: 'sandbox',
    chapter: 'Free play',
    title: 'Sandbox',
    goal: 'No goal. Draw something, make Pip dance, try things out.',
    learn: '<p>All the commands work here. Try <code>set_color("red")</code> with <code>pen_down()</code> to make pixel art.</p>',
    maps: [['..............', '..............', '..............', '..............', '..............', '..............', '..S...........', '..............', '..............', '..............']],
    sandbox: true,
    hints: ['Try this: pen_down(), then a loop that moves and turns, changing set_color each time.'],
    starter: 'pen_down()\nfor c in ["red", "orange", "yellow", "green", "blue"]:\n    set_color(c)\n    move(2)\n    turn_right()\n    move(1)\n    turn_left()\n',
    xp: 0,
  },
];

export const findLevel = (id: string): Level | undefined => LEVELS.find((l) => l.id === id);

/** Every command, with the Scratch block it matches (the Commands panel). */
export const COMMANDS: [string, string, string][] = [
  ['move(3)', 'move forward 3 squares (move() is 1)', sb('motion', 'move () steps')],
  ['turn_right()', 'turn 90° clockwise', sb('motion', 'turn ↻ 90')],
  ['turn_left()', 'turn 90° anticlockwise', sb('motion', 'turn ↺ 90')],
  ['turn_around()', 'turn to face the other way', sb('motion', 'turn 180')],
  ['say("Hi!")', 'Pip’s speech bubble', sb('looks', 'say []')],
  ['print("Hi!")', 'write a line in the Console box (not a speech bubble)', sb('vars', 'add to list')],
  ['pen_down()', 'start painting squares', sb('pen', 'pen down')],
  ['pen_up()', 'stop painting', sb('pen', 'pen up')],
  ['set_color("red")', 'red orange yellow green blue purple pink white black teal', sb('pen', 'set pen color')],
  ['wall_ahead()', 'True if a wall is in front', sb('sensing', 'touching?')],
  ['wall_left()  wall_right()', 'True if a wall is on that side', sb('sensing', 'touching?')],
  ['at_flag()', 'True if Pip is on the flag', sb('sensing', 'touching flag?')],
  ['star_here()', 'True if this square had a star', ''],
  ['floor_color()', 'colour of the floor here, like "red" (None if plain)', sb('sensing', 'touching color?')],
  ['scan()', 'a list of data for this map (shown above the map)', ''],
  ['get_x()  get_y()', 'Pip’s square (x across, y down)', sb('motion', 'x position')],
  ['for i in range(4):', 'repeat 4 times (indent the lines inside)', sb('control', 'repeat 4')],
  ['while not at_flag():', 'repeat until', sb('control', 'repeat until')],
  ['if wall_ahead():', 'if … then (else: for the other case)', sb('control', 'if then else')],
  ['score = 0   score += 1', 'set / change a variable', sb('vars', 'change by 1')],
  ['def jump():', 'make your own command', sb('my', 'define')],
  ['return n', 'give back an answer from a function', ''],
  ['things = [1, 2]', 'a list; things.append(3) adds to it', sb('vars', 'add to list')],
];
