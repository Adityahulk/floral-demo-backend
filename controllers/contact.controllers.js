import Contact from "../models/contact.model.js";
import { asyncHandler } from "../middlewares/asyncHandler.js";

export const submitContact = asyncHandler(async (req, res) => {
  const { name, email, phone, topic, message } = req.body;
  if (!name || !email || !message) {
    return res.status(400).json({ success: false, message: "Name, email and message are required." });
  }
  const doc = await Contact.create({ name, email, phone, topic, message });
  res.status(201).json({ success: true, message: "Message sent successfully.", data: doc });
});

export const getContacts = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const filter = status && status !== "all" ? { status } : {};
  const total   = await Contact.countDocuments(filter);
  const contacts = await Contact.find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(Number(limit));
  res.json({ success: true, total, data: contacts });
});

export const updateContactStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const doc = await Contact.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!doc) return res.status(404).json({ success: false, message: "Message not found." });
  res.json({ success: true, data: doc });
});

export const deleteContact = asyncHandler(async (req, res) => {
  const doc = await Contact.findByIdAndDelete(req.params.id);
  if (!doc) return res.status(404).json({ success: false, message: "Message not found." });
  res.json({ success: true, message: "Message deleted." });
});
