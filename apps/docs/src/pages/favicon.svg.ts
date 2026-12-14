// Serves the header logo as the favicon, so the site's icon lives in one file.
import type { APIRoute } from 'astro';

import logo from '../assets/logo.svg?raw';

export const GET: APIRoute = () =>
  new Response(logo, { headers: { 'Content-Type': 'image/svg+xml' } });
