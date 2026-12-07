import { assertProductionConfig } from './config';
import { app } from './app';

try {
  assertProductionConfig(process.env);
} catch (err) {
  console.error((err as Error).message);
  process.exit(1);
}

const PORT = parseInt(process.env.PORT || '3001', 10);

app.listen(PORT, () => {
  console.log(`Travel Booking API running on http://localhost:${PORT}`);
});
