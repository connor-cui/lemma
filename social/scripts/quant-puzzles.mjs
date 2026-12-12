// Quant puzzle reels: one entry per puzzle. Rendered by social/scripts/quant-reel.mjs with a scene from
// social/scripts/quant-scenes.mjs. Rules (social/formats/quant-puzzle-reel.md): original puzzle, one
// trick, a one-number answer, a tempting wrong answer that splits the comments, runs live on screen.
//
// lines: what the voice says. Line 0 is the hook (over the logo intro, or over the moving puzzle in the
//   cold open); the second-to-last line is the question; the last plays over the end card.
// keys: words to box in red, per line (consecutive key words share one box).
// popLine: the line during which the objects pop in. simLine: when the live runs start (not cold).
// seedOk(state): accept a random run only if it looks typical and doesn't give the answer away.
// answer: the pinned comment. wrong: the tempting wrong answer (for the caption and planning).

const HOOK = 'Can you solve this quant interview puzzle?';
const BYE = 'Leave your answers in the comments below.';
const HOOK_KEYS = ['quant', 'interview'];

export const PUZZLES = {
  'dice-multiple-of-6': {
    number: 1,
    name: 'Twelve loaded dice',
    scene: 'dice',
    left: 64,
    lines: [
      HOOK,
      'You roll twelve dice.',
      'These three land on six half the time.',
      'These three land on one, three quarters of the time.',
      'These three are fair.',
      'And these three only ever land on two or five.',
      'What is the probability that the total is a multiple of six?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['twelve'], ['six'], ['three', 'quarters'], ['fair'], ['two', 'five'], ['multiple', 'of', 'six'], []],
    popLine: 1,
    rows: [
      { line: 2, faces: [6, 6, 3], odds: [1, 1, 1, 1, 1, 5], label: '\\(P(6) = \\dfrac12\\)' },
      { line: 3, faces: [1, 1, 4], odds: [15, 1, 1, 1, 1, 1], label: '\\(P(1) = \\dfrac34\\)' },
      { line: 4, faces: [2, 5, 3], odds: [1, 1, 1, 1, 1, 1], label: '\\(P(k) = \\dfrac16\\)' },
      { line: 5, faces: [5, 2, 2], odds: [0, 1, 0, 0, 1, 0], label: '\\(P(2) = P(5) = \\dfrac12\\)' },
    ],
    trial(faces, st) {
      const total = faces.reduce((a, b) => a + b, 0);
      st.n++;
      const hit = total % 6 === 0;
      if (hit) st.hits++;
      return { l: `Total <b class="${hit ? 'hit' : ''}">${total}</b>`, hit, ok: hit ? 'multiple of 6' : '', r: `${st.hits} of ${st.n} rolls` };
    },
    seedOk: (st) => st.hits >= 1 && st.hits <= 2,
    answer:
      '1/6. Look at the total mod 6. Whatever the other eleven dice add up to, the fair die adds 1, 2, 3, 4, 5 or 6 with equal chance, and those hit every remainder mod 6 exactly once. So exactly 1 in 6 of its outcomes makes the total a multiple of 6, no matter how the rigged dice are loaded.',
    wrong: 'something messy from the rigged dice',
  },

  'ants-triangle': {
    number: 2,
    name: 'Three ants on a triangle',
    scene: 'ants',
    n: 3,
    lines: [
      HOOK,
      'Three ants sit on the corners of a triangle.',
      'Each one picks a direction at random, and walks along an edge.',
      'What is the probability that no two ants collide?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['three', 'ants'], ['random'], ['no', 'two', 'ants', 'collide'], []],
    popLine: 1,
    simLine: 2,
    seedOk: (st) => st.n >= 4 && st.safe >= 1 && st.safe <= 2,
    answer:
      '1/4. Each ant picks one of 2 directions, so there are 2 x 2 x 2 = 8 equally likely outcomes. Nobody collides only if all three go the same way round: all clockwise or all counterclockwise. That is 2 of the 8, so 2/8 = 1/4. (1/8 forgets that there are two safe ways.)',
    wrong: '1/8',
  },

  'two-dice-one-six': {
    number: 3,
    name: 'At least one six',
    scene: 'dice',
    die: 200,
    labelW: 0,
    lines: [
      HOOK,
      'You roll two fair dice, and a friend peeks.',
      'They tell you: at least one of them is a six.',
      'What is the probability that both are sixes?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['two', 'fair', 'dice'], ['at', 'least', 'one'], ['both'], []],
    popLine: 1,
    rows: [{ line: 2, faces: [6, 3] }],
    step: 0.42,
    trial(faces, st) {
      const six = faces.includes(6);
      if (!six) return { l: '<span class="dim">no six, roll again</span>', hit: false, r: st.n ? `${st.hits} of ${st.n} rolls with a six` : '' };
      st.n++;
      const both = faces[0] === 6 && faces[1] === 6;
      if (both) st.hits++;
      return { l: both ? '<b class="hit">Double six</b>' : '<b>One six</b>', hit: both, r: `${st.hits} of ${st.n} rolls with a six` };
    },
    seedOk: (st) => st.n >= 3 && st.hits === 0,
    answer:
      '1/11. Of the 36 equally likely rolls, 11 have at least one six (six with the first die, six with the second, minus the double counted 6-6). Only one of those 11 is double six. So 1/11, not 1/6: knowing "at least one is a six" does not tell you which die it is.',
    wrong: '1/6',
  },

  'broken-stick': {
    number: 4,
    name: 'The broken stick',
    scene: 'stick',
    lines: [
      HOOK,
      'You break a stick at two random points.',
      'Now you have three pieces.',
      'What is the probability that the three pieces can form a triangle?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['two', 'random', 'points'], ['three', 'pieces'], ['form', 'a', 'triangle'], []],
    popLine: 1,
    simLine: 2,
    seedOk: (st) => st.n >= 3 && st.ok === 1,
    answer:
      '1/4. Three lengths make a triangle exactly when each is shorter than the other two put together, which here means every piece is shorter than half the stick. Plot the two break points as a random point in a square: the region where no piece reaches half is 1/4 of the square. (1/2 is the tempting guess.)',
    wrong: '1/2',
  },

  'coin-hh': {
    number: 5,
    name: 'Waiting for heads, heads',
    scene: 'coins',
    pattern: 'HH',
    lines: [
      HOOK,
      'You flip a fair coin, again and again.',
      'You stop the moment you see two heads in a row.',
      'On average, how many flips does that take?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['fair', 'coin'], ['two', 'heads', 'in', 'a', 'row'], ['on', 'average'], []],
    popLine: 1,
    simLine: 2,
    seedOk: (st) => st.lens.length >= 3 && st.maxLen <= 24 && st.lens.some((x) => x >= 7) && st.lens.some((x) => x <= 3) && !st.lens.includes(6),
    answer:
      '6. Let E be the expected number of flips. A first flip of tails wastes one flip: E + 1. Heads then tails wastes two: E + 2. Heads then heads is done in 2. So E = (1/2)(E + 1) + (1/4)(E + 2) + (1/4)(2), which gives E = 6. The tempting answer is 4 (two heads have a 1 in 4 chance on any two flips), but a near miss (H then T) sends you all the way back to the start, which is why it takes longer.',
    wrong: '4',
  },

  'nine-or-ten': {
    number: 6,
    name: 'Nine or ten',
    scene: 'dice',
    die: 170,
    labelW: 0,
    lines: [
      HOOK,
      'You roll three fair dice and add them up.',
      'Nine and ten can each be made from six different combinations.',
      'So which total comes up more often: nine, or ten?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['three', 'fair', 'dice'], ['six', 'different', 'combinations'], ['nine', 'or', 'ten'], []],
    popLine: 1,
    rows: [{ line: 2, faces: [3, 2, 4] }],
    step: 0.34,
    trial(faces, st) {
      const total = faces.reduce((a, b) => a + b, 0);
      st.n++;
      st.c9 = (st.c9 || 0) + (total === 9 ? 1 : 0);
      st.c10 = (st.c10 || 0) + (total === 10 ? 1 : 0);
      const hit = total === 9 || total === 10;
      return { l: `Total <b class="${hit ? 'hit' : ''}">${total}</b>`, hit, r: `nine: ${st.c9} &nbsp; ten: ${st.c10} &nbsp; (${st.n} rolls)` };
    },
    seedOk: (st) => st.c9 >= 1 && st.c9 === st.c10,
    answer:
      'Ten. Count ordered rolls, not combinations: 10 comes up in 27 of the 216 rolls, 9 in only 25. A combination like 3+3+3 can be rolled one way, while 1+2+6 can be rolled six ways, and 10 has more of the many-way combinations. Gamblers noticed this at the table, and Galileo explained it around 1620.',
    wrong: 'they are equally likely',
  },

  'ants-square': {
    number: 7,
    name: 'Four ants on a square',
    scene: 'ants',
    n: 4,
    lines: [
      HOOK,
      'Four ants sit on the corners of a square.',
      'Each one picks a direction at random, and walks along an edge.',
      'What is the probability that no two ants collide?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['four', 'ants'], ['random'], ['no', 'two', 'ants', 'collide'], []],
    popLine: 1,
    simLine: 2,
    seedOk: (st) => st.n >= 4 && st.safe === 1,
    answer:
      '1/8. Each of the 4 ants has 2 choices: 2^4 = 16 equally likely outcomes. No collision only when all four go the same way round (all clockwise or all counterclockwise): 2 of 16 = 1/8. Same idea as the triangle, one more ant: n ants give 2/2^n.',
    wrong: '1/16',
  },
  'coin-ht': {
    number: 8,
    name: 'Waiting for heads, tails',
    scene: 'coins',
    pattern: 'HT',
    lines: [
      HOOK,
      'You flip a fair coin, again and again.',
      'This time you stop the moment you see heads, then tails.',
      'On average, how many flips does that take?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['fair', 'coin'], ['heads', 'then', 'tails'], ['on', 'average'], []],
    popLine: 1,
    simLine: 2,
    seedOk: (st) => st.lens.length >= 3 && st.maxLen <= 16 && st.lens.some((x) => x >= 6) && st.lens.some((x) => x <= 3) && !st.lens.includes(4),
    answer:
      '4. Wait for the first heads: 2 flips on average. After that, any heads keeps you exactly where you are (you still have a heads to build on), so you just wait for the first tails: 2 more flips. 2 + 2 = 4. Heads, heads takes 6, because a tails there sends you all the way back to the start.',
    wrong: '6',
  },
};
