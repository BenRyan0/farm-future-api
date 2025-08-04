const mongoose = require('mongoose');
const { Schema, model } = mongoose;

const bannerSchema = new Schema(
  {
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Seller',
      required: true,
    },
    bannerImage: {
      type: String,
      required: true, // You can make it false if needed
    },
    bannerCaption: {
      type: String,
      required: false,
      trim: true,
    },
    isVisible: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Seller', // or 'Admin' if you support admin-created banners
    }
  },
  {
    timestamps: true,
  }
);

module.exports = model('banners', bannerSchema);
