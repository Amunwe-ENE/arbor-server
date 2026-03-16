import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class FakeAuthMiddleware implements NestMiddleware {
  use(req: Request, _res: Response, next: NextFunction) {
    // Simulate an authenticated user from a header
    const userId = req.headers['x-user-id'] as string || 'alice';
    const userType = req.headers['x-user-type'] as string || 'customer';
    (req as any).user = { id: userId, type: userType };
    next();
  }
}
