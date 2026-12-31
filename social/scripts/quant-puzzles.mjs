// Quant puzzle reels: one entry per puzzle. Rendered by social/scripts/quant-reel.mjs with a scene from
// social/scripts/quant-scenes.mjs. Rules (social/formats/quant-puzzle-reel.md): original puzzle, one
// trick, a one-number answer, a tempting wrong answer that splits the comments, runs live on screen.
//
// lines: what the voice says. Line 0 is the hook (over the moving puzzle in the cold open, or over the
//   logo intro); the second-to-last line is the question; the last plays over the end card. New puzzles
//   get their own one-sentence hook naming the characters and the stakes; HOOK is only for old entries.
// keys: words to box in red, per line (consecutive key words share one box).
// popLine: the line during which the objects pop in. simLine: when the live runs start (not cold).
// seedOk(state): accept a random run only if it looks typical and doesn't give the answer away.
// answer: the pinned comment. wrong: the tempting wrong answer (for the caption and planning).

const HOOK = 'Can you solve this quant interview puzzle?';
// End card (owner, 2026-12-12): answers in the comments, then Lemma Math and its link to practice.
const BYE = 'Leave your answers below, and visit Lemma Math to practice.';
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
    keys: [
      HOOK_KEYS,
      ['twelve'],
      ['six'],
      ['three', 'quarters'],
      ['fair'],
      ['two', 'five'],
      ['multiple', 'of', 'six'],
      [],
    ],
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
      return {
        l: `Total <b class="${hit ? 'hit' : ''}">${total}</b>`,
        hit,
        ok: hit ? 'multiple of 6' : '',
        r: `${st.hits} of ${st.n} rolls`,
      };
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
      if (!six)
        return {
          l: '<span class="dim">no six, roll again</span>',
          hit: false,
          r: st.n ? `${st.hits} of ${st.n} rolls with a six` : '',
        };
      st.n++;
      const both = faces[0] === 6 && faces[1] === 6;
      if (both) st.hits++;
      return {
        l: both ? '<b class="hit">Double six</b>' : '<b>One six</b>',
        hit: both,
        r: `${st.hits} of ${st.n} rolls with a six`,
      };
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
    seedOk: (st) =>
      st.lens.length >= 3 &&
      st.maxLen <= 24 &&
      st.lens.some((x) => x >= 7) &&
      st.lens.some((x) => x <= 3) &&
      !st.lens.includes(6),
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
    keys: [
      HOOK_KEYS,
      ['three', 'fair', 'dice'],
      ['six', 'different', 'combinations'],
      ['nine', 'or', 'ten'],
      [],
    ],
    popLine: 1,
    rows: [{ line: 2, faces: [3, 2, 4] }],
    step: 0.34,
    trial(faces, st) {
      const total = faces.reduce((a, b) => a + b, 0);
      st.n++;
      st.c9 = (st.c9 || 0) + (total === 9 ? 1 : 0);
      st.c10 = (st.c10 || 0) + (total === 10 ? 1 : 0);
      const hit = total === 9 || total === 10;
      return {
        l: `Total <b class="${hit ? 'hit' : ''}">${total}</b>`,
        hit,
        r: `nine: ${st.c9} &nbsp; ten: ${st.c10} &nbsp; (${st.n} rolls)`,
      };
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
    seedOk: (st) =>
      st.lens.length >= 3 &&
      st.maxLen <= 16 &&
      st.lens.some((x) => x >= 6) &&
      st.lens.some((x) => x <= 3) &&
      !st.lens.includes(4),
    answer:
      '4. Wait for the first heads: 2 flips on average. After that, any heads keeps you exactly where you are (you still have a heads to build on), so you just wait for the first tails: 2 more flips. 2 + 2 = 4. Heads, heads takes 6, because a tails there sends you all the way back to the start.',
    wrong: '6',
  },
  // Second daily slot (owner, 2026-12-12: post more to grow followers and impressions).
  'product-even': {
    number: 9,
    name: 'An even product',
    scene: 'dice',
    die: 170,
    labelW: 0,
    lines: [
      HOOK,
      'You roll three fair dice.',
      'Then you multiply the three numbers together.',
      'What is the probability that the product is even?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['three', 'fair', 'dice'], ['multiply'], ['even'], []],
    popLine: 1,
    rows: [{ line: 2, faces: [3, 5, 2] }],
    step: 0.34,
    trial(faces, st) {
      const prod = faces.reduce((a, b) => a * b, 1);
      st.n++;
      const hit = prod % 2 === 0;
      if (hit) st.hits++;
      return {
        l: `Product <b class="${hit ? 'hit' : ''}">${prod}</b>`,
        hit,
        r: `${st.hits} even in ${st.n} rolls`,
      };
    },
    seedOk: (st) => st.n >= 6 && st.n - st.hits >= 1 && st.n - st.hits <= 2 && st.hits * 8 !== st.n * 7,
    answer:
      '7/8. The product is odd only when all three dice are odd: (1/2)^3 = 1/8. Every other roll has an even number somewhere, which makes the whole product even. So 1 - 1/8 = 7/8. (1/2 is the tempting guess.)',
    wrong: '1/2',
  },

  'coin-hth': {
    number: 10,
    name: 'Heads, tails, heads',
    scene: 'coins',
    pattern: 'HTH',
    lines: [
      HOOK,
      'You flip a fair coin, again and again.',
      'You stop the moment you see heads, tails, heads.',
      'On average, how many flips does that take?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['fair', 'coin'], ['heads', 'tails', 'heads'], ['on', 'average'], []],
    popLine: 1,
    simLine: 2,
    seedOk: (st) => st.lens.length >= 2 && st.maxLen <= 22 && !st.lens.includes(10) && !st.lens.includes(8),
    answer:
      '10. Track how much of H T H you have: nothing, H, or H T. From nothing, heads moves you to H. From H, tails moves you to H T (heads keeps you at H). From H T, heads finishes, but tails sends you all the way back to nothing. Writing the average wait from each state: E0 = 1 + E0/2 + E1/2, E1 = 1 + E1/2 + E2/2, E2 = 1 + E0/2. That gives E2 = 6, E1 = 8, E0 = 10. The tempting answer is 8, since any three flips match with chance 1/8, but a miss after H T throws the whole run away.',
    wrong: '8',
  },

  'first-bigger': {
    number: 11,
    name: 'Beat the second die',
    scene: 'dice',
    die: 200,
    labelW: 0,
    lines: [
      HOOK,
      'You roll two fair dice, one after the other.',
      'You win if the first number is strictly bigger.',
      'What is the probability that you win?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['two', 'fair', 'dice'], ['strictly', 'bigger'], ['you', 'win'], []],
    popLine: 1,
    rows: [{ line: 2, faces: [5, 2] }],
    step: 0.42,
    trial(faces, st) {
      st.n++;
      const hit = faces[0] > faces[1];
      if (hit) st.hits++;
      if (faces[0] === faces[1]) st.ties = (st.ties || 0) + 1;
      const l = hit
        ? '<b class="hit">First is bigger</b>'
        : faces[0] === faces[1]
          ? '<b>Tie</b>'
          : '<b>Second is bigger</b>';
      return { l, hit, r: `${st.hits} wins in ${st.n} rolls` };
    },
    seedOk: (st) =>
      st.n >= 5 && st.ties >= 1 && st.hits >= 1 && st.hits * 2 !== st.n && st.hits * 12 !== st.n * 5,
    answer:
      '5/12. Six of the 36 rolls are ties. The other 30 split evenly between "first bigger" and "second bigger", so the first die wins in 15 of 36 = 5/12. (1/2 forgets the ties.)',
    wrong: '1/2',
  },

  'sum7-different': {
    number: 12,
    name: 'Seven, no doubles',
    scene: 'dice',
    die: 200,
    labelW: 0,
    lines: [
      HOOK,
      'You roll two fair dice, and a friend peeks.',
      'They tell you the dice show different numbers.',
      'What is the probability that they add up to seven?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['two', 'fair', 'dice'], ['different', 'numbers'], ['add', 'up', 'to', 'seven'], []],
    popLine: 1,
    rows: [{ line: 2, faces: [3, 4] }],
    step: 0.42,
    trial(faces, st) {
      if (faces[0] === faces[1])
        return {
          l: '<span class="dim">doubles, roll again</span>',
          hit: false,
          r: st.n ? `${st.hits} sevens in ${st.n} rolls` : '',
        };
      st.n++;
      const sum = faces[0] + faces[1];
      const hit = sum === 7;
      if (hit) st.hits++;
      return {
        l: `Sum <b class="${hit ? 'hit' : ''}">${sum}</b>`,
        hit,
        r: `${st.hits} sevens in ${st.n} rolls`,
      };
    },
    seedOk: (st) => st.n >= 4 && st.hits >= 1 && st.hits * 5 !== st.n && st.hits * 6 !== st.n,
    answer:
      '1/5. Of the 36 rolls, 6 are doubles, so 30 show different numbers. All 6 rolls that make seven (1-6, 2-5, 3-4 and the reverse) use different numbers, so the chance is 6/30 = 1/5. Ruling out doubles removes rolls that could never make seven, which pushes the odds up from 1/6.',
    wrong: '1/6',
  },

  'product-square': {
    number: 13,
    name: 'A perfect square',
    scene: 'dice',
    die: 200,
    labelW: 0,
    lines: [
      HOOK,
      'You roll two fair dice.',
      'Then you multiply the two numbers.',
      'What is the probability that the product is a perfect square?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['two', 'fair', 'dice'], ['multiply'], ['perfect', 'square'], []],
    popLine: 1,
    rows: [{ line: 2, faces: [2, 3] }],
    step: 0.42,
    trial(faces, st) {
      st.n++;
      const prod = faces[0] * faces[1];
      const hit = Number.isInteger(Math.sqrt(prod));
      if (hit) st.hits++;
      if (hit && faces[0] !== faces[1]) st.mixed = (st.mixed || 0) + 1;
      return {
        l: `Product <b class="${hit ? 'hit' : ''}">${prod}</b>`,
        hit,
        r: `${st.hits} squares in ${st.n} rolls`,
      };
    },
    seedOk: (st) => st.n >= 5 && st.hits >= 1 && !st.mixed && st.hits * 9 !== st.n * 2,
    answer:
      '2/9. Doubles always make a square: that is 6 of the 36 rolls. But so do 1 x 4 and 4 x 1, which make 4. That is 8 of 36 = 2/9. (1/6 counts only the doubles.)',
    wrong: '1/6',
  },

  'coin-hhh': {
    number: 14,
    name: 'Three heads in a row',
    scene: 'coins',
    pattern: 'HHH',
    lines: [
      HOOK,
      'You flip a fair coin, again and again.',
      'You stop the moment you see three heads in a row.',
      'On average, how many flips does that take?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['fair', 'coin'], ['three', 'heads', 'in', 'a', 'row'], ['on', 'average'], []],
    popLine: 1,
    simLine: 2,
    seedOk: (st) =>
      st.lens.length >= 2 &&
      st.maxLen <= 22 &&
      st.lens.some((x) => x >= 9) &&
      !st.lens.includes(14) &&
      !st.lens.includes(8),
    answer:
      '14. First get two heads in a row: 6 flips on average. Then flip once more. Half the time it is heads and you are done; half the time it is tails and you are back at the start. So E = 6 + 1 + E/2, which gives E = 14. (8 is the tempting answer: three heads have a 1 in 8 chance on any three flips.)',
    wrong: '8',
  },

  'all-different': {
    number: 15,
    name: 'Three different numbers',
    scene: 'dice',
    die: 170,
    labelW: 0,
    lines: [
      HOOK,
      'You roll three fair dice.',
      'You win if all three show different numbers.',
      'What is the probability that you win?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['three', 'fair', 'dice'], ['all', 'three', 'different'], ['you', 'win'], []],
    popLine: 1,
    rows: [{ line: 2, faces: [1, 4, 6] }],
    step: 0.34,
    trial(faces, st) {
      st.n++;
      const hit = new Set(faces).size === 3;
      if (hit) st.hits++;
      return {
        l: hit ? '<b class="hit">All different</b>' : '<b>A repeat</b>',
        hit,
        r: `${st.hits} wins in ${st.n} rolls`,
      };
    },
    seedOk: (st) => st.n >= 6 && st.hits >= 2 && st.n - st.hits >= 2 && st.hits * 9 !== st.n * 5,
    answer:
      '5/9. The second die has to miss the first: 5/6. The third has to miss both: 4/6. So 5/6 x 4/6 = 20/36 = 5/9, a bit better than even. (1/2 is the tempting guess.)',
    wrong: '1/2',
  },

  // Quant-only from 2026-12-12 (owner): more puzzles a day, all animations.

  'a-six-in-two': {
    number: 16,
    name: 'At least one six',
    scene: 'dice',
    die: 200,
    labelW: 0,
    lines: [
      HOOK,
      'You roll two fair dice.',
      'You win if at least one of them shows a six.',
      'What is the probability that you win?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['two', 'fair', 'dice'], ['at', 'least', 'one', 'six'], ['you', 'win'], []],
    popLine: 1,
    rows: [{ line: 2, faces: [6, 3] }],
    step: 0.42,
    trial(faces, st) {
      st.n++;
      const hit = faces.includes(6);
      if (hit) st.hits++;
      return {
        l: hit ? '<b class="hit">A six</b>' : '<b>No six</b>',
        hit,
        r: `${st.hits} wins in ${st.n} rolls`,
      };
    },
    seedOk: (st) =>
      st.n >= 6 && st.hits >= 1 && st.n - st.hits >= 3 && st.hits * 3 !== st.n && st.hits * 36 !== st.n * 11,
    answer:
      '11/36. Count the rolls with no six: 5 x 5 = 25 of 36. Everything else has a six: 36 - 25 = 11, so 11/36. The tempting 1/6 + 1/6 = 1/3 counts double six twice.',
    wrong: '1/3',
  },

  'sum-prime': {
    number: 17,
    name: 'A prime sum',
    scene: 'dice',
    die: 200,
    labelW: 0,
    lines: [
      HOOK,
      'You roll two fair dice and add them.',
      'You win if the sum is a prime number.',
      'What is the probability that you win?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['two', 'fair', 'dice'], ['prime', 'number'], ['you', 'win'], []],
    popLine: 1,
    rows: [{ line: 2, faces: [2, 5] }],
    step: 0.42,
    trial(faces, st) {
      st.n++;
      const sum = faces[0] + faces[1];
      const hit = [2, 3, 5, 7, 11].includes(sum);
      if (hit) st.hits++;
      return {
        l: `Sum <b class="${hit ? 'hit' : ''}">${sum}</b>`,
        hit,
        r: `${st.hits} primes in ${st.n} rolls`,
      };
    },
    seedOk: (st) =>
      st.n >= 6 && st.hits >= 2 && st.n - st.hits >= 2 && st.hits * 2 !== st.n && st.hits * 12 !== st.n * 5,
    answer:
      '5/12. The prime sums are 2, 3, 5, 7 and 11. They come up in 1 + 2 + 4 + 6 + 2 = 15 of the 36 rolls: 15/36 = 5/12. Five of the eleven possible sums are prime, but the sums are not equally likely.',
    wrong: '5/11',
  },

  'differ-by-one': {
    number: 18,
    name: 'One apart',
    scene: 'dice',
    die: 200,
    labelW: 0,
    lines: [
      HOOK,
      'You roll two fair dice.',
      'You win if the numbers are exactly one apart.',
      'What is the probability that you win?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['two', 'fair', 'dice'], ['exactly', 'one', 'apart'], ['you', 'win'], []],
    popLine: 1,
    rows: [{ line: 2, faces: [3, 4] }],
    step: 0.42,
    trial(faces, st) {
      st.n++;
      const hit = Math.abs(faces[0] - faces[1]) === 1;
      if (hit) st.hits++;
      return {
        l: hit ? '<b class="hit">One apart</b>' : '<b>Not one apart</b>',
        hit,
        r: `${st.hits} wins in ${st.n} rolls`,
      };
    },
    seedOk: (st) =>
      st.n >= 6 && st.hits >= 1 && st.n - st.hits >= 2 && st.hits * 3 !== st.n && st.hits * 18 !== st.n * 5,
    answer:
      '5/18. There are 5 neighbouring pairs (1-2, 2-3, 3-4, 4-5, 5-6), and each can land in either order: 10 of 36 rolls = 5/18. (1/3 is the tempting guess.)',
    wrong: '1/3',
  },

  'product-odd': {
    number: 19,
    name: 'An odd product',
    scene: 'dice',
    die: 200,
    labelW: 0,
    lines: [
      HOOK,
      'You roll two fair dice.',
      'Then you multiply the two numbers.',
      'What is the probability that the product is odd?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['two', 'fair', 'dice'], ['multiply'], ['odd'], []],
    popLine: 1,
    rows: [{ line: 2, faces: [3, 5] }],
    step: 0.42,
    trial(faces, st) {
      st.n++;
      const prod = faces[0] * faces[1];
      const hit = prod % 2 === 1;
      if (hit) st.hits++;
      return {
        l: `Product <b class="${hit ? 'hit' : ''}">${prod}</b>`,
        hit,
        r: `${st.hits} odd in ${st.n} rolls`,
      };
    },
    seedOk: (st) =>
      st.n >= 6 && st.hits >= 1 && st.n - st.hits >= 2 && st.hits * 4 !== st.n && st.hits * 2 !== st.n,
    answer:
      '1/4. A product is odd only when both numbers are odd: 1/2 x 1/2 = 1/4. One even number anywhere makes the whole product even. (1/2 is the tempting guess.)',
    wrong: '1/2',
  },

  'three-same': {
    number: 20,
    name: 'Three of a kind',
    scene: 'dice',
    die: 170,
    labelW: 0,
    lines: [
      HOOK,
      'You roll three fair dice.',
      'You win if all three show the same number.',
      'What is the probability that you win?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['three', 'fair', 'dice'], ['all', 'three', 'the', 'same'], ['you', 'win'], []],
    popLine: 1,
    rows: [{ line: 2, faces: [4, 4, 4] }],
    step: 0.34,
    trial(faces, st) {
      st.n++;
      const hit = faces[0] === faces[1] && faces[1] === faces[2];
      if (hit) st.hits++;
      return {
        l: hit ? '<b class="hit">Three of a kind</b>' : '<b>Not all the same</b>',
        hit,
        r: `${st.hits} wins in ${st.n} rolls`,
      };
    },
    seedOk: (st) => st.n >= 8 && st.hits <= 1,
    answer:
      '1/36. The first die can be anything. The second must match it (1/6) and so must the third (1/6): 1/36. The tempting 1/216 is the chance of three sixes, one particular triple, not any triple.',
    wrong: '1/216',
  },

  'six-in-four': {
    number: 21,
    name: 'A six in four rolls',
    scene: 'dice',
    die: 160,
    labelW: 0,
    lines: [
      HOOK,
      'You roll four fair dice.',
      'You win if at least one of them shows a six.',
      'Is this better than a coin flip? What are the odds?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['four', 'fair', 'dice'], ['at', 'least', 'one', 'six'], ['coin', 'flip'], []],
    popLine: 1,
    rows: [{ line: 2, faces: [6, 2, 5, 3] }],
    step: 0.34,
    trial(faces, st) {
      st.n++;
      const hit = faces.includes(6);
      if (hit) st.hits++;
      return {
        l: hit ? '<b class="hit">A six</b>' : '<b>No six</b>',
        hit,
        r: `${st.hits} wins in ${st.n} rolls`,
      };
    },
    seedOk: (st) =>
      st.n >= 6 && st.hits >= 2 && st.n - st.hits >= 2 && st.hits * 3 !== st.n * 2 && st.hits * 2 !== st.n,
    answer:
      '671/1296, about 51.8%: just better than a coin flip. No six on four dice has probability (5/6)^4 = 625/1296, so at least one six is 671/1296. The tempting 4 x 1/6 = 2/3 counts rolls with several sixes more than once. This exact bet won the Chevalier de Méré money in the 1600s.',
    wrong: '2/3',
  },

  'coin-hhhh': {
    number: 22,
    name: 'Four heads in a row',
    scene: 'coins',
    pattern: 'HHHH',
    lines: [
      HOOK,
      'You flip a fair coin, again and again.',
      'You stop the moment you see four heads in a row.',
      'On average, how many flips does that take?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['fair', 'coin'], ['four', 'heads', 'in', 'a', 'row'], ['on', 'average'], []],
    popLine: 1,
    simLine: 2,
    seedOk: (st) => st.lens.length >= 1 && st.maxLen <= 26 && !st.lens.includes(30) && !st.lens.includes(16),
    answer:
      '30. Each extra head in a row doubles the wait and adds 2: one head takes 2 flips, two take 6, three take 14, four take 30 (E = 2^(n+1) - 2). A tails anywhere sends you back to the start. (16 is the tempting answer: four heads have a 1 in 16 chance on any four flips.)',
    wrong: '16',
  },

  'coin-htht': {
    number: 23,
    name: 'Heads, tails, heads, tails',
    scene: 'coins',
    pattern: 'HTHT',
    lines: [
      HOOK,
      'You flip a fair coin, again and again.',
      'You stop the moment you see heads, tails, heads, tails.',
      'On average, how many flips does that take?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['fair', 'coin'], ['heads', 'tails', 'heads', 'tails'], ['on', 'average'], []],
    popLine: 1,
    simLine: 2,
    seedOk: (st) => st.lens.length >= 1 && st.maxLen <= 26 && !st.lens.includes(20) && !st.lens.includes(16),
    answer:
      '20. A pattern that overlaps itself takes longer. H T H T overlaps itself after two flips (its end, H T, is its start), and the average wait is 2^4 + 2^2 = 20 instead of 16. H H T T, which has no overlap, takes exactly 16. (16 is the tempting answer.)',
    wrong: '16',
  },

  // People scenes (owner, 2026-12-12: hard puzzles, little people, the reference reel's pictogram look).
  'plane-seats': {
    number: 24,
    name: 'The lost boarding pass',
    scene: 'plane',
    topic: 'Probability',
    n: 8,
    lines: [
      HOOK,
      'A hundred people board a full plane, one at a time.',
      'The first lost their pass, and sits in a random seat.',
      'Everyone else takes their own seat, or a random free one.',
      'What is the chance the last person gets their own seat?',
      BYE,
    ],
    keys: [
      HOOK_KEYS,
      ['hundred', 'people'],
      ['random', 'seat'],
      ['random', 'free', 'one'],
      ['last', 'person'],
      [],
    ],
    popLine: 1,
    simLine: 2,
    seedOk: (st) =>
      st.n >= 3 &&
      st.hits >= 1 &&
      st.hits * 2 !== st.n &&
      st.hits * 8 !== st.n &&
      st.first !== 0 &&
      st.chain >= 1,
    answer:
      '1/2. Watch the first time anyone sits in seat 1 or seat 100. Every random pick until then is equally likely to land on either one. If seat 1 goes first, everyone after, including the last person, gets their own seat; if seat 100 goes first, the last person cannot. So it is a coin flip: 1/2, for 100 seats or for 8. (1/100 is the tempting answer.)',
    wrong: '1/100',
  },

  'ticket-queue': {
    number: 25,
    name: 'No change at the cinema',
    scene: 'queue',
    topic: 'Probability',
    n: 20,
    lines: [
      HOOK,
      'Twenty people queue for tickets at five dollars.',
      'Ten hold a five, ten hold a ten.',
      'The till starts empty, and the queue is random.',
      'What is the chance nobody ever waits for change?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['twenty', 'people'], ['five', 'ten'], ['empty', 'random'], ['nobody', 'waits'], []],
    popLine: 1,
    simLine: 2,
    seedOk: (st) =>
      st.n >= 4 && st.ok === 1 && st.n !== 11 && st.n !== 2 && st.n !== 3 && st.stops[0] >= 0 && st.stops.some((x) => x >= 4),
    answer:
      '1/11. Write the queue as a path: a five steps up, a ten steps down. Nobody waits exactly when the path never dips below zero. Of the C(20,10) = 184,756 equally likely orders, 16,796 (the 10th Catalan number) never dip, and 16,796/184,756 = 1/11. With n fives and n tens it is 1/(n+1). (1/2 is the tempting guess.)',
    wrong: '1/2',
  },

  // Animal scenes: a frog on lily pads.
  'frog-last-pad': {
    number: 26,
    name: 'The last lily pad',
    scene: 'pond',
    topic: 'Probability',
    n: 12,
    lines: [
      HOOK,
      'A frog hops around a pond of twelve pads.',
      'It starts on one, and jumps left or right, randomly.',
      'It stops once it has visited every single pad.',
      'Which pad is the most likely to be the last?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['twelve', 'pads'], ['left', 'right'], ['every', 'single', 'pad'], ['most', 'likely'], []],
    popLine: 1,
    simLine: 2,
    seedOk: (st) => st.n >= 2 && ![1, 6, 11].includes(st.lasts[0]) && new Set(st.lasts).size === st.lasts.length && st.lasts.filter((x) => x === 6).length <= 1,
    answer:
      'None: all eleven other pads are equally likely, 1/11 each. For a pad to be last, the frog first has to reach one of its two neighbours, then walk all the way round the long way to the other neighbour without touching it. That second walk succeeds with chance 1/11 whichever pad you pick, so distance from the start never matters. (The tempting answer is the pad straight across, number 7.)',
    wrong: 'the pad straight across (7)',
  },

  'prisoners-boxes': {
    number: 27,
    name: 'A hundred prisoners',
    scene: 'boxes',
    topic: 'Probability',
    lines: [
      HOOK,
      'A hundred prisoners enter a room, one at a time.',
      'Inside, a hundred boxes hold their names, shuffled.',
      'Each may open fifty boxes, and all must find their own name.',
      'They can plan first, but never talk again.',
      'With the best plan, what is the chance they all succeed?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['hundred', 'prisoners'], ['shuffled'], ['fifty', 'boxes'], ['plan', 'first'], ['best', 'plan'], []],
    popLine: 1,
    gridLine: 2,
    simLine: 3,
    seedOk: (st) => st.n >= 4 && st.freed * 5 >= st.n && st.freed * 2 < st.n && st.freed * 3 !== st.n,
    answer:
      'About 31% (0.3118). Each prisoner opens the box with their own number, then the box named by what they find, and so on. That walks round a cycle of the shuffle, so everyone succeeds exactly when no cycle is longer than 50. The chance of a longer one is 1/51 + 1/52 + ... + 1/100 = 0.688, which leaves 31.2%. (The tempting answer is (1/2)^100, basically zero: that is what random guessing gives.)',
    wrong: 'basically zero',
  },

  'penney-thh': {
    number: 28,
    name: 'The penguin bet',
    scene: 'race',
    topic: 'Probability',
    patterns: ['HHH', 'THH'],
    lines: [
      HOOK,
      'Two penguins bet on one stream of fair coin flips.',
      'You pick heads, heads, heads. I pick tails, heads, heads.',
      'Whoever sees their pattern first wins the fish.',
      'What is the chance that I beat you?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['two', 'penguins'], ['heads', 'tails'], ['first', 'wins'], ['i', 'beat', 'you'], []],
    popLine: 1,
    signLine: 2,
    simLine: 3,
    seedOk: (st) => {
      const you = st.wins.filter((w) => w === 0).length;
      return st.wins.length >= 3 && you === 1 && st.wins[0] === 1 && st.lens[0] >= 5 && st.wins.length !== 8 && Math.max(...st.lens) <= 14;
    },
    answer:
      '7/8. You win only if the very first three flips are heads, heads, heads: 1/8. Otherwise a tails has already shown up, and to reach three heads in a row after it, the stream must first pass through tails, heads, heads, which is my pattern. So I win 7 times in 8. (1/2 is the tempting answer, since any three flips are equally likely to match either pattern.)',
    wrong: '1/2',
  },

  'coin-hhth': {
    number: 29,
    name: 'Heads, heads, tails, heads',
    scene: 'coins',
    pattern: 'HHTH',
    lines: [
      HOOK,
      'You flip a fair coin, again and again.',
      'You stop the moment you see heads, heads, tails, heads.',
      'On average, how many flips does that take?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['fair', 'coin'], ['heads', 'heads', 'tails', 'heads'], ['on', 'average'], []],
    popLine: 1,
    simLine: 2,
    seedOk: (st) => st.lens.length >= 1 && st.maxLen <= 26 && !st.lens.includes(18) && !st.lens.includes(16),
    answer:
      '18. H H T H ends with the same H it starts with, so a near miss can keep a head already in hand. The average wait is the sum of 2^k over each length k where the pattern\'s end matches its start: 2^4 + 2^1 = 18. H H T T has no such overlap and takes exactly 16. (16 is the tempting answer: four flips match with chance 1 in 16.)',
    wrong: '16',
  },

  'penney-hth': {
    number: 30,
    name: 'The penguin bet, round two',
    scene: 'race',
    topic: 'Probability',
    patterns: ['HTH', 'HHT'],
    lines: [
      HOOK,
      'Two penguins bet on one stream of fair coin flips.',
      'You pick heads, tails, heads. I pick heads, heads, tails.',
      'Whoever sees their pattern first wins the fish.',
      'What is the chance that I beat you?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['two', 'penguins'], ['heads', 'tails'], ['first', 'wins'], ['i', 'beat', 'you'], []],
    popLine: 1,
    signLine: 2,
    simLine: 3,
    seedOk: (st) => {
      const me = st.wins.filter((w) => w === 1).length;
      const n = st.wins.length;
      return n >= 3 && me >= 1 && n - me >= 1 && me * 3 !== 2 * n && me * 2 !== n && st.lens[0] >= 4 && Math.max(...st.lens) <= 14;
    },
    answer:
      '2/3. Wait for the first heads. If the next flip is heads too, I have already won: H H just keeps going until a tails, and that tails completes my H H T before your H T H can appear. If the next flip is tails instead, you win on a heads (half the time), and otherwise we start over. Solving it: I win 2 times in 3. (1/2 is the tempting answer, since any three flips are equally likely to match either pattern.)',
    wrong: '1/2',
  },

  'penney-hht': {
    number: 31,
    name: 'The penguin bet, round three',
    scene: 'race',
    topic: 'Probability',
    patterns: ['HHT', 'THH'],
    lines: [
      HOOK,
      'Two penguins bet on one stream of fair coin flips.',
      'You pick heads, heads, tails. I pick tails, heads, heads.',
      'Whoever sees their pattern first wins the fish.',
      'What is the chance that I beat you?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['two', 'penguins'], ['heads', 'tails'], ['first', 'wins'], ['i', 'beat', 'you'], []],
    popLine: 1,
    signLine: 2,
    simLine: 3,
    seedOk: (st) => {
      const me = st.wins.filter((w) => w === 1).length;
      const n = st.wins.length;
      return n >= 3 && me >= 1 && n - me >= 1 && me * 4 !== 3 * n && me * 2 !== n && st.lens[0] >= 4 && Math.max(...st.lens) <= 14;
    },
    answer:
      '3/4. You win only if the stream opens with heads, heads: then it keeps going until a tails, and that completes your H H T. 1 start in 4 is H H. Any other start puts a tails in front of the first double heads, and that is exactly my T H H, so I win. That makes it 3 in 4 for me. (1/2 is the tempting answer, since any three flips are equally likely to match either pattern.)',
    wrong: '1/2',
  },

  // A random walk: a gambler between $0 and $20.
  'gambler-100': {
    number: 32,
    name: 'The hundred-flip gambler',
    scene: 'ladder',
    topic: 'Probability',
    start: 10,
    top: 20,
    lines: [
      HOOK,
      'A gambler starts with ten dollars.',
      'Fair coin, one dollar a flip, win or lose.',
      'He stops at twenty dollars, or at zero.',
      'On average, how many flips does the game last?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['ten', 'dollars'], ['fair', 'coin'], ['twenty', 'zero'], ['how', 'many', 'flips'], []],
    popLine: 1,
    simLine: 2,
    seedOk: (st) => {
      const avg = st.lens.reduce((a, b) => a + b, 0) / st.lens.length;
      return st.n >= 3 && st.n <= 5 && !st.lens.includes(100) && !st.lens.includes(20) && st.lens.some((x) => x < 40) && st.lens.some((x) => x > 150) && !(avg >= 90 && avg <= 110) && !(avg >= 15 && avg <= 25) && st.ends.includes(0) && st.ends.includes(20);
    },
    answer:
      '100 flips. Let E(k) be the average flips left with k dollars: E(0) = E(20) = 0 and E(k) = 1 + (E(k-1) + E(k+1))/2, which solves to E(k) = k(20 - k). So E(10) = 10 x 10 = 100. A random walk needs about distance squared steps, not distance. (20 is the tempting answer: he is ten dollars from either end. He wins exactly half the time.)',
    wrong: '20',
  },
  // Characters with stakes: three duellists, the weakest shoots first. A's first shot is never drawn (no giveaway).
  'three-way-duel': {
    number: 36,
    name: 'The weakest duellist',
    scene: 'duel',
    step: 0.3,
    topic: 'Probability',
    lines: [
      'Three duellists stand in a triangle, and only one walks away.',
      'Their hit chances are one third, two thirds, and always.',
      'The weakest shoots first, then it goes round.',
      'Everyone aims at the deadliest rival still standing.',
      'Where should the weakest one aim his first shot?',
      BYE,
    ],
    keys: [['three', 'duellists', 'one'], ['one', 'third', 'two', 'thirds', 'always'], ['weakest', 'first'], ['deadliest', 'rival'], ['where', 'aim'], []],
    popLine: 1,
    simLine: 2,
    seedOk: (st) => {
      const c = [0, 1, 2].map((i) => st.winners.filter((w) => w === i).length);
      return st.n >= 2 && st.n <= 8 && new Set(st.winners).size >= 2 && c[0] < Math.max(...c) && st.winners[0] !== 0;
    },
    answer:
      'At nobody: fire into the air, and he survives 25/63 (about 40%) of the time. If he shoots at C and hits, B shoots next and A gets one shot in three against a better shot. If he shoots B, C is left, and C never misses. If he misses on purpose, B has to shoot C, the most dangerous rival, and A gets the first shot against whoever is left. Exactly: 2/3 x 3/7 + 1/3 x 1/3 = 25/63 (shooting C first gives 59/189, about 31%). (Shooting the deadliest one is the tempting answer.)',
    wrong: 'shoot C',
  },
  'coin-hthth': {
    number: 33,
    name: 'Heads, tails, heads, tails, heads',
    scene: 'coins',
    pattern: 'HTHTH',
    lines: [
      HOOK,
      'You flip a fair coin, again and again.',
      'You stop at heads, tails, heads, tails, heads.',
      'On average, how many flips does that take?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['fair', 'coin'], ['heads', 'tails', 'heads', 'tails', 'heads'], ['on', 'average'], []],
    popLine: 1,
    simLine: 2,
    seedOk: (st) => st.lens.length >= 1 && st.maxLen <= 40 && !st.lens.includes(42) && !st.lens.includes(32),
    answer:
      '42. H T H T H overlaps itself at lengths 1, 3 and 5, so the average wait is 2^1 + 2^3 + 2^5 = 2 + 8 + 32 = 42 flips (checked with exact fractions). H H H H T has no overlap and would take only 32. (32 is the tempting answer: five flips match with chance 1 in 32.)',
    wrong: '32',
  },

  // A random walk between $0 and $20, starting at $5.
  'gambler-quarter': {
    number: 34,
    name: 'The five-dollar gambler',
    scene: 'ladder',
    topic: 'Probability',
    start: 5,
    top: 20,
    lines: [
      HOOK,
      'A gambler starts with five dollars.',
      'Fair coin, one dollar a flip, win or lose.',
      'He quits at twenty dollars, or when he is broke.',
      'What is the chance he reaches twenty?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['five', 'dollars'], ['fair', 'coin'], ['twenty', 'broke'], ['chance', 'twenty'], []],
    popLine: 1,
    simLine: 2,
    seedOk: (st) => {
      const up = st.ends.filter((e) => e === 20).length;
      return st.n >= 3 && st.n <= 5 && up >= 1 && up < st.n && up * 4 !== st.n && up * 2 !== st.n && st.lens.some((x) => x < 40) && st.lens.some((x) => x > 100);
    },
    answer:
      '1/4. In a fair game his average money never changes, so $5 = (chance of reaching $20) x $20, which gives 5/20 = 1/4. (1/2 is the tempting answer: heads and tails are equally likely, but he is four times closer to broke than to twenty.)',
    wrong: '1/2',
  },

  'penney-tht': {
    number: 35,
    name: 'The penguin bet, round four',
    scene: 'race',
    topic: 'Probability',
    patterns: ['THT', 'TTH'],
    lines: [
      HOOK,
      'Two penguins bet on one stream of fair coin flips.',
      'You pick tails, heads, tails. I pick tails, tails, heads.',
      'Whoever sees their pattern first wins the fish.',
      'What is the chance that I beat you?',
      BYE,
    ],
    keys: [HOOK_KEYS, ['two', 'penguins'], ['tails', 'heads'], ['first', 'wins'], ['i', 'beat', 'you'], []],
    popLine: 1,
    signLine: 2,
    simLine: 3,
    seedOk: (st) => {
      const me = st.wins.filter((w) => w === 1).length;
      const n = st.wins.length;
      return n >= 3 && me >= 1 && n - me >= 1 && me * 3 !== 2 * n && me * 2 !== n && st.lens[0] >= 4 && Math.max(...st.lens) <= 14;
    },
    answer:
      '2/3. Once the first tails shows up, a second tails makes my T T H a sure thing: tails just keeps going until a heads, and that heads completes my pattern before yours can appear. If instead the next flip is heads, you are at T H and win on a tails (half the time); on a heads we are back to the start. Solving it (checked with exact fractions): I win 2 times in 3. (1/2 is the tempting answer, since any three flips are equally likely to match either pattern.)',
    wrong: '1/2',
  },
  // Characters with a story: a kid fills a jar by copying balls (Polya urn). Never shows the count 50 as a label.
  'urn-fifty': {
    number: 37,
    name: 'The jar that copies itself',
    scene: 'urn',
    topic: 'Probability',
    total: 100,
    lines: [
      'A kid keeps copying balls into a jar, so how likely is an even split?',
      'A kid drops one red ball and one blue ball into a jar.',
      'Draw one at random, then put it back with a twin of its colour.',
      'Keep going until the jar holds a hundred balls.',
      'What is the chance that exactly fifty are red?',
      BYE,
    ],
    keys: [['even', 'split'], ['red', 'blue', 'jar'], ['twin', 'colour'], ['hundred', 'balls'], ['exactly', 'fifty', 'red'], []],
    popLine: 1,
    simLine: 2,
    seedOk: (st) =>
      st.n >= 1 && st.n <= 6 && st.reds.every((x) => Math.abs(x - 50) >= 8) && (st.n === 1 || Math.max(...st.reds) - Math.min(...st.reds) >= 30),
    answer:
      '1/99 (about 1%). Every red count from 1 to 99 is equally likely. Any one order of draws that ends with r reds and b blues has probability (r-1)! x (b-1)! / 99!, which depends only on the counts, and there are C(98, r-1) such orders, so each count gets exactly 1/99. Early draws lock in the share (a red start makes more reds), so the final split is spread out flat, not piled up near 50. (About 8% is the tempting answer: the bell curve of fair coin flips.)',
    wrong: 'about 8%',
  },
  'tuesday-boy': {
    number: 38,
    name: 'Born on a Tuesday',
    scene: 'family',
    topic: 'Probability',
    lines: [
      'Why would the weekday a boy was born change his sibling\'s odds?',
      'A mother has two children, and says one is a boy born on a Tuesday.',
      'Every family is equally likely, boy or girl, any weekday.',
      'Most people say one third, or one half.',
      'What is the chance that both children are boys?',
      BYE,
    ],
    keys: [['weekday', 'boy', 'born'], ['boy', 'born', 'Tuesday'], ['equally', 'likely'], ['one', 'third', 'one', 'half'], ['both', 'boys'], []],
    popLine: 1,
    simLine: 2,
    seedOk: (st) => st.k >= 8 && st.b !== Math.round((st.k * 13) / 27) && st.b !== Math.round(st.k / 3) && st.b !== Math.round(st.k / 2),
    answer:
      '13/27 (about 48%). Two children, each a boy or girl born on one of 7 weekdays, give 14 x 14 = 196 equally likely families. Families with at least one Tuesday boy: 14 + 14 - 1 = 27. Of those, both are boys in 7 + 7 - 1 = 13. So 13/27. Without the weekday the same count gives 1/3, and every extra detail pushes the answer toward 1/2. (1/3 and 1/2 are the tempting answers.)',
    wrong: '1/3 or 1/2',
  },
  'birthday-room': {
    number: 39,
    name: 'The birthday room',
    scene: 'birthday',
    topic: 'Probability',
    lines: [
      'How many strangers must walk into a room before two share a birthday?',
      'People walk in one at a time and call out their birthday.',
      'Ignore leap years, and every day is equally likely.',
      'Most people say about a hundred and eighty.',
      'What is the smallest crowd that makes a match more likely than not?',
      BYE,
    ],
    keys: [['strangers', 'share', 'birthday'], ['one', 'at', 'a', 'time'], ['equally', 'likely'], ['hundred', 'eighty'], ['smallest', 'crowd'], []],
    popLine: 1,
    simLine: 2,
    seedOk: (st) => st.n >= 2 && st.lens.every((l) => l < 21 || l > 25) && Math.min(...st.lens) < 20,
    answer:
      '23 people (the chance of a match is 50.7% with 23, and 47.6% with 22). Count the ways to avoid a match instead: the chance that n people all have different birthdays is 365/365 x 364/365 x ... x (365-n+1)/365. At n = 23 that falls to 49.3%. The reason is that 23 people form 253 pairs, and each pair is a chance for a match. (About 183, half of 365, is the tempting answer.)',
    wrong: 'about 183',
  },

  'revolver-spin': {
    number: 40,
    name: 'Spin it or pull it',
    scene: 'revolver',
    topic: 'Probability',
    lines: [
      'You just survived one click of a two-bullet revolver, so what now?',
      'It has six chambers, and the two bullets sit side by side.',
      'Do you spin the cylinder first, or just pull the trigger again?',
      'Most people say it makes no difference.',
      'Which choice gives you better odds of living?',
      BYE,
    ],
    keys: [['survived', 'revolver'], ['six', 'chambers', 'two', 'bullets'], ['spin', 'pull', 'again'], ['no', 'difference'], ['better', 'odds']  , []],
    popLine: 1,
    simLine: 2,
    seedOk: (st) => st.k >= 5 && st.dr >= 1 && st.dl !== st.dr && st.dl * 3 !== st.dr * 4,
    answer:
      'Just pull again: spinning is fatal 1/3 of the time, pulling again only 1/4. A spin lands on any of 6 chambers, 2 of them loaded: 1/3. But your first click showed that chamber was empty, so the loaded pair sits somewhere in the other 5 slots, side by side. That leaves 4 equally likely positions, and only one of them puts a bullet in the very next chamber: 1/4. (No difference, 1/3 each way, is the tempting answer.)',
    wrong: 'no difference',
  },
  'monty-hundred': {
    number: 41,
    name: 'A hundred doors',
    scene: 'doors',
    topic: 'Probability',
    lines: [
      'Would you swap doors after a host opens ninety-eight of them?',
      'A hundred doors hide one car, and you pick one door.',
      'The host knows where it is, and opens ninety-eight empty doors.',
      'Most people say it is fifty fifty now.',
      'What is the chance that switching wins the car?',
      BYE,
    ],
    keys: [['swap', 'doors', 'ninety-eight'], ['hundred', 'doors', 'car'], ['host', 'knows', 'empty'], ['fifty', 'fifty'], ['switching', 'wins']  , []],
    popLine: 1,
    simLine: 2,
    seedOk: (st) => st.k >= 2,
    answer:
      '99/100. Your first pick is right only 1 time in 100, and that never changes, because the host always leaves a car door closed unless you already hold it. So the other closed door holds the car in the other 99 cases out of 100. Switching wins 99% of the time. (Fifty fifty is the tempting answer.)',
    wrong: 'fifty fifty',
  },

};

// Refined repeats of the reels that got the most views: same puzzle and answer, a hook about the
// puzzle itself, and the other firm's logo. The new id gives the run and the music a new seed.
function repeat(id, hook, hookKeys, suffix = 'r2') {
  const p = PUZZLES[id];
  const jane = suffix === 'r2' || suffix === 'r4' ? p.number % 2 : !(p.number % 2);
  PUZZLES[`${id}-${suffix}`] = {
    ...p,
    firm: jane ? 'jane-street' : 'hrt',
    lines: [hook, ...p.lines.slice(1)],
    keys: [hookKeys, ...p.keys.slice(1)],
  };
}

repeat('plane-seats', 'Can one lost boarding pass ruin the whole flight?', ['lost', 'boarding', 'pass']);
repeat('broken-stick', 'Can you build a triangle from a stick snapped twice?', ['snapped', 'twice']);
repeat('coin-hhhh', 'How long until you flip four heads in a row?', ['how', 'long']);
repeat('nine-or-ten', 'Would you bet on nine or ten with three dice?', ['nine', 'or', 'ten']);
repeat('ants-square', 'Can four wandering ants avoid a crash?', ['four', 'wandering', 'ants']);
repeat('ants-triangle', 'Can three ants walk without bumping into each other?', ['three', 'ants']);
repeat('broken-stick', 'Snap a stick in two places and the pieces might form a triangle.', ['snap', 'stick', 'triangle'], 'r3');
repeat('coin-hhhh', 'Can you guess the wait for four heads in a row?', ['guess', 'wait'], 'r3');
repeat('coin-hth', 'Heads, tails, heads: how long is the wait?', ['heads', 'tails', 'heads']);
repeat('plane-seats', 'Would the last passenger on a full plane find their own seat?', ['last', 'passenger'], 'r3');
repeat('nine-or-ten', 'Three dice add up to nine or ten, but which is likelier?', ['nine', 'ten', 'likelier'], 'r3');
repeat('ants-square', 'Four ants on four corners: will any two of them meet?', ['four', 'ants', 'meet'], 'r3');
repeat('ants-triangle', 'Three ants on a triangle pick a direction at random, so what are the odds?', ['three', 'ants', 'odds'], 'r3');
repeat('broken-stick', 'Break a stick at two random spots and hope for a triangle.', ['break', 'stick', 'triangle'], 'r4');
repeat('coin-hth', 'Flip a coin until you see heads, tails, heads: how many flips will it take?', ['how', 'many', 'flips'], 'r3');
repeat('plane-seats', 'A full flight and one lost boarding pass: who ends up in the wrong seat?', ['full', 'flight', 'wrong', 'seat'], 'r4');
repeat('prisoners-boxes', 'Can a hundred prisoners all escape if they only get fifty boxes each?', ['hundred', 'prisoners', 'escape']);
