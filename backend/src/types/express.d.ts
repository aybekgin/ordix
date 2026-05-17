// SPDX-License-Identifier: AGPL-3.0-only

import { JWTPayload } from '../utils/jwtUtils';

declare global {
  namespace Express {
    interface Request {
      user?: JWTPayload;
      userId?: string;
    }
  }
}
