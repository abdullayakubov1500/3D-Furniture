import express from 'express';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const dir = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(dir, 'public')));

app.get('/api/catalog', async (req, res) => {
  try {
    const text = await readFile(path.join(dir, 'catalog.json'), 'utf8');
    res.json(JSON.parse(text));
  } catch (err) {
    console.error('catalog.json:', err.message);
    res.status(500).json({ error: 'catalog unavailable' });
  }
});

// На Vercel приложение запускает сама платформа, локально — слушаем порт
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Планировщик: http://localhost:${PORT}`);
  });
}

export default app;
