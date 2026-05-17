// SPDX-License-Identifier: AGPL-3.0-only

import rateLimit from 'express-rate-limit';

const windowMs = Number(process.env.AUTH_RATE_LIMIT_WINDOW_MS ?? 15 * 60 * 1000);
const max = Number(process.env.AUTH_RATE_LIMIT_MAX ?? 20);

export const authRateLimiter = rateLimit({
  windowMs,
  max,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});
