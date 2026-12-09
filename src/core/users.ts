import { randomBytes } from 'node:crypto';
import { store } from '../data/store';
import { notFound, unauthorized } from './errors';
import { verifyPassword } from './password';
import type { Session, User } from './types';

export function login(email: string, password: string): Session {
  const user = store.users.find((candidate) => candidate.email === email.toLowerCase());
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw unauthorized('Email o password non corretti');
  }
  const session: Session = {
    token: randomBytes(24).toString('hex'),
    userId: user.id,
    createdAt: new Date().toISOString(),
  };
  store.sessions.set(session.token, session);
  return session;
}

export function logout(token: string): void {
  store.sessions.delete(token);
}

export function userIdForToken(token: string): string | undefined {
  return store.sessions.get(token)?.userId;
}

export function getUser(id: string): User {
  const user = store.users.find((candidate) => candidate.id === id);
  if (!user) throw notFound(`Utente ${id} non trovato`);
  return user;
}
