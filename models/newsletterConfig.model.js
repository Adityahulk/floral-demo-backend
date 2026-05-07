import mongoose from "mongoose";

const newsletterConfigSchema = new mongoose.Schema({
  configType:  { type: String, default: "newsletter" },
  emoji:       { type: String, default: "🌿" },
  heading:     { type: String, default: "Stay Rooted With Us" },
  subheading:  { type: String, default: "Subscribe for seasonal offers, plant care tips & green-living inspiration. Get 10% off your first order." },
  buttonText:  { type: String, default: "Subscribe Now" },
  successText: { type: String, default: "🌱 Thank you! Check your inbox for a special welcome gift." },
  enabled:     { type: Boolean, default: true },
}, { timestamps: true });

export default mongoose.model("NewsletterConfig", newsletterConfigSchema);
