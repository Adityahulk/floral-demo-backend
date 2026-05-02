import express from "express";
import { getRecommendations, updateRecommendations } from "../controllers/recommendations.controllers.js";

const router = express.Router();
router.get("/recommendations", getRecommendations);
router.put("/recommendations", updateRecommendations);
export default router;
