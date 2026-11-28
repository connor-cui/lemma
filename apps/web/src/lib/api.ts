// Client calls to the same-origin Worker (§10.5). connect-src 'self' means nothing else is reachable.

export interface GradeItem {
  problem_id: string;
  response: string | null;
}

export interface GradeResult {
  problem_id: string;
  correct: boolean | null;
  answer?: string;
}

export interface GradeReply {
  results: GradeResult[];
  score?: number;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function post<T>(path: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      credentials: 'same-origin',
      cache: 'no-store',
    });
  } catch {
    throw new ApiError('Couldn’t reach the grader. Check your connection and try again.', 0);
  }
  if (!res.ok) throw new ApiError(errorText(res.status), res.status);
  try {
    return (await res.json()) as T;
  } catch {
    throw new ApiError(errorText(500), 500);
  }
}

/** Plain words for a failed request (UI-A-12); never a bare status code. */
export function errorText(status: number): string {
  if (status === 0) return 'Couldn’t reach the grader. Check your connection and try again.';
  if (status === 429) return 'Too many tries in a short time. Wait a minute, then try again.';
  if (status >= 500) return 'Grading isn’t working right now. Try again in a minute.';
  return 'The grader couldn’t read this request. Reload the page and try again.';
}

/** One batched call grades a whole sheet (§10.5); `reveal:false` omits answers. */
export function grade(items: GradeItem[], opts: { reveal: boolean; examId?: string }): Promise<GradeReply> {
  const body: Record<string, unknown> = { reveal: opts.reveal, items };
  if (opts.examId) body.exam_id = opts.examId;
  return post<GradeReply>('/api/grade', body);
}

export interface SolutionReply {
  problem_id: string;
  level: number;
  html: string;
  levels?: number;
  /** A contest solution from D1: the html still holds TeX source (render with lib/solution-render). */
  tex?: boolean;
  /** Who to credit ("the AoPS Wiki", "HMMT"): shown as "Solution from …". */
  source?: string;
  heading?: string | null;
  /** Where to read more solutions. */
  more_url?: string | null;
}

/** Tier O hint (level 1, 2) or written solution (level 0); a contest problem's solution (level 0). */
export function solution(problemId: string, level: number): Promise<SolutionReply> {
  return post<SolutionReply>('/api/solution', { problem_id: problemId, level });
}
