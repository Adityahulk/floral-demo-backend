import express from 'express';
import { upload } from '../middlewares/upload.middleware.js';
import { uploadImage } from '../controllers/upload.controllers.js';

const router = express.Router();

router.post('/upload', upload.single('image'), uploadImage);

export default router;
