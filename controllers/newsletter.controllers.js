import NewsletterSubscriber from "../models/newsletter.model.js";
import NewsletterConfig from "../models/newsletterConfig.model.js";
import { asyncHandler } from "../middlewares/asyncHandler.js";

const DEFAULT_CONFIG = {
  emoji:       "🌿",
  heading:     "Stay Rooted With Us",
  subheading:  "Subscribe for seasonal offers, plant care tips & green-living inspiration. Get 10% off your first order.",
  buttonText:  "Subscribe Now",
  successText: "🌱 Thank you! Check your inbox for a special welcome gift.",
  enabled:     true,
};

export const getNewsletterConfig = asyncHandler(async (req, res) => {
  let config = await NewsletterConfig.findOne({ configType: "newsletter" });
  if (!config) config = DEFAULT_CONFIG;
  res.json({ success: true, data: config });
});

export const updateNewsletterConfig = asyncHandler(async (req, res) => {
  const { emoji, heading, subheading, buttonText, successText, enabled } = req.body;
  const config = await NewsletterConfig.findOneAndUpdate(
    { configType: "newsletter" },
    { emoji, heading, subheading, buttonText, successText, enabled },
    { upsert: true, new: true, runValidators: true }
  );
  res.json({ success: true, data: config });
});

export const subscribe = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ success: false, message: "Please provide a valid email." });
  }

  const existing = await NewsletterSubscriber.findOne({ email: email.toLowerCase() });
  if (existing) {
    if (!existing.active) {
      existing.active = true;
      await existing.save();
      return res.json({ success: true, message: "Welcome back! You're subscribed again." });
    }
    return res.json({ success: true, message: "You're already subscribed." });
  }

  await NewsletterSubscriber.create({ email });
  res.status(201).json({ success: true, message: "Subscribed successfully!" });
});

export const getSubscribers = asyncHandler(async (req, res) => {
  const subscribers = await NewsletterSubscriber.find().sort({ createdAt: -1 });
  res.json({ success: true, data: subscribers, count: subscribers.length });
});

export const deleteSubscriber = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const sub = await NewsletterSubscriber.findByIdAndDelete(id);
  if (!sub) return res.status(404).json({ success: false, message: "Subscriber not found." });
  res.json({ success: true, message: "Subscriber removed." });
});
