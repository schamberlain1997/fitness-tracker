import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth';
import exerciseRoutes from './routes/exercises';
import workoutRoutes from './routes/workouts';

dotenv.config();

const app = express();

const allowedOrigins = (origin: string | undefined) => {
  if (!origin) return true;
  if (origin === 'http://localhost:5173') return true;
  if (origin.endsWith('.vercel.app')) return true;
  if (origin === process.env.CLIENT_URL) return true;
  return false;
};


app.use(cors({
  origin: (origin, callback) => {
    if (allowedOrigins(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
}));

app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api', exerciseRoutes);
app.use('/api', workoutRoutes);

app.listen(3001, () => console.log('Server running on port 3001'));