import express from "express";
import { getTodaysPick, updateTodaysPick } from "../controllers/pick.controllers.js";

const router = express.Router();
router.get("/todayspick", getTodaysPick);
router.put("/todayspick", updateTodaysPick);
export default router;
