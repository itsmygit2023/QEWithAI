import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { readTrustProxy } from './config';
import { authRouter } from './routes/auth';
import { flightsRouter } from './routes/flights';
import { hotelsRouter } from './routes/hotels';
import { errorHandler } from './middleware/errorHandler';

export const app = express();

app.set('trust proxy', readTrustProxy(process.env));
app.use(helmet());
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

app.use(errorHandler);
