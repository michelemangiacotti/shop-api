---
name: review-pr
description: Revisione delle modifiche di un branch o di una PR di shop-api rispetto a main, secondo le convenzioni del progetto. Usala quando l'utente chiede di rivedere una PR, un branch o le modifiche in corso.
---

# Revisione di una PR di shop-api

## 1. Raccogli le modifiche

- Branch locale: `git diff main...HEAD` e `git log main..HEAD --oneline`.
- Modifiche non ancora committate: `git diff` e `git diff --staged`.
- PR su GitHub (se `gh` è disponibile): `gh pr diff <numero>`.

Leggi per intero i file toccati, non solo le righe del diff: molti errori stanno in quello che il diff non mostra.

## 2. Esegui i controlli

```bash
npm test
npm run lint
npm run typecheck
npm run format:check
```

Riporta l'esito reale di ciascuno, con l'output degli errori.

## 3. Verifica le convenzioni del progetto

- **Importi**: sempre centesimi interi. Nessun decimale, nessun calcolo in euro; `formatEuro` solo per i testi.
- **Errori**: il dominio lancia solo `DomainError` con le factory di `src/core/errors.ts`; nessun riferimento a HTTP fuori da `src/api/`.
- **Rotte**: input validato con Zod, utente letto con `currentUserId(res)`, nessun `try/catch` o status d'errore scritto a mano (vedi `.claude/rules/api.md`).
- **Sicurezza**: un utente non deve vedere né modificare dati di un altro (ordini, carrello); le rotte nuove che toccano dati personali usano `requireAuth`.
- **Magazzino e ordini**: si controlla la disponibilità di tutte le righe prima di scalare lo stock.
- **Test**: ogni comportamento nuovo o bug corretto ha un test in `test/`, scritto con supertest e gli helper di `test/helpers.ts`, con nome in italiano.
- **Documentazione**: una rotta nuova o cambiata compare nella tabella degli endpoint del `README.md`.
- **Lingua**: messaggi d'errore, commenti e nomi dei test in italiano.

## 4. Scrivi la revisione

In italiano, ordinata per gravità:

1. **Da correggere**: bug, regressioni, problemi di sicurezza. Per ognuno: file e riga, cosa succede e con quale input.
2. **Da migliorare**: convenzioni non rispettate, test mancanti.
3. **Note minori**: facoltative.

Chiudi con l'esito dei controlli del punto 2. Non fare commit, push né commenti sulla PR senza il consenso esplicito dell'utente.
