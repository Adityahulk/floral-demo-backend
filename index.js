import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.routes.js';
import productRoutes from './routes/product.routes.js';
import categoryRoutes from './routes/catrgory.routes.js';
import uploadRoutes from './routes/upload.routes.js';
import orderRoutes from './routes/order.routes.js';
import analyticsRoutes from './routes/analytics.routes.js';
import reviewRoutes from './routes/review.routes.js';
import bannerRoutes from './routes/banner.routes.js';
import pickRoutes from './routes/pick.routes.js';
import recommendationsRoutes from './routes/recommendations.routes.js';
import contactRoutes from './routes/contact.routes.js';
import announcementRoutes from './routes/announcement.routes.js';
import searchRoutes from './routes/search.routes.js';
import newsletterRoutes from './routes/newsletter.routes.js';
import connectDB from './config/db.js';
import { errorHandler } from './middlewares/error.middleware.js';
connectDB();
const PORT = process.env.PORT;
const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use("/api", productRoutes);
app.use("/api", categoryRoutes);
app.use("/api", uploadRoutes);
app.use("/api", orderRoutes);
app.use("/api", analyticsRoutes);
app.use("/api", reviewRoutes);
app.use("/api", bannerRoutes);
app.use("/api", pickRoutes);
app.use("/api", recommendationsRoutes);
app.use("/api", contactRoutes);
app.use("/api", announcementRoutes);
app.use("/api", searchRoutes);
app.use("/api", newsletterRoutes);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

