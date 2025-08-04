// const cardModel = require('../../models/cardModel');
const Rating = require("../../models/Rating/ratingModel");
const Seller = require("../../models/sellerModel");
const { responseReturn } = require("../../utils/response");

const mongoose = require('mongoose'); // Import mongoose
class ratingController {

    
    // get_user_notification_counts = async (req, res) => {
    //     const { userId } = req.params; // Get user ID from the request params
      
    //     if (!userId) {
    //       return res.status(400).json({ error: "User ID is required" });
    //     }
      
    //     try {
    //       const totalNotifications = await NotificationModel.countDocuments({ userId, seen: false }); // Count only unseen notifications
      
    //       const notifications = await NotificationModel.find({ userId, seen: false }) // Fetch only unseen notifications
    //         .sort({ createdAt: -1 })
    //         .limit(6)
    //         .lean();
      
    //       return res.status(200).json({ notifications, totalNotifications });
    //     } catch (error) {
    //       console.error("Error fetching notifications:", error);
    //       return res.status(500).json({ error: "Internal server error" });
    //     }
    //   };



seller_rating_submit = async (req, res) => {
  try {
    const { rating, comment, sellerId } = req.body;
    const { id } = req;

    // Validate required fields
    if (!rating || !comment || !sellerId || !id) {
      return responseReturn(res, 400, {
        error: 'Rating, comment, sellerId, and userId are required.'
      });
    }

    // Check if a rating already exists by this user for the seller
    const existing = await Rating.findOne({ seller: sellerId, user: id });

    if (existing) {
      return responseReturn(res, 400, {
        error: 'You have already rated this seller.'
      });
    }

    // Create new rating
    await Rating.create({ rating, comment, seller: sellerId, user: id });

    // Recalculate seller's average rating
    const ratings = await Rating.find({ seller: sellerId });
    const average = ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length;

    // Update and fetch the latest seller info
    const updatedSeller = await Seller.findByIdAndUpdate(
      sellerId,
      { rating: average },
      { new: true } // returns the updated document
    ).lean();

    return responseReturn(res, 200, {
      message: 'Rating submitted successfully.',
      seller: updatedSeller
    });

  } catch (err) {
    console.error('Rating error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
};
seller_rating_submit = async (req, res) => {
  try {
    const { rating, comment, sellerId } = req.body;
    const { id } = req;

    // Validate required fields
    if (!rating || !comment || !sellerId || !id) {
      return responseReturn(res, 400, {
        error: 'Rating, comment, sellerId, and userId are required.'
      });
    }

    // Check if a rating already exists by this user for the seller
    const existing = await Rating.findOne({ seller: sellerId, user: id });

    if (existing) {
      return responseReturn(res, 400, {
        error: 'You have already rated this seller.'
      });
    }

    // Create new rating
    await Rating.create({ rating, comment, seller: sellerId, user: id });

    // Recalculate seller's average rating
    const ratings = await Rating.find({ seller: sellerId });
    const average = ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length;

    // Update and fetch the latest seller info
    const updatedSeller = await Seller.findByIdAndUpdate(
      sellerId,
      { rating: average },
      { new: true } // returns the updated document
    ).lean();

    return responseReturn(res, 200, {
      message: 'Rating submitted successfully.',
      seller: updatedSeller,
      hasRated: true, rating
    });

  } catch (err) {
    console.error('Rating error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
};
checkIfSellerRated = async (req, res) => {
  
  try {
    const { userId, sellerId } = req.query; // get userId and sellerId from query string
    console.log(req.query)
    console.log("req.query")
   

    if (!userId || !sellerId) {
      return res.status(400).json({ message: "Missing userId or sellerId" });
    }

    // Find if a rating exists for this user and seller
    const existingRating = await Rating.findOne({ user:userId, seller:sellerId });

    if (existingRating) {
         return responseReturn(res, 200, {
      hasRated: true, rating: existingRating.rating 
    });
    //   return res.json({ hasRated: true, rating: existingRating.rating });
    } else {
    //   return res.json({ hasRated: false });
       return responseReturn(res, 200, {
        hasRated: false
        });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};


      
  
 
}

module.exports = new ratingController();
