// Any other /api/* path: a JSON 404 with the API headers (GRD-B-13), instead of the static HTML 404
// page with public cache headers. /api/grade and /api/solution are more specific and win.
import type { APIRoute } from 'astro';
import { json } from '../../lib/grade';

export const prerender = false;

export const ALL: APIRoute = () => json(404, { error: 'not found' });
