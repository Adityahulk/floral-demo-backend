import express from "express";
import { getAnnouncement, updateAnnouncement } from "../controllers/announcement.controllers.js";
import { protect, isAdmin } from "../middlewares/authHandler.js";

const router = express.Router();

router.get("/announcement",              getAnnouncement);
router.put("/announcement", protect, isAdmin, updateAnnouncement);

export default router;
