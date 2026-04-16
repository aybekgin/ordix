import { JWTPayload } from '../utils/jwtUtils';

declare global {
  namespace Express {
    interface Request {
      user?: JWTPayload;
      userId?: string;
    }
  }
}
