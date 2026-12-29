// RK-68: Vercel's server function for GET /api/live (see scripts/lib/liveFeed.ts). The public site's answer is 404.

import { liveResponse } from '../scripts/lib/liveFeed.ts';

export const GET = (request: Request): Promise<Response> => liveResponse(request, process.env.VITE_SITE);
