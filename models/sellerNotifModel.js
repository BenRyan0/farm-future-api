const { Schema, model } = require("mongoose");

const sellerNotifModelSchema = new Schema({
    userId: {
        type: Schema.ObjectId,
        required: true
    },
    sellerId: {
        type: Schema.ObjectId,
        required: true
    },
    quantity: {
        type: Number,
        required: true
    },
  
    
},{timestamps: true});

module.exports = model("userSellerNotif", sellerNotifModelSchema);
