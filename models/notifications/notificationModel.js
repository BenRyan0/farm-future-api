const mongoose = require("mongoose");

const NotificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  commodityId: { type: mongoose.Schema.Types.ObjectId, ref: "Commodity", required: true },
  commodityName: { type: String, required: true },
  commodityUnit: { type: String, required: true },
  price: { type: Number, required: true },
  week: { type: String, required: true },
  message: { type: String, required: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true },
  seen: { type: Boolean, default: false }, // New field to track seen status
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Notification", NotificationSchema);

