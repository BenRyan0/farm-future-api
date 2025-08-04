const mongoose = require("mongoose");

const commoditySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },
    description: { type: String },
    category: { type: String, required: true },
    unit: { type: String, required: true },
    image: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
    isAvailable: { type: Boolean, default: true, required: true },
  },
  { timestamps: true }
);

// ✅ Ensure text search indexing on the "name" field
commoditySchema.index({ name: "text" });

// ✅ Define a virtual field for fetching the latest 2 AdminCommodityPrice records
commoditySchema.virtual("prices", {
  ref: "AdminCommodityPrice", // Reference the correct model
  localField: "_id", // Commodity _id
  foreignField: "commodity", // Field in AdminCommodityPrice that links to Commodity
  justOne: false, // Get multiple prices
  options: { limit: 2, sort: { createdAt: -1 } }, // Get latest 2 records
});

// ✅ Ensure virtuals are included in JSON and Object outputs
commoditySchema.set("toObject", { virtuals: true });
commoditySchema.set("toJSON", { virtuals: true });

module.exports = mongoose.model("Commodity", commoditySchema);
