import type { MiddlewareHandler } from 'hono';

/** Lets the relay's own pages show a file, while nothing inside the file can run or load. */
export const previewHeaders: MiddlewareHandler = async (c, next) => {
  await next();
  c.res.headers.set(
    'Content-Security-Policy',
    "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'self'",
  );
  c.res.headers.set('X-Frame-Options', 'SAMEORIGIN');
};
