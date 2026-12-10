# Shop API

API REST di un piccolo negozio online di articoli per l'outdoor: catalogo, carrello con coupon, ordini e pagamento. È il progetto d'esempio del workshop «Claude Code nello sviluppo quotidiano».

## Prima del workshop

1. Installa Node.js 20 o successivo e Git.
2. Clona il repository ed entra nella cartella.
3. Esegui `npm install` e poi `npm test`: tutti i test devono passare.
4. Installa o aggiorna l'estensione Claude Code nel tuo editor (VS Code o un editor derivato), apri la cartella e apri il pannello di Claude Code con Alt+Y (Cmd+Esc su Mac, Ctrl+Esc su Linux). Scrivi `/status` nel pannello e controlla di essere autenticato.

## Avvio

```bash
npm install
npm run dev
```

L'API risponde su http://localhost:3000. Per una prova veloce apri http://localhost:3000/products nel browser. I dati stanno in memoria: a ogni riavvio tornano allo stato iniziale.

## Front-end

Il negozio ha un front-end in `web/` (Vite + TypeScript, senza framework): catalogo con filtro per categoria, scheda prodotto, accesso, carrello con codici sconto, conferma e pagamento degli ordini, storico ordini.

```bash
npm run dev        # in un terminale: l'API su :3000
npm run dev:web    # in un altro: il front-end su http://localhost:5173
```

In sviluppo Vite inoltra all'API le rotte `/auth`, `/products`, `/cart`, `/orders` e `/health`; se l'API gira su un'altra porta, indicala con `API_PORT`. `npm run build:web` produce la versione statica in `web/dist/`, che `npm run preview:web` serve con lo stesso inoltro. Il front-end riusa dal back-end `formatEuro`, `CATEGORIES` e i tipi delle risposte, così importi e categorie restano allineati.

## Utenti di prova

| Email             | Password    |
| ----------------- | ----------- |
| anna@example.com  | password123 |
| marco@example.com | password123 |

`POST /auth/login` restituisce un token. Le rotte protette lo vogliono nell'header `Authorization: Bearer <token>`.

## Endpoint

| Metodo | Percorso                 | Protetta |
| ------ | ------------------------ | -------- |
| GET    | `/health`                | no       |
| GET    | `/products`              | no       |
| GET    | `/products/:id`          | no       |
| POST   | `/auth/login`            | no       |
| POST   | `/auth/logout`           | sì       |
| GET    | `/cart`                  | sì       |
| POST   | `/cart/items`            | sì       |
| DELETE | `/cart/items/:productId` | sì       |
| POST   | `/cart/coupon`           | sì       |
| GET    | `/orders`                | sì       |
| POST   | `/orders`                | sì       |
| GET    | `/orders/:id`            | sì       |
| POST   | `/orders/:id/pay`        | sì       |

`GET /products` accetta `page`, `limit` (massimo 50) e `category` (`outdoor`, `cucina`, `abbigliamento`).
