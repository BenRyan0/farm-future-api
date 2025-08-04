const cardModel = require('../../models/cardModel');
const notifModel = require('../../models/notifModel');
const sellerNotifModel= require('../../models/sellerNotifModel');
const Commodity = require('../../models/Commodity/commodityModel');
const AdminCommodityPrice = require('../../models/Commodity/adminCommodityPriceModel');
const  wishListModel = require('../../models/wishlistModel');
const listingModel = require('../../models/listingModel');
const { responseReturn } = require('../../utils/response');
const { mongo: { ObjectId } } = require('mongoose');
const wishlistModel = require('../../models/wishlistModel');
const mongoose = require('mongoose'); 

// Conversion factors to convert units to kilograms (kg)
const unitConversionFactors = {
    t: 1000,       // Metric ton to kg
    tn: 1000,      // Short ton to kg
    lb: 0.45359237, // Pound to kg
    kg: 1,         // Kilogram to kg
    L: 1,          // Liter
    "m³": 1000,    // Cubic meter to liters
    ct: 1,         // Count (unitless)
    bx: 1          // Box (unitless)
};

// Function to normalize yield based on units
const normalizeYield = (harvestYield, yieldUnit, conversionFactors) => {
    return harvestYield * (conversionFactors[yieldUnit] || 1); // Default to 1 if unit not found
};

class cardController {

    formatWeek = (isoWeek) => {
        if (!isoWeek) return "Invalid Week"; // Handle undefined or null values
      
        const [year, weekNumber] = isoWeek.split("-W");
        if (!year || !weekNumber) return "Invalid Format";
      
        const date = new Date(year, 0, (weekNumber - 1) * 7 + 1); // Get the first day of the week
        const monthName = date.toLocaleString("en-US", { month: "long" }); // Convert month to full name
        return `${year}-${monthName}-Week${parseInt(weekNumber, 10)}`;
      };
      
    add_to_card = async (req, res) => {
        console.log("ADD TO CARD");
        const { userId, commodityId, quantity } = req.body;
        console.log(req.body);
    
        try {
            // Check if the commodity is already added by this user
            const existingCommodity = await notifModel.findOne({ userId, commodityId });
    
            if (existingCommodity) {
                return responseReturn(res, 400, { error: "Commodity Already Followed" });
            }
    
            // Add the commodity to the card
            await notifModel.create({ userId, commodityId, quantity });
    
            // Count the total commodities added by the user
            const totalCommodities = await notifModel.countDocuments({ userId });
    
            responseReturn(res, 201, { 
                message: "Commodity Has Been Successfully Followed", 
                totalCommodities 
            });
    
        } catch (error) {
            console.error(error.message);
            responseReturn(res, 500, { error: "Internal Server Error" });
        }
    };
    add_to_card_seller = async (req, res) => {
        console.log("ADD TO CARD");
        const { userId, sellerId, quantity } = req.body;
        console.log(req.body);
    
        try {
            // Convert IDs to ObjectId
            const userObjectId = new mongoose.Types.ObjectId(userId);
            const sellerObjectId = new mongoose.Types.ObjectId(sellerId);
    
            // Check if the commodity is already added by this user
            const existingCommodity = await sellerNotifModel.findOne({ userId: userObjectId, sellerId: sellerObjectId });
    
            if (existingCommodity) {
                return responseReturn(res, 400, { error: "Seller Already Followed" });
            }
    
            // Add the commodity to the card
            await sellerNotifModel.create({ userId: userObjectId, sellerId: sellerObjectId, quantity });
    
            // Count the total commodities added by the user
            const totalCommodities = await sellerNotifModel.countDocuments({ userId: userObjectId });
    
            return responseReturn(res, 201, { 
                message: "Seller Has Been Successfully Followed", 
                totalCommodities 
            });
    
        } catch (error) {
            console.error("Error in add_to_card_seller:", error.message);
            return responseReturn(res, 500, { error: "Internal Server Error" });
        }
    };
    remove_from_card_seller = async (req, res) => {
        console.log("REMOVE FROM CARD");
        const { userId, sellerId } = req.body;
        console.log(req.body);
    
        try {
            // Convert IDs to ObjectId
            const userObjectId = new mongoose.Types.ObjectId(userId);
            const sellerObjectId = new mongoose.Types.ObjectId(sellerId);
    
            // Check if the commodity exists
            const existingCommodity = await sellerNotifModel.findOne({ userId: userObjectId, sellerId: sellerObjectId });
    
            if (!existingCommodity) {
                return responseReturn(res, 404, { error: "Seller Not Found" });
            }
    
            // Remove the commodity from the card
            await sellerNotifModel.deleteOne({ userId: userObjectId, sellerId: sellerObjectId });
    
            // Count the remaining commodities added by the user
            const totalCommodities = await sellerNotifModel.countDocuments({ userId: userObjectId });
            const allCommodities = await sellerNotifModel.countDocuments({ userId: userObjectId });
    
            return responseReturn(res, 200, { 
                message: "Seller Has Been Successfully Unfollowed", 
                totalCommodities,
                
            });
    
        } catch (error) {
            console.error("Error in remove_from_card_seller:", error.message);
            return responseReturn(res, 500, { error: "Internal Server Error" });
        }
    };
    

    



    remove_from_card = async (req, res) => {
        console.log("REMOVE FROM CARD");
        const { userId, commodityId } = req.body;
        console.log(req.body);
    
        try {
            // Check if the commodity exists in the user's follow list
            const existingCommodity = await notifModel.findOne({ userId, commodityId });
    
            if (!existingCommodity) {
                return responseReturn(res, 404, { error: "Commodity Not Found" });
            }
    
            // Remove the commodity
            await notifModel.deleteOne({ userId, commodityId });
    
            // Fetch all followed commodity IDs after removal
            const followedCommodities = await notifModel.find({ userId }).select("commodityId");
            const commodityIds = followedCommodities.map(item => item.commodityId);
    
            // Fetch full commodity data
            const commodities = await Commodity.find({ _id: { $in: commodityIds } }).lean();
    
            // Fetch price fluctuation data
            for (let commodity of commodities) {
                const latestPrices = await AdminCommodityPrice.find({ commodity: commodity._id })
                    .sort({ week: -1 })
                    .limit(3)
                    .lean();
    
                commodity.prices = latestPrices.map((price) => ({
                    ...price,
                    formattedWeek: this.formatWeek(price.week),
                }));
    
                let priceChangeHistory = [];
                for (let i = 1; i < latestPrices.length; i++) {
                    const currentPrice = latestPrices[i - 1].price;
                    const previousPrice = latestPrices[i].price;
                    const priceDifference = currentPrice - previousPrice;
                    const percentageChange = (priceDifference / previousPrice) * 100;
    
                    priceChangeHistory.push({
                        week: latestPrices[i - 1].week,
                        difference: priceDifference.toFixed(2),
                        percentage: percentageChange.toFixed(2),
                        increased: priceDifference > 0,
                    });
                }
    
                commodity.priceChangeHistory = priceChangeHistory;
            }
    
            responseReturn(res, 200, {
                message: "Commodity Has Been Successfully Unfollowed",
                commodities
            });
    
        } catch (error) {
            console.error(error.message);
            responseReturn(res, 500, { error: "Internal Server Error" });
        }
    };
    
    // remove_from_card = async (req, res) => {
    //     console.log("REMOVE FROM CARD");
    //     const { userId, commodityId } = req.body;
    //     console.log(req.body);
    
    //     try {
    //         // Check if the commodity exists in the user's follow list
    //         const existingCommodity = await notifModel.findOne({ userId, commodityId });
    
    //         if (!existingCommodity) {
    //             return responseReturn(res, 404, { error: "Commodity Not Found" });
    //         }
    
    //         // Remove the commodity
    //         await notifModel.deleteOne({ userId, commodityId });
    
    //         // Count the remaining commodities
    //         const totalCommodities = await notifModel.countDocuments({ userId });
    
    //         responseReturn(res, 200, {
    //             message: "Commodity Has Been Successfully Removed",
    //             totalCommodities
    //         });
    
    //     } catch (error) {
    //         console.error(error.message);
    //         responseReturn(res, 500, { error: "Internal Server Error" });
    //     }
    // };

    get_followed_commodities = async (req, res) => {
        console.log("GET FOLLOWED COMMODITIES");
        const { userId } = req.params;
        
        try {
            // Fetch all followed commodity IDs
            const followedCommodities = await notifModel.find({ userId }).select("commodityId");
            const commodityIds = followedCommodities.map(item => item.commodityId);
    
            // Fetch full commodity data
            const commodities = await Commodity.find({ _id: { $in: commodityIds } }).lean();
    
            // Fetch price fluctuation data
            for (let commodity of commodities) {
                const latestPrices = await AdminCommodityPrice.find({ commodity: commodity._id })
                    .sort({ week: -1 })
                    .limit(3)
                    .lean();
    
                commodity.prices = latestPrices.map((price) => ({
                    ...price,
                    formattedWeek: this.formatWeek(price.week),
                }));
    
                let priceChangeHistory = [];
                for (let i = 1; i < latestPrices.length; i++) {
                    const currentPrice = latestPrices[i - 1].price;
                    const previousPrice = latestPrices[i].price;
                    const priceDifference = currentPrice - previousPrice;
                    const percentageChange = (priceDifference / previousPrice) * 100;
    
                    priceChangeHistory.push({
                        week: latestPrices[i - 1].week,
                        difference: priceDifference.toFixed(2),
                        percentage: percentageChange.toFixed(2),
                        increased: priceDifference > 0,
                    });
                }
    
                commodity.priceChangeHistory = priceChangeHistory;
            }
    
            responseReturn(res, 200, {
                message: "Followed Commodities Retrieved Successfully",
                commodities
            });
        } catch (error) {
            console.error(error.message);
            responseReturn(res, 500, { error: "Internal Server Error" });
        }
    };

    // get_followed_commodities = async (req, res) => {
    //     console.log("GET FOLLOWED COMMODITIES");
    //     const { userId } = req.params;
        
    //     try {
    //         // Fetch all followed commodity IDs
    //         const followedCommodities = await notifModel.find({ userId }).select("commodityId");
    //         const commodityIds = followedCommodities.map(item => item.commodityId);
    
    //         // Fetch full commodity data
    //         const commodities = await Commodity.find({ _id: { $in: commodityIds } });
    
    //         responseReturn(res, 200, {
    //             message: "Followed Commodities Retrieved Successfully",
    //             commodities
    //         });
    //     } catch (error) {
    //         console.error(error.message);
    //         responseReturn(res, 500, { error: "Internal Server Error" });
    //     }
    // };
    
    

    // get_followed_commodities = async (req, res) => {
    //     console.log("GET FOLLOWED COMMODITIES");
    //     const { userId } = req.params;
        
    //     try {
    //         // Fetch all commodities followed by the user
    //         const commodities = await notifModel.find({ userId });
    
    //         responseReturn(res, 200, {
    //             message: "Followed Commodities Retrieved Successfully",
    //             commodities
    //         });
    //     } catch (error) {
    //         console.error(error.message);
    //         responseReturn(res, 500, { error: "Internal Server Error" });
    //     }
    // };
    


    get_card_listings = async (req, res) => {
        console.log("GET CARD LISTINGS");
        const { userId } = req.params; // Assuming userId is passed as a URL parameter
    
        try {
            // Fetch all commodities added by the user
            const commodities = await notifModel.find({ userId });
    
            if (!commodities.length) {
                return responseReturn(res, 404, { message: "No commodities found for this user" });
            }
    
            responseReturn(res, 200, { commodities });
    
        } catch (error) {
            console.error(error.message);
            responseReturn(res, 500, { error: "Internal Server Error" });
        }
    };
    

    // get_card_listings = async (req, res) => {
    //     const { userId } = req.params;
    //     console.log("asdasdadasdas get card")
    
    //     // Validate userId
    //     if (!ObjectId.isValid(userId)) {
    //         return responseReturn(res, 400, { error: "Invalid User ID" });
    //     }
    
    //     try {
    //         const cardListings = await notifModel.aggregate([
    //             { $match: { userId: new ObjectId(userId) } },
    //             {
    //                 $lookup: {
    //                     from: 'commodities',
    //                     localField: 'commodityId',
    //                     foreignField: '_id',
    //                     as: 'commodityDetails',
    //                 },
    //             },
    //             { $unwind: '$commodityDetails' },
    //             {
    //                 $lookup: {
    //                     from: 'sellers',
    //                     localField: 'commodityDetails.sellerId',
    //                     foreignField: '_id',
    //                     as: 'seller',
    //                 },
    //             },
    //             { $unwind: '$seller' },
    //         ]);
    
    //         const unavailableListings = [];
    //         const availableListings = [];
    //         let totalPrice = 0;
    //         let totalItemCount = 0;
    //         let buy_listing_item = 0;
    
    //         cardListings.forEach(card => {
    //             const { commodityDetails: commodity, seller } = card;
    
    //             if (commodity && seller) {
    //                 // Add seller details to commodity
    //                 commodity.firstName = seller.firstName;
    //                 commodity.lastName = seller.lastName;
    //             }
    
    //             if (!commodity || commodity.stock < card.quantity) {
    //                 unavailableListings.push(card);
    //             } else {
    //                 const discountedPrice = this.calculateDiscountedPrice(commodity.totalPrice, commodity.discount);
    //                 availableListings.push({ ...card, discountedPrice });
    //                 totalPrice += discountedPrice * card.quantity;
    //                 totalItemCount += card.quantity;
    //                 buy_listing_item += card.quantity;
    //             }
    //         });
    
    //         const groupedBySeller = availableListings.reduce((acc, card) => {
    //             const sellerId = card.seller._id.toString();
    //             const listingData = {
    //                 _id: card._id,
    //                 quantity: card.quantity,
    //                 listingInfo: card.commodityDetails,
    //             };
    
    //             const totalListingPrice = card.discountedPrice * card.quantity;
    
    //             if (!acc[sellerId]) {
    //                 acc[sellerId] = {
    //                     sellerId,
    //                     clusterName: card.commodityDetails.clusterName,
    //                     rating: card.seller.rating,
    //                     sellerName: `${card.seller.firstName} ${card.seller.lastName}`,
    //                     listings: [listingData],
    //                     totalPrice: totalListingPrice,
    //                 };
    //             } else {
    //                 acc[sellerId].totalPrice += totalListingPrice;
    //                 acc[sellerId].listings.push(listingData);
    //             }
    
    //             return acc;
    //         }, {});
    
    //         const groupedListings = Object.values(groupedBySeller);
    
    //         responseReturn(res, 200, {
    //             card_listings: groupedListings,
    //             price: totalPrice,
    //             card_listings_count: totalItemCount,
    //             unAvailableListings: unavailableListings,
    //             buy_listing_item: buy_listing_item
    //         });
    //     } catch (error) {
    //         console.error(error.message);
    //         responseReturn(res, 500, { error: "Internal Server Error" });
    //     }
    // };
    

    // Helper function to calculate discounted price
    calculateDiscountedPrice = (price, discount) => {
        return discount ? price - Math.floor((price * discount) / 100) : price;
    };

    delete_card_listings = async (req, res) => {
       const {card_id} = req.params;
       try {
         await cardModel.findByIdAndDelete(card_id);
         responseReturn(res, 200, {
            message: 'Listing Removed'
         })
       } catch (error) {
        
       }
    }

    add_to_wishlist = async (req, res) => {
        const {slug} = req.body

        try {
            const listing = await wishListModel.findOne({slug})
            if(listing){
                responseReturn(res, 404, {error: 'Listing Already Added'})

            }else{
                await wishListModel.create(req.body)
                responseReturn(res, 201,{message : 'Listing Successfully Added to Wishlist'})
            }
        } catch (error) {
            console.log(error.message)
        }
    };

    
    
    
    

    // get_wishlist_listings = async (req, res) => {
    //     const { userId } = req.params; // Extract the userId from the request parameters
    //     console.log(userId);
    
    //     try {
    //         // Fetch wishlists for the user and populate the listing details
    //         const wishlists = await wishlistModel
    //             .find({ userId })
    //             .populate({
    //                 path: 'listingId', // Field to populate (reference to listings)
    //                 model: 'listings', // Target model to populate from
    //             });
    
    //         // Return the response including wishlist count and detailed listings
    //         responseReturn(res, 200, {
    //             wishlistCount: wishlists.length,
    //             wishlists, // Includes populated listing details
    //         });
    //     } catch (error) {
    //         console.error(error.message);
    
    //         // Return an error response with appropriate status code and message
    //         responseReturn(res, 500, {
    //             message: "Failed to retrieve wishlists",
    //             error: error.message,
    //         });
    //     }
    // };
    



    // get_wishlist_listings = async (req, res) => {
    //     const {userId} = req.params;
    //     console.log(userId)
        
        
    //     try {
    //         // const wishlistCount = await wishlistModel.find({userId}).countDocuments()
    //         const wishlists = await wishlistModel.find({userId})
    //         responseReturn(res, 200,{wishlistCount:wishlists.length , wishlists})
            
    //     } catch (error) {
    //         console.log(error.message)          
    //     }
    // };

    get_wishlist_listings = async (req, res) => {
        const { userId } = req.params;
      
        try {
          // Fetch wishlists with full listing and seller details
          const wishlists = await wishlistModel
            .find({ userId })
            .populate({
              path: "listingId",
              model: "listings",
              populate: {
                path: "sellerId",
                model: "sellers",
              },
            });
      
            console.log(wishlists)
          // Return the response with the wishlist count and populated wishlists
          responseReturn(res, 200, { wishlistCount: wishlists.length, wishlists });
        } catch (error) {
          console.error("Error fetching wishlist listings:", error.message);
          responseReturn(res, 500, { error: "Failed to fetch wishlist listings." });
        }
      };

      
      remove_wishlist_listings = async (req, res) => {
        const {wishlist_id} = req.params;
        console.log(wishlist_id)
        try {
        //   await cardModel.findByIdAndDelete(card_id);
          await wishListModel.findByIdAndDelete(wishlist_id);
          responseReturn(res, 200, {
             message: 'Wishlist Removed',
             wishlist_id
          })
        } catch (error) {
         console.log(error.message)
        }
     }
 
}

module.exports = new cardController();
