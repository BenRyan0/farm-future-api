const mongoose = require('mongoose');

const sellerCommoditiesSchema = new mongoose.Schema({
  sellerId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Seller', 
    required: true 
  },
  commodities: [
    {
      commodityId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Commodity', 
        required: true 
      }
    }
  ],
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
}, { timestamps: true });

// Create and export the model
module.exports = mongoose.model('SellerCommodities', sellerCommoditiesSchema);
