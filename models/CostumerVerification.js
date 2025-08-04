const mongoose = require('mongoose')
const Schema = mongoose.Schema;

const CostumerVerificationSchema = new Schema({
    userId: {
        type: String,
        required: true
    },
    uniqueString: {
        type: String,
        required: true
    },
    createdAt: Date,
    expiresAt : Date
});

const CostumerVerification = mongoose.model("UserVerification", CostumerVerificationSchema)

module.exports = CostumerVerification
