import express from 'express';
import cors from 'cors';
import { authRouter } from './routes/auth';
import { flightsRouter } from './routes/flights';
import { hotelsRouter } from './routes/hotels';

const app = express();

app.use(cors({ origin: ['http://localhost:5173', 'http://localhost:4173'] }));
app.use(express.json());

app.use('/api/auth', authRouter);
app.use('/api/flights', flightsRouter);
app.use('/api/hotels', hotelsRouter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use((_req, res) => {
  res.status(404).json({ error: 'Not Found' });
});

const PORT = parseInt(process.env.PORT || '3001', 10);
app.listen(PORT, () => {
  console.log(`Travel Booking API running on http://localhost:${PORT}`);
});

export { app };
