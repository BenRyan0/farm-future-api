const { Schema, model } = require("mongoose");

const notifSchema = new Schema({
    userId: {
        type: Schema.ObjectId,
        required: true
    },
    commodityId: {
        type: Schema.ObjectId,
        required: true
    },
    quantity: {
        type: Number,
        required: true
    },
 
    
},{timestamps: true});

module.exports = model("userNotif", notifSchema);
