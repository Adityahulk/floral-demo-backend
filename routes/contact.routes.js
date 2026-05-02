import express from "express";
import { submitContact, getContacts, updateContactStatus, deleteContact } from "../controllers/contact.controllers.js";
import { protect, isAdmin } from "../middlewares/authHandler.js";

const router = express.Router();

router.post("/contact",                          submitContact);
router.get("/contact",    protect, isAdmin,      getContacts);
router.patch("/contact/:id", protect, isAdmin,   updateContactStatus);
router.delete("/contact/:id", protect, isAdmin,  deleteContact);

export default router;
