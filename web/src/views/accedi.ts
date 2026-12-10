import { login } from '../api';
import type { ViewContext } from '../context';
import { parseRoute } from '../router';
import { getSession, saveSession } from '../session';
import { busy, fragment, h, notify, pageTitle } from '../ui';

export function loginView(ctx: ViewContext, returnTo?: string): Node {
  const session = getSession();
  if (session) {
    return fragment(
      h('header', { class: 'intestazione-pagina' }, pageTitle('Accedi')),
      h(
        'p',
        {},
        `Sei già dentro come ${session.email}. `,
        h('a', { href: '#/' }, 'Vai al catalogo'),
      ),
    );
  }

  const email = h('input', {
    id: 'email',
    type: 'email',
    autocomplete: 'username',
    required: true,
  });
  const password = h('input', {
    id: 'password',
    type: 'password',
    autocomplete: 'current-password',
    required: true,
  });
  const button = h('button', { type: 'submit', class: 'bottone' }, 'Accedi');

  const form = h(
    'form',
    {
      class: 'modulo',
      onsubmit: (event: Event) => {
        event.preventDefault();
        void busy(button, async () => {
          try {
            const { token } = await login(email.value.trim(), password.value);
            saveSession({ token, email: email.value.trim() });
            notify(`Sei dentro come ${email.value.trim()}.`);
            ctx.go(parseRoute(returnTo ?? '#/'));
          } catch (error) {
            ctx.fail(error);
          }
        });
      },
    },
    h('div', { class: 'campo' }, h('label', { for: 'email' }, 'Email'), email),
    h('div', { class: 'campo' }, h('label', { for: 'password' }, 'Password'), password),
    button,
  );

  const demo = h(
    'aside',
    { class: 'nota' },
    h('h2', {}, 'Account di prova'),
    h('p', {}, 'anna@example.com oppure marco@example.com, password password123.'),
    h(
      'button',
      {
        type: 'button',
        class: 'bottone bottone--secondario',
        onclick: () => {
          email.value = 'anna@example.com';
          password.value = 'password123';
          button.focus();
        },
      },
      'Compila con l’account di Anna',
    ),
  );

  return fragment(
    h(
      'header',
      { class: 'intestazione-pagina' },
      pageTitle('Accedi'),
      h(
        'p',
        { class: 'sottotitolo' },
        'Serve un account per usare il carrello e vedere i tuoi ordini.',
      ),
    ),
    h('div', { class: 'accesso' }, form, demo),
  );
}
