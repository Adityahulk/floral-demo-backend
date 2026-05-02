# Image Upload via Cloudinary — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a public `POST /api/upload` endpoint that accepts a single image file, uploads it to Cloudinary via memory stream, and returns the hosted URL.

**Architecture:** Multer (memory storage) parses the multipart request and holds the file as a buffer in RAM. The buffer is then streamed directly to Cloudinary using `upload_stream`. The returned `secure_url` is sent back to the client for use in product creation.

**Tech Stack:** Express.js (ES modules), Multer, Cloudinary Node SDK, existing asyncHandler middleware.

---

### Task 1: Install packages

**Files:**
- Modify: `package.json` (auto-updated by npm)

- [ ] **Step 1: Install multer and cloudinary**

```bash
npm install multer cloudinary
```

Expected output: both packages appear in `node_modules` and `package.json` dependencies.

- [ ] **Step 2: Verify install**

```bash
node -e "import('multer').then(() => console.log('multer ok')); import('cloudinary').then(() => console.log('cloudinary ok'))"
```

Expected: `multer ok` and `cloudinary ok` printed (order may vary).

- [ ] **Step 3: Commit**

```bash
git add package.json package-lock.json
git commit -m "chore: install multer and cloudinary"
```

---

### Task 2: Add Cloudinary credentials to .env

**Files:**
- Modify: `.env`

- [ ] **Step 1: Open Cloudinary dashboard**

Go to [https://cloudinary.com](https://cloudinary.com) → Login → Dashboard. You will see **Cloud Name**, **API Key**, **API Secret**.

- [ ] **Step 2: Add variables to .env**

Open `.env` and add these three lines at the bottom:

```
CLOUDINARY_CLOUD_NAME=your_actual_cloud_name
CLOUDINARY_API_KEY=your_actual_api_key
CLOUDINARY_API_SECRET=your_actual_api_secret
```

Replace the values with real credentials from Cloudinary dashboard.

- [ ] **Step 3: Verify .env is in .gitignore**

```bash
cat .gitignore
```

If `.env` is not listed, add it:

```bash
echo ".env" >> .gitignore
```

---

### Task 3: Create Cloudinary config

**Files:**
- Create: `config/cloudinary.js`

- [ ] **Step 1: Create the file**

```js
import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export default cloudinary;
```

- [ ] **Step 2: Commit**

```bash
git add config/cloudinary.js
git commit -m "feat: add cloudinary config"
```

---

### Task 4: Create Multer upload middleware

**Files:**
- Create: `middlewares/upload.middleware.js`

- [ ] **Step 1: Create the file**

```js
import multer from 'multer';

const fileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only jpg, png, webp images are allowed'), false);
  }
};

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter,
});
```

- [ ] **Step 2: Commit**

```bash
git add middlewares/upload.middleware.js
git commit -m "feat: add multer memory storage middleware"
```

---

### Task 5: Create upload controller

**Files:**
- Create: `controllers/upload.controllers.js`

- [ ] **Step 1: Create the file**

```js
import cloudinary from '../config/cloudinary.js';
import { asyncHandler } from '../middlewares/asyncHandler.js';

export const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No image file provided' });
  }

  const result = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'floral-studio' },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      }
    );
    stream.end(req.file.buffer);
  });

  res.status(200).json({ success: true, url: result.secure_url });
});
```

- [ ] **Step 2: Commit**

```bash
git add controllers/upload.controllers.js
git commit -m "feat: add upload controller with cloudinary stream"
```

---

### Task 6: Create upload route

**Files:**
- Create: `routes/upload.routes.js`

- [ ] **Step 1: Create the file**

```js
import express from 'express';
import { upload } from '../middlewares/upload.middleware.js';
import { uploadImage } from '../controllers/upload.controllers.js';

const router = express.Router();

router.post('/upload', upload.single('image'), uploadImage);

export default router;
```

- [ ] **Step 2: Commit**

```bash
git add routes/upload.routes.js
git commit -m "feat: add upload route POST /api/upload"
```

---

### Task 7: Register upload route in index.js

**Files:**
- Modify: `index.js`

- [ ] **Step 1: Add import at top of index.js (after existing imports)**

Find this block in `index.js`:

```js
import authRoutes from './routes/auth.routes.js';
import productRoutes from './routes/product.routes.js';
import categoryRoutes from './routes/catrgory.routes.js';
```

Change it to:

```js
import authRoutes from './routes/auth.routes.js';
import productRoutes from './routes/product.routes.js';
import categoryRoutes from './routes/catrgory.routes.js';
import uploadRoutes from './routes/upload.routes.js';
```

- [ ] **Step 2: Register the route (after existing app.use lines)**

Find:

```js
app.use('/api', authRoutes);
app.use("/api",productRoutes);
app.use("/api",categoryRoutes);
```

Change to:

```js
app.use('/api', authRoutes);
app.use("/api", productRoutes);
app.use("/api", categoryRoutes);
app.use("/api", uploadRoutes);
```

- [ ] **Step 3: Commit**

```bash
git add index.js
git commit -m "feat: register upload route in app"
```

---

### Task 8: Test the endpoint manually

- [ ] **Step 1: Start the server**

```bash
npm run dev
```

Expected: `Server is running on port <PORT>`

- [ ] **Step 2: Test with no file (should fail)**

```bash
curl -X POST http://localhost:<PORT>/api/upload
```

Expected response:
```json
{ "success": false, "message": "No image file provided" }
```

- [ ] **Step 3: Test with a real image**

```bash
curl -X POST http://localhost:<PORT>/api/upload \
  -F "image=@/path/to/any-image.jpg"
```

Expected response:
```json
{
  "success": true,
  "url": "https://res.cloudinary.com/your-cloud/image/upload/v.../floral-studio/abc123.jpg"
}
```

- [ ] **Step 4: Test with wrong file type (should fail)**

```bash
curl -X POST http://localhost:<PORT>/api/upload \
  -F "image=@/path/to/file.pdf"
```

Expected response:
```json
{ "success": false, "message": "Only jpg, png, webp images are allowed" }
```

- [ ] **Step 5: Use returned URL in product creation**

Copy the `url` from Step 3 and use it in the `images` array when calling `POST /api/product`:

```bash
curl -X POST http://localhost:<PORT>/api/product \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Rose Bouquet",
    "price": 1299,
    "description": "Beautiful roses",
    "images": ["https://res.cloudinary.com/...returned-url..."],
    "category": "<valid-category-id>"
  }'
```

Expected: product created with the Cloudinary image URL saved in MongoDB.
