import express from "express";
import { getBanners, updateBanners } from "../controllers/banner.controllers.js";

const router = express.Router();

router.get("/banners", getBanners);
router.put("/banners", updateBanners);

export default router;
