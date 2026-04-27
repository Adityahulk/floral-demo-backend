import express from 'express';
import cors from 'cors';
import todoRoutes from './routes/todo.routes.js';
import authRoutes from './routes/auth.routes.js';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import { errorHandler } from './middlewares/error.middleware.js';

dotenv.config(); 
connectDB();
const PORT = process.env.PORT;
const app = express();

app.use(cors());
app.use(express.json());

app.use('/api', todoRoutes);
app.use('/api', authRoutes);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});