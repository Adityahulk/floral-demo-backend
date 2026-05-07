import express from "express";
import {
  getNewsletterConfig,
  updateNewsletterConfig,
  subscribe,
  getSubscribers,
  deleteSubscriber,
} from "../controllers/newsletter.controllers.js";
import { protect, isAdmin } from "../middlewares/authHandler.js";

const router = express.Router();

router.get("/newsletter",                                 getNewsletterConfig);
router.put("/newsletter",            protect, isAdmin,    updateNewsletterConfig);
router.post("/newsletter/subscribe",                      subscribe);
router.get("/newsletter/subscribers", protect, isAdmin,   getSubscribers);
router.delete("/newsletter/subscribers/:id", protect, isAdmin, deleteSubscriber);

export default router;
