import express from 'express';
import cors from 'cors';
import { getFromStore, saveToStore, db } from './db.js';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));

app.get('/api/store/:key', (req, res) => {
  const { key } = req.params;
  const data = getFromStore(key, null);
  res.json({ success: true, key, data });
});

app.post('/api/store/:key', (req, res) => {
  const { key } = req.params;
  const { data } = req.body;
  
  if (data === undefined) {
    return res.status(400).json({ success: false, message: 'Falta o campo "data" no body.' });
  }

  saveToStore(key, data);
  res.json({ success: true, key });
});

app.delete('/api/store/:key', (req, res) => {
  const { key } = req.params;
  db.prepare('DELETE FROM store WHERE key = ?').run(key);
  res.json({ success: true, key });
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor Backend SQlite rodando em http://localhost:${PORT}`);
});
