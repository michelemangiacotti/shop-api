---
paths:
  - 'src/api/**/*.ts'
  - 'src/schemas/**/*.ts'
  - 'src/app.ts'
---

# Regole per le rotte HTTP

- **Router sottili**: un handler valida l'input, chiama una funzione del dominio e restituisce il risultato. Niente logica di business nelle rotte: va in `src/core/` o `src/cart/`.
- **Validazione**: input del body e della query con uno schema Zod in `src/schemas/`, letto con `schema.parse(req.body)` o `schema.parse(req.query)` direttamente nell'handler. Per i numeri in query usare `z.coerce`. Un input non valido lancia `ZodError`, che diventa 400 `VALIDATION_ERROR`.
- **Autenticazione**: le rotte protette usano il middleware `requireAuth` (`src/api/auth.ts`), con `router.use(requireAuth)` se tutto il router è protetto. Negli handler l'utente si legge con `currentUserId(res)`, mai da `req.body`.
- **Errori**: niente `try/catch` e niente `res.status(4xx)` scritti a mano. Il dominio lancia `DomainError` e Express 5 inoltra da solo all'`errorHandler` anche le eccezioni async. Un nuovo codice d'errore va aggiunto sia a `DomainErrorCode` (`src/core/errors.ts`) sia a `STATUS_BY_CODE` (`src/api/errors.ts`).
- **Formato delle risposte d'errore**: `{ error: { code, message, details? } }`, con `message` in italiano.
- **Status di successo**: 201 per le creazioni (`POST /auth/login`, `POST /orders`), 204 senza corpo per `POST /auth/logout`, 200 altrimenti.
- **Nuova rotta**: montarla in `src/app.ts` prima di `unknownRoute` ed `errorHandler`, aggiungerla alla tabella degli endpoint del `README.md` e coprirla con un test in `test/`.
