// Topic classifier rules (tools/import/src/topics-classify.ts). All statements here are SYNTHETIC
// (made up for the test), never real contest text.

import { describe, expect, it } from 'vitest';
import { classify, fallbackTopics, normalise, subjectOfTopic } from '../src/topics-classify';

const subj = (statement: string, diagrams = 0) => classify({ statement, diagrams }).subject;

describe('classify: primary subject', () => {
  it('reads triangles, circles and solids as geometry', () => {
    expect(
      subj(
        String.raw`In \(\triangle PQR\), \(PQ = 7\) and the altitude from \(R\) has length \(4\). What is the area of the triangle?`,
      ),
    ).toBe('geometry');
    expect(
      subj(
        'A circle of radius 3 is inscribed in a square. What is the area of the region inside the square but outside the circle?',
      ),
    ).toBe('geometry');
    expect(subj('A cylinder has volume 50 and height 2. What is its radius?')).toBe('geometry');
  });

  it('reads probability and arrangements as combinatorics', () => {
    const c = classify({
      statement: 'Two fair dice are rolled. What is the probability that the sum is a multiple of 5?',
    });
    expect(c.subject).toBe('combinatorics');
    expect(c.topics).toContain('comb.probability');
    expect(
      subj('In how many ways can seven people be seated in a row if two of them refuse to sit together?'),
    ).toBe('combinatorics');
  });

  it('reads divisors, remainders and digits as number theory', () => {
    expect(subj('How many positive divisors does 3600 have?')).toBe('number_theory');
    expect(subj(String.raw`What is the remainder when \(4^{77}\) is divided by \(9\)?`)).toBe(
      'number_theory',
    );
    expect(classify({ statement: 'What is the units digit of 13 to the 41st power?' }).topics).toContain(
      'nt.modular',
    );
  });

  it('reads equations, rates and logarithms as algebra', () => {
    expect(
      subj(
        'A cyclist rides at 12 miles per hour for 2 hours and then walks 3 miles. How many hours did the whole trip take if she walks at 4 mph?',
      ),
    ).toBe('algebra');
    const c = classify({ statement: String.raw`If \(\log_2 x + \log_2 (x+2) = 3\), what is \(x\)?` });
    expect(c.subject).toBe('algebra');
    expect(c.topics).toContain('alg.logs');
    expect(
      subj(
        String.raw`The polynomial \(x^3 - 6x^2 + 11x - 6\) has three roots. What is the sum of their squares?`,
      ),
    ).toBe('algebra');
  });

  it('falls back to algebra for arithmetic with no strong cue', () => {
    const c = classify({ statement: String.raw`What is \(\frac{3}{4} + \frac{5}{6}\)?` });
    expect(c.subject).toBe('algebra');
    expect(c.confidence).toBeLessThan(0.5);
  });
});

describe('classify: rules that guard against surface words', () => {
  it('ignores answer-format boilerplate', () => {
    // "relatively prime" and "remainder ... 1000" are answer formats, not number theory.
    const c = classify({
      statement: String.raw`A spinner lands on red with probability \(\tfrac{m}{n}\), where \(m\) and \(n\) are relatively prime positive integers. Find \(m+n\).`,
    });
    expect(c.subject).toBe('combinatorics');
    const [lower] = normalise('The answer is 12. Find the remainder when N is divided by 1000.');
    expect(lower).toContain('remthousand');
    expect(lower).not.toContain('remainder');
  });

  it('files division by a binomial under polynomials', () => {
    const c = classify({
      statement: String.raw`What is the remainder when \(x^{9} + 2\) is divided by \(x - 1\)?`,
    });
    expect(c.subject).toBe('algebra');
    expect(c.topics).toContain('alg.polynomials');
  });

  it('files clock-hand problems under algebra and formal logic under combinatorics', () => {
    expect(
      subj('At 4:20, what is the angle between the hour hand and the minute hand of a clock, in degrees?'),
    ).toBe('algebra');
    expect(subj('Which of the following is the negation of the statement "every red box is heavy"?')).toBe(
      'combinatorics',
    );
  });

  it('treats integer equations as number theory and digit counts as counting', () => {
    expect(
      subj(String.raw`How many ordered pairs \((a,b)\) of positive integers satisfy \(ab - a - b = 9\)?`),
    ).toBe('number_theory');
    expect(subj('How many three-digit positive integers have digits that sum to 5?')).toBe('combinatorics');
  });

  it('does not read "perfect square" or "square root" as a shape', () => {
    expect(subj('For how many integers n between 1 and 50 is 2n+1 a perfect square?')).toBe('number_theory');
  });
});

describe('classify: topics and confidence', () => {
  it('only returns topics of the chosen subject', () => {
    const c = classify({
      statement: 'A triangle has sides 5, 12 and 13. What is the radius of its inscribed circle?',
    });
    expect(c.subject).toBe('geometry');
    expect(c.topics.length).toBeGreaterThan(0);
    expect(c.topics.length).toBeLessThanOrEqual(2);
    for (const t of c.topics) expect(subjectOfTopic(t)).toBe('geometry');
  });

  it('gives combinatorics an umbrella topic and nothing else a guess', () => {
    expect(fallbackTopics('combinatorics')).toEqual(['comb.counting']);
    expect(fallbackTopics('algebra')).toEqual([]);
    expect(
      classify({
        statement: 'Five players take turns; the first player to win two games wins the match. Who wins?',
      }).topics,
    ).toEqual(['comb.counting']);
  });

  it('is more confident with more evidence', () => {
    const strong = classify({
      statement:
        'A circle is tangent to two sides of a right triangle and its center lies on the hypotenuse. Find the radius.',
    });
    const weak = classify({ statement: 'What is 7 times 8 minus 6?' });
    expect(strong.confidence).toBeGreaterThan(weak.confidence);
    expect(strong.confidence).toBeLessThanOrEqual(1);
  });
});
