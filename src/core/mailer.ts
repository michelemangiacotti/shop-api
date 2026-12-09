import { store } from '../data/store';

export interface Mail {
  to: string;
  subject: string;
  text: string;
}

/** Invio simulato: in sviluppo stampa in console, nei test si controlla store.outbox. */
export function sendMail(mail: Mail): void {
  store.outbox.push({ ...mail, sentAt: new Date().toISOString() });
  if (process.env.NODE_ENV !== 'test') {
    console.info(`[mailer] a ${mail.to}: ${mail.subject}`);
  }
}
