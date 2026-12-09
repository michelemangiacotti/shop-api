import { createApp } from './app';

const port = Number(process.env.PORT ?? 3000);

createApp().listen(port, () => {
  console.info(`Shop API in ascolto su http://localhost:${port}`);
});
