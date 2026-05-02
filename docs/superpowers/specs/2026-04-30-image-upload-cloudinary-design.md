# Image Upload via Cloudinary — Design Spec
Date: 2026-04-30

## Overview
A public REST API endpoint that accepts a single image file, uploads it to Cloudinary via stream (no disk I/O), and returns the hosted URL. The URL is then used by the frontend when creating/updating a product.

## Architecture

- **Multer** (memory storage) handles `multipart/form-data` — file lives in RAM as a buffer, never written to disk.
- **Cloudinary SDK** streams the buffer directly to Cloudinary.
- The returned Cloudinary URL is sent back to the client, which includes it in the `images` array when calling `POST /api/product`.

## New Files

| File | Purpose |
|------|---------|
| `config/cloudinary.js` | Initialize Cloudinary SDK with env credentials |
| `middlewares/upload.middleware.js` | Multer instance with memory storage, 5MB limit, image-only filter |
| `controllers/upload.controllers.js` | Stream buffer to Cloudinary, return URL |
| `routes/upload.routes.js` | Register `POST /api/upload` |

## API Contract

**Endpoint:** `POST /api/upload`  
**Auth:** None (public)  
**Content-Type:** `multipart/form-data`  
**Field name:** `image`

**Success (200):**
```json
{ "success": true, "url": "https://res.cloudinary.com/..." }
```

**Errors:**
- `400` — no file provided
- `400` — invalid file type (non-image)
- `500` — Cloudinary upload failed

## Environment Variables (.env)
```
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

## Packages
- `multer` — multipart/form-data parsing
- `cloudinary` — official Cloudinary Node.js SDK

## Constraints
- Max file size: 5MB
- Allowed types: jpg, jpeg, png, webp
- Single file per request
