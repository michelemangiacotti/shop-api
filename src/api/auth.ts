import { Router, type NextFunction, type Request, type Response } from 'express';
import { unauthorized } from '../core/errors';
import { login, logout, userIdForToken } from '../core/users';
import { loginSchema } from '../schemas/auth';

export const authRouter = Router();

authRouter.post('/login', (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const session = login(email, password);
  res.status(201).json({ token: session.token });
});

authRouter.post('/logout', requireAuth, (req, res) => {
  const token = bearerToken(req);
  if (token) logout(token);
  res.status(204).end();
});

/** Middleware delle rotte protette: vuole l'header Authorization: Bearer <token>. */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = bearerToken(req);
  const userId = token ? userIdForToken(token) : undefined;
  if (!userId) throw unauthorized();
  res.locals.userId = userId;
  next();
}

/** Utente autenticato della richiesta: da usare negli handler dopo requireAuth. */
export function currentUserId(res: Response): string {
  const userId: unknown = res.locals.userId;
  if (typeof userId !== 'string') throw unauthorized();
  return userId;
}

function bearerToken(req: Request): string | undefined {
  return req.header('authorization')?.match(/^Bearer (\S+)$/)?.[1];
}
