const categoryModel = require("../../models/categoryModel");
const Commodity = require("../../models/Commodity/commodityModel");
const Notif = require("../../models/notifModel");
const sellerNotifModel = require("../../models/sellerNotifModel");
const AdminCommodityPrice = require("../../models/Commodity/adminCommodityPriceModel");
// const listingModel = require("../../models/listingModel");
// const reviewModel = require("../../models/reviewModel")
// const Transaction = require("../../models/Transaction/Transaction")
const { responseReturn } = require("../../utils/response");
const QueryListings = require("../../utils/queryListings")
// const moment = require('moment');
const sellerModel = require("../../models/sellerModel");

const SellerCommodities = require("../../models/Commodity/sellerCommodities"); // Import the model
const SellerCommodityPrice = require("../../models/Commodity/sellerCommodityPriceModel"); // Import the model

// const {mongo: {ObjectId}} = require('mongoose')
const mongoose = require("mongoose");


class homeControllers {

  formattedListings = (listings) => {
    const productArray = [];
    let i = 0;
  
    while (i < listings.length) {
      let temp = [];
      let j = i;
      while (j < i + 3) {
        if (listings[j]) {
          temp.push(listings[j]);
        }
        j++;
      }
      // Reverse the current chunk before pushing
      productArray.push(temp.reverse());
      i = j;
    }
  
    // Reverse the entire productArray to keep overall orientation
    return productArray
  };
  
  
  get_categories = async (req, res) => {
    try {
      const categories = await categoryModel.find({});
      responseReturn(res, 200, { categories });
    } catch (error) {
      console.log(error.message);
    }
  };


  formatWeek = (isoWeek) => {
    if (!isoWeek) return "Invalid Week"; // Handle undefined or null values
  
    const [year, weekNumber] = isoWeek.split("-W");
    if (!year || !weekNumber) return "Invalid Format";
  
    const date = new Date(year, 0, (weekNumber - 1) * 7 + 1); // Get the first day of the week
    const monthName = date.toLocaleString("en-US", { month: "long" }); // Convert month to full name
    return `${year}-${monthName}-Week${parseInt(weekNumber, 10)}`;
  };
  
  get_commodities = async (req, res) => {
    console.log("Fetching commodities...");
    try {
      const { search, category, sortBy, order = "desc", page = 1, limit = 9, userId } = req.query;
  
      let query = {};
  
      if (search) query.name = { $regex: search, $options: "i" };
      if (category) query.category = category;
  
      const validSortFields = ["name", "category", "createdAt"];
      if (sortBy && !validSortFields.includes(sortBy)) {
        return res.status(400).json({ message: `Invalid sortBy field. Use one of: ${validSortFields.join(", ")}` });
      }
  
      let sortOption = { [sortBy || "createdAt"]: order === "desc" ? -1 : 1 };
  
      const pageNum = Math.max(1, parseInt(page) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 10));
      const skip = (pageNum - 1) * limitNum;
  
      const commodities = await Commodity.find(query)
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum)
        .populate({
          path: "prices",
          options: { limit: 3, sort: { week: -1 } }, // Fetch at least 4 prices to compute 3 changes
        })
        .lean();
  
      for (let commodity of commodities) {
        const latestPrices = await AdminCommodityPrice.find({ commodity: commodity._id })
          .sort({ week: -1 }) // Sort weeks in descending order (latest first)
          .limit(3)
          .lean();
  
        // ✅ Format weeks and attach prices (max 3 values)
        commodity.prices = latestPrices.map((price) => ({
          ...price,
          formattedWeek: this.formatWeek(price.week), // Transform week format
        }));
  
        // ✅ Compute price change history (limit to 3 changes)
        let priceChangeHistory = [];
        for (let i = 1; i < latestPrices.length && priceChangeHistory.length < 3; i++) {
          const currentPrice = latestPrices[i - 1].price;
          const previousPrice = latestPrices[i].price;
          const priceDifference = currentPrice - previousPrice;
          const percentageChange = (priceDifference / previousPrice) * 100;
  
          priceChangeHistory.push({
            week: latestPrices[i - 1].week, // Week of the most recent price
            difference: priceDifference.toFixed(2),
            percentage: percentageChange.toFixed(2),
            increased: priceDifference > 0,
          });
        }
  
        commodity.priceChangeHistory = priceChangeHistory;
        commodity.isSubscribed = false;
      }
  
      if (userId) {
        const userSubscriptions = await Notif.find({ userId }).select("commodityId").lean();
        const subscribedCommodityIds = new Set(userSubscriptions.map((sub) => sub.commodityId.toString()));
  
        commodities.forEach((commodity) => {
          commodity.isSubscribed = subscribedCommodityIds.has(commodity._id.toString());
        });
      }
  
      const totalCommodities = await Commodity.countDocuments(query);
  
      res.status(200).json({
        total: totalCommodities,
        page: pageNum,
        limit: limitNum,
        commodities,
      });
    } catch (error) {
      console.error("Error fetching commodities:", error);
      res.status(500).json({ message: "Error fetching commodities", error });
    }
  };
  


//  get_commodities = async (req, res) => {
//   console.log("Fetching commodities...");
//   try {
//     const { search, category, sortBy, order = "desc", page = 1, limit = 10, userId } = req.query;
//     console.log(userId)


//     let query = {};

//     // ✅ Case-insensitive search
//     if (search) {
//       query.name = { $regex: search, $options: "i" };
//     }

//     // ✅ Filter by category
//     if (category) {
//       query.category = category;
//     }

//     // ✅ Validate sorting fields
//     const validSortFields = ["name", "category", "createdAt"];
//     if (sortBy && !validSortFields.includes(sortBy)) {
//       return res.status(400).json({ message: `Invalid sortBy field. Use one of: ${validSortFields.join(", ")}` });
//     }

//     let sortOption = { [sortBy || "createdAt"]: order === "desc" ? -1 : 1 };

//     // ✅ Pagination logic
//     const pageNum = Math.max(1, parseInt(page) || 1);
//     const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 10));
//     const skip = (pageNum - 1) * limitNum;

//     // ✅ Fetch commodities and prices using populate (reduces N+1 problem)
//     const commodities = await Commodity.find(query)
//       .sort(sortOption)
//       .skip(skip)
//       .limit(limitNum)
//       .populate({
//         path: "prices",
//         options: { limit: 10, sort: { week: -1 } },
//       })
//       .lean();

//     // ✅ Format week and compute price change history
//     const formatWeek = (week) => new Date(week).toLocaleDateString();

//     commodities.forEach((commodity) => {
//       commodity.prices.forEach((price) => {
//         price.formattedWeek = formatWeek(price.week);
//       });

//       commodity.priceChangeHistory = commodity.prices.slice(1).map((price, i) => {
//         const currentPrice = commodity.prices[i].price;
//         const previousPrice = price.price;
//         const priceDifference = currentPrice - previousPrice;
//         const percentageChange = (priceDifference / previousPrice) * 100;

//         return {
//           week: commodity.prices[i].week,
//           difference: priceDifference.toFixed(2),
//           percentage: percentageChange.toFixed(2),
//           increased: priceDifference > 0,
//         };
//       });

//       // ✅ Default to `false` for `isSubscribed`
//       commodity.isSubscribed = false;
//     });

//     // ✅ If `userId` is provided, check for subscriptions
//     if (userId) {
//       const userSubscriptions = await Notif.find({ userId }).select("commodityId").lean();
//       const subscribedCommodityIds = new Set(userSubscriptions.map((sub) => sub.commodityId.toString()));

//       commodities.forEach((commodity) => {
//         if (subscribedCommodityIds.has(commodity._id.toString())) {
//           commodity.isSubscribed = true;
//         }
//       });
//     }

//     // ✅ Count total commodities
//     const totalCommodities = await Commodity.countDocuments(query);

//     console.log("commodities")
//     console.log(commodities)
//     res.status(200).json({
//       total: totalCommodities,
//       page: pageNum,
//       limit: limitNum,
//       commodities,
//     });
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ message: "Error fetching commodities", error });
//   }
// };

// get_commodities = async (req, res) => {
//   console.log("Fetching commodities...");
//   try {
//     const { search, category, sortBy, order = "asc", page = 1, limit = 10 } = req.query;

//     let query = {};

//     // ✅ Case-insensitive search
//     if (search) {
//       query.name = { $regex: search, $options: "i" };
//     }

//     // ✅ Filter by category
//     if (category) {
//       query.category = category;
//     }

//     // ✅ Validate sorting fields
//     const validSortFields = ["name", "category", "createdAt"];
//     let sortOption = {};
//     if (sortBy && validSortFields.includes(sortBy)) {
//       sortOption[sortBy] = order === "desc" ? -1 : 1;
//     } else {
//       sortOption["createdAt"] = -1; // Default sorting by newest first
//     }

//     // ✅ Pagination logic
//     const pageNum = Math.max(1, parseInt(page) || 1);
//     const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 10));
//     const skip = (pageNum - 1) * limitNum;

//     // ✅ Fetch commodities
//     const commodities = await Commodity.find(query)
//       .sort(sortOption)
//       .skip(skip)
//       .limit(limitNum)
//       .lean(); // Convert Mongoose documents to plain objects

//     // ✅ Fetch the latest 3 prices for each commodity
//     for (let commodity of commodities) {
//       const latestPrices = await AdminCommodityPrice.find({ commodity: commodity._id })
//         .sort({ week: -1 }) // Sort weeks in descending order (latest first)
//         .limit(3)
//         .lean();

//       // ✅ Format weeks and attach prices (max 3 values)
//       commodity.prices = latestPrices.map((price) => ({
//         ...price,
//         formattedWeek: this.formatWeek(price.week), // Transform week format
//       }));

//       // ✅ Compute price change history
//       let priceChangeHistory = [];
//       for (let i = 1; i < latestPrices.length; i++) {
//         const currentPrice = latestPrices[i - 1].price;
//         const previousPrice = latestPrices[i].price;
//         const priceDifference = currentPrice - previousPrice;
//         const percentageChange = (priceDifference / previousPrice) * 100;

//         priceChangeHistory.push({
//           week: latestPrices[i - 1].week, // Week of the most recent price
//           difference: priceDifference.toFixed(2),
//           percentage: percentageChange.toFixed(2),
//           increased: priceDifference > 0,
//         });
//       }

//       commodity.priceChangeHistory = priceChangeHistory;
//     }

//     // ✅ Count total commodities
//     const totalCommodities = await Commodity.countDocuments(query);

//     res.status(200).json({
//       total: totalCommodities,
//       page: pageNum,
//       limit: limitNum,
//       commodities,
//     });
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ message: "Error fetching commodities", error });
//   }
// };
get_commoditiesMax = async (req, res) => {
  console.log("Fetching commodities...");
  try {
    const { search, category, sortBy, order = "asc", page = 1, limit = 10 } = req.query;

    let query = {};

    // ✅ Case-insensitive search
    if (search) {
      query.name = { $regex: search, $options: "i" };
    }

    // ✅ Filter by category
    if (category) {
      query.category = category;
    }

    // ✅ Validate sorting fields
    const validSortFields = ["name", "category", "createdAt"];
    let sortOption = {};
    if (sortBy && validSortFields.includes(sortBy)) {
      sortOption[sortBy] = order === "desc" ? -1 : 1;
    } else {
      sortOption["createdAt"] = -1; // Default sorting by newest first
    }

    // ✅ Pagination logic
    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 10));
    const skip = (pageNum - 1) * limitNum;

    // ✅ Fetch commodities
    const commodities = await Commodity.find(query)
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum)
      .lean(); // Convert Mongoose documents to plain objects

    // ✅ Fetch the latest 3 prices for each commodity
    for (let commodity of commodities) {
      const latestPrices = await AdminCommodityPrice.find({ commodity: commodity._id })
        .sort({ week: -1 }) // Sort weeks in descending order (latest first)
        .limit()
        .lean();

      // ✅ Format weeks and attach prices (max 3 values)
      commodity.prices = latestPrices.map((price) => ({
        ...price,
        formattedWeek: this.formatWeek(price.week), // Transform week format
      }));

      // ✅ Compute price change history
      let priceChangeHistory = [];
      for (let i = 1; i < latestPrices.length; i++) {
        const currentPrice = latestPrices[i - 1].price;
        const previousPrice = latestPrices[i].price;
        const priceDifference = currentPrice - previousPrice;
        const percentageChange = (priceDifference / previousPrice) * 100;

        priceChangeHistory.push({
          week: latestPrices[i - 1].week, // Week of the most recent price
          difference: priceDifference.toFixed(2),
          percentage: percentageChange.toFixed(2),
          increased: priceDifference > 0,
        });
      }

      commodity.priceChangeHistory = priceChangeHistory;
    }

    // ✅ Count total commodities
    const totalCommodities = await Commodity.countDocuments(query);

    res.status(200).json({
      total: totalCommodities,
      page: pageNum,
      limit: limitNum,
      commodities,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error fetching commodities", error });
  }
};



// get_commodities = async (req, res) => {
//   console.log("asdasdasd")
//   try {
//     const { search, category, sortBy, order = "asc", page = 1, limit = 10 } = req.query;

//     let query = {};

//     // ✅ Implement case-insensitive search
//     if (search) {
//       query.name = { $regex: search, $options: "i" };
//     }

//     // ✅ Filter by category
//     if (category) {
//       query.category = category;
//     }

//     // ✅ Validate sorting fields
//     const validSortFields = ["name", "category", "createdAt"];
//     let sortOption = {};
//     if (sortBy && validSortFields.includes(sortBy)) {
//       sortOption[sortBy] = order === "desc" ? -1 : 1;
//     } else {
//       sortOption["createdAt"] = -1; // Default sorting by newest first
//     }

//     // ✅ Pagination logic
//     const pageNum = Math.max(1, parseInt(page) || 1);
//     const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 10));
//     const skip = (pageNum - 1) * limitNum;

//     // ✅ Fetch commodities
//     const commodities = await Commodity.find(query)
//       .sort(sortOption)
//       .skip(skip)
//       .limit(limitNum)
//       .lean(); // Convert Mongoose documents to plain objects

//     // ✅ Fetch the latest 2 prices for each commodity, sorted by "week"
//     for (let commodity of commodities) {
//       const latestPrices = await AdminCommodityPrice.find({ commodity: commodity._id })
//         .sort({ week: -1 }) // Sort weeks in descending order (latest first)
//         .limit(2)
//         .lean();

//       // ✅ Convert "week" to "YYYY-Month-WeekX" format
//       commodity.prices = latestPrices.map((price) => ({
//         ...price,
//         formattedWeek: this.formatWeek(price.week), // Transform week format
//       }));

//       // ✅ Calculate price change (increase/decrease)
//       if (latestPrices.length === 2) {
//         const [newest, previous] = latestPrices;
//         const priceDifference = newest.price - previous.price;
//         const percentageChange = (priceDifference / previous.price) * 100;

//         commodity.priceChange = {
//           difference: priceDifference.toFixed(2), // Price difference (absolute value)
//           percentage: percentageChange.toFixed(2), // Percentage change
//           increased: priceDifference > 0, // Boolean: true if price increased, false otherwise
//         };
//       } else {
//         commodity.priceChange = null; // Not enough data for comparison
//       }
//     }

//     // ✅ Count total commodities
//     const totalCommodities = await Commodity.countDocuments(query);

//     res.status(200).json({
//       total: totalCommodities,
//       page: pageNum,
//       limit: limitNum,
//       commodities,
//     });
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ message: "Error fetching commodities", error });
//   }
// };
price_range_listing = async (req, res) => {
  try {
      const priceRange = { low: 0, high: 0 };

      // ✅ Fetch all prices from AdminCommodityPrice
      const allPrices = await AdminCommodityPrice.find({}, "price").lean();

      // ✅ Extract only the price values
      const prices = allPrices.map(entry => entry.price);

      // ✅ Determine the lowest and highest price
      if (prices.length > 0) {
          priceRange.low = Math.min(...prices);  // Lowest price
          priceRange.high = Math.max(...prices); // Highest price
      }

      console.log("Price Range:", priceRange);
      responseReturn(res, 200, { priceRange });
  } catch (error) {
      console.error("Error in price_range_listing:", error.message);
      responseReturn(res, 500, { message: "Error retrieving price range" });
  }
};



  expected_yield_range_listing = async (req, res) => {
    try {
      const yieldRange = {
        low : 0,
        high : 0
      }

      const listings = await listingModel
        .find({})
        .limit(9)
        .sort({ createdAt: -1 });

        const latestListings = this.formattedListings(listings);
        const getForYield = await listingModel.find({}).sort({'expectedHarvestYield' : 1})
        if(getForYield .length > 0){
          yieldRange.high = getForYield[getForYield.length - 1].expectedHarvestYield
          yieldRange.low = getForYield[0].expectedHarvestYield
        }
        
        console.log(yieldRange)

        responseReturn(res, 200, {latestListings, yieldRange})
       
        // console.log(yieldRange)
    } catch (error) {
      console.log(error.message)
      
    }

  }
  

 
//   query_listings = async (req, res) => {
//     console.log("Fetching commodities...");
//     console.log(req.query);
//     console.log("_________");

//     const parPage = 6; 
//     req.query.parPage = parPage; 

//     try {
//         // Fetch commodities with the latest price
//         const commodities = await Commodity.find({})
//             .populate({
//                 path: "prices",
//                 select: "price week",
//                 options: { sort: { week: -1 }, limit: 1 } // Fetch only the latest price
//             })
//             .lean();

//         // Attach the **latest price** to each commodity
//         for (let commodity of commodities) {
//             commodity.latestPrice = commodity.prices.length > 0 ? commodity.prices[0].price : null;
//         }

//         // Instantiate QueryListings class
//         const queryInstance = new QueryListings(commodities, req.query);

//         // Apply filters in the correct order
//         queryInstance
//             .categoryQuery()
//             .searchQuery()
//             .priceQuery() // 🔥 Ensures price range filtering
//             .sortByPrice();

//         // Get the total count after filtering
//         const totalListing = queryInstance.countListings();

//         // Apply pagination after filtering
//         const resultCommodities = queryInstance
//             .skip()
//             .limit()
//             .getListings();

//         console.log("Total Commodities:", totalListing);
//         console.log("Filtered Commodities:", resultCommodities.length);

//         // Send the response
//         responseReturn(res, 200, { commodities: resultCommodities, totalListing, parPage });
//     } catch (error) {
//         console.log(error);
//         responseReturn(res, 500, { message: "An error occurred while querying commodities." });
//     }
// };


  
// query_listings = async (req, res) => {
//   console.log("Fetching commodities...");
//   console.log(req.query);
//   console.log("_________");

//   const parPage = 6;
//   req.query.parPage = parPage;

//   try {
//       // ✅ Fetch commodities with all price records (sorted from latest to oldest)
//       const commodities = await Commodity.find({})
//           .populate({
//               path: "prices",
//               select: "price week",
//               options: { sort: { week: -1 } } // Fetch all price records, sorted by newest first
//           })
//           .lean();

//       // ✅ Function to compute price fluctuations
//       const calculateFluctuations = (prices) => {
//           if (prices.length < 2) return []; // Not enough data for comparison

//           let fluctuations = [];

//           for (let i = 1; i < prices.length; i++) {
//               const currentPrice = prices[i - 1].price;
//               const previousPrice = prices[i].price;
//               const difference = currentPrice - previousPrice;
//               const percentageChange = previousPrice !== 0 ? (difference / previousPrice) * 100 : 0;

//               fluctuations.push({
//                   week: prices[i - 1].week,
//                   difference: difference.toFixed(2),
//                   percentage: percentageChange.toFixed(2),
//                   increased: difference > 0,
//               });
//           }

//           return fluctuations;
//       };

//       // ✅ Attach latest price & fluctuations to each commodity
//       commodities.forEach((commodity) => {
//           commodity.latestPrice = commodity.prices.length > 0 ? commodity.prices[0].price : null;
//           commodity.priceFluctuations = calculateFluctuations(commodity.prices);
//       });

//       // ✅ Instantiate QueryListings class
//       const queryInstance = new QueryListings(commodities, req.query);

//       // ✅ Apply filters in the correct order
//       queryInstance
//           .categoryQuery()
//           .searchQuery()
//           .priceQuery() // 🔥 Ensures price range filtering
//           .sortByPrice();

//       // ✅ Get the total count after filtering
//       const totalListing = queryInstance.countListings();

//       // ✅ Apply pagination after filtering
//       const resultCommodities = queryInstance
//           .skip()
//           .limit()
//           .getListings();

//       console.log("Total Commodities:", totalListing);
//       console.log("Filtered Commodities:", resultCommodities.length);

//       // ✅ Send the response
//       responseReturn(res, 200, { commodities: resultCommodities, totalListing, parPage });
//   } catch (error) {
//       console.log(error);
//       responseReturn(res, 500, { message: "An error occurred while querying commodities." });
//   }
// };

  
// query_listings = async (req, res) => {
//   console.log("Fetching commodities...");
//   console.log(req.query);
//   console.log("_________");

//   const { userId } = req.query; // Get userId from request
//   const parPage = 6;
//   req.query.parPage = parPage;

//   try {
//       // ✅ Fetch commodities with all price records (sorted from latest to oldest)
//       const commodities = await Commodity.find({})
//           .populate({
//               path: "prices",
//               select: "price week",
//               options: { sort: { week: -1 } } // Fetch all price records, sorted by newest first
//           })
//           .lean();

//       // ✅ Function to compute price fluctuations
//       const calculateFluctuations = (prices) => {
//         if (prices.length < 2) return []; // Not enough data for comparison
    
//         let fluctuations = [];
    
//         // Compare each price with multiple previous ones
//         for (let i = 1; i < prices.length; i++) {
//             for (let j = 1; j <= Math.min(3, i); j++) { // Compare with up to 3 previous prices
//                 const currentPrice = prices[i - j].price;
//                 const previousPrice = prices[i].price;
//                 const difference = currentPrice - previousPrice;
//                 const percentageChange = previousPrice !== 0 ? (difference / previousPrice) * 100 : 0;
    
//                 fluctuations.push({
//                     week: prices[i - j].week, // Keep the reference week
//                     comparedToWeek: prices[i].week, // New field for comparison
//                     difference: difference.toFixed(2),
//                     percentage: percentageChange.toFixed(2),
//                     increased: difference > 0,
//                 });
//             }
//         }
    
//         return fluctuations;
//     };
    

//       // ✅ Get user subscriptions if userId is provided
//       let subscribedCommodityIds = new Set();
//       if (userId) {
//           const userSubscriptions = await Notif.find({ userId }).select("commodityId").lean();
//           subscribedCommodityIds = new Set(userSubscriptions.map((sub) => sub.commodityId.toString()));
//       }

//       // ✅ Attach latest price, fluctuations, and subscription status to each commodity
//       commodities.forEach((commodity) => {
//           commodity.latestPrice = commodity.prices.length > 0 ? commodity.prices[0].price : null;
//           commodity.priceFluctuations = calculateFluctuations(commodity.prices);
//           commodity.isSubscribed = subscribedCommodityIds.has(commodity._id.toString());
//       });

//       // ✅ Instantiate QueryListings class
//       const queryInstance = new QueryListings(commodities, req.query);

//       // ✅ Apply filters in the correct order
//       queryInstance
//           .categoryQuery()
//           .searchQuery()
//           .priceQuery() // 🔥 Ensures price range filtering
//           .sortByPrice();

//       // ✅ Get the total count after filtering
//       const totalListing = queryInstance.countListings();

//       // ✅ Apply pagination after filtering
//       const resultCommodities = queryInstance
//           .skip()
//           .limit()
//           .getListings();

//       console.log("Total Commodities:", totalListing);
//       console.log("Filtered Commodities:", resultCommodities.length);

//       // ✅ Send the response
//       responseReturn(res, 200, { commodities: resultCommodities, totalListing, parPage });
//   } catch (error) {
//       console.log(error);
//       responseReturn(res, 500, { message: "An error occurred while querying commodities." });
//   }
// };

// query_listings = async (req, res) => {
//   console.log("Fetching commodities...");
//   console.log(req.query);
//   console.log("_________");

//   const { userId } = req.query; // Get userId from request
//   const parPage = 6;
//   req.query.parPage = parPage;

//   try {
//       // ✅ Fetch commodities with price records (limited to latest 4 for 3 fluctuations)
//       const commodities = await Commodity.find({})
//           .populate({
//               path: "prices",
//               select: "price week",
//               options: { limit: 4, sort: { week: -1 } }, // Fetch latest 4 prices
//           })
//           .lean();

//       // ✅ Compute price change history (limit to 3 fluctuations)
//       commodities.forEach((commodity) => {
//           const latestPrices = commodity.prices;

//           let priceChangeHistory = [];
//           for (let i = 1; i < latestPrices.length && priceChangeHistory.length < 3; i++) {
//               const currentPrice = latestPrices[i - 1].price;
//               const previousPrice = latestPrices[i].price;
//               const priceDifference = currentPrice - previousPrice;
//               const percentageChange = (priceDifference / previousPrice) * 100;

//               priceChangeHistory.push({
//                   week: latestPrices[i - 1].week, // Week of the latest price
//                   difference: priceDifference.toFixed(2),
//                   percentage: percentageChange.toFixed(2),
//                   increased: priceDifference > 0,
//               });
//           }

//           commodity.priceChangeHistory = priceChangeHistory;
//           commodity.latestPrice = latestPrices.length > 0 ? latestPrices[0].price : null;
//       });

//       // ✅ Get user subscriptions if userId is provided
//       let subscribedCommodityIds = new Set();
//       if (userId) {
//           const userSubscriptions = await Notif.find({ userId }).select("commodityId").lean();
//           subscribedCommodityIds = new Set(userSubscriptions.map((sub) => sub.commodityId.toString()));
//       }

//       // ✅ Attach subscription status
//       commodities.forEach((commodity) => {
//           commodity.isSubscribed = subscribedCommodityIds.has(commodity._id.toString());
//       });

//       // ✅ Instantiate QueryListings class
//       const queryInstance = new QueryListings(commodities, req.query);

//       // ✅ Apply filters in the correct order
//       queryInstance
//           .categoryQuery()
//           .searchQuery()
//           .priceQuery() // 🔥 Ensures price range filtering
//           .sortByPrice();

//       // ✅ Get the total count after filtering
//       const totalListing = queryInstance.countListings();

//       // ✅ Apply pagination after filtering
//       const resultCommodities = queryInstance
//           .skip()
//           .limit()
//           .getListings();

//       console.log("Total Commodities:", totalListing);
//       console.log("Filtered Commodities:", resultCommodities.length);

//       // ✅ Send the response
//       responseReturn(res, 200, { commodities: resultCommodities, totalListing, parPage });
//   } catch (error) {
//       console.log(error);
//       responseReturn(res, 500, { message: "An error occurred while querying commodities." });
//   }
// };



// query_listings = async (req, res) => {
//   console.log("Fetching commodities...");
//   console.log(req.query);
//   console.log("_________");

//   const { userId } = req.query;
//   const parPage = 6;
//   req.query.parPage = parPage;

//   try {
//     // ✅ Fetch commodities with price records (latest 4 prices for 3 changes)
//     const commodities = await Commodity.find({})
//       .populate({
//         path: "prices",
//         select: "price week",
//         options: { limit: 4, sort: { week: -1 } },
//       })
//       .lean();

//     // ✅ Compute price change history (up to 3 fluctuations)
//     commodities.forEach((commodity) => {
//       const latestPrices = commodity.prices || [];

//       commodity.priceChangeHistory = latestPrices
//         .slice(0, 3)
//         .map((price, index, arr) => {
//           if (index === arr.length - 1) return null; // Avoid out-of-bounds error
//           const nextPrice = arr[index + 1].price;
//           const priceDifference = price.price - nextPrice;
//           const percentageChange = (priceDifference / nextPrice) * 100;

//           return {
//             week: price.week,
//             difference: priceDifference.toFixed(2),
//             percentage: percentageChange.toFixed(2),
//             increased: priceDifference > 0,
//           };
//         })
//         .filter(Boolean); // Remove null values

//       commodity.latestPrice = latestPrices.length ? latestPrices[0].price : null;
//     });

//     // ✅ Get user subscriptions if userId is provided
//     let subscribedCommodityIds = new Set();
//     if (userId) {
//       const userSubscriptions = await Notif.find({ userId }).select("commodityId").lean();
//       subscribedCommodityIds = new Set(userSubscriptions.map((sub) => sub.commodityId.toString()));
//     }

//     // ✅ Attach subscription status
//     commodities.forEach((commodity) => {
//       commodity.isSubscribed = subscribedCommodityIds.has(commodity._id.toString());
//     });

//     // ✅ Instantiate QueryListings class
//     const queryInstance = new QueryListings(commodities, req.query);

//     // ✅ Apply filters in the correct order
//     queryInstance
//       .categoryQuery()
//       .searchQuery()
//       .priceQuery()
//       .sortByPrice();

//     // ✅ Get the total count after filtering
//     const totalListing = queryInstance.countListings();

//     // ✅ Apply pagination after filtering
//     const resultCommodities = queryInstance
//       .skip()
//       .limit()
//       .getListings();

//     console.log("Total Commodities:", totalListing);
//     console.log("Filtered Commodities:", resultCommodities.length);

//     // ✅ Send the response
//     responseReturn(res, 200, { commodities: resultCommodities, totalListing, parPage });
//   } catch (error) {
//     console.log(error);
//     responseReturn(res, 500, { message: "An error occurred while querying commodities." });
//   }
// };


query_listings = async (req, res) => {
  console.log("Fetching commodities...");
  console.log(req.query);
  console.log("_________");

  const { userId } = req.query;
  const parPage = 6;
  req.query.parPage = parPage;

  try {
    // ✅ Fetch commodities
    const commodities = await Commodity.find({}).lean();

    for (let commodity of commodities) {
      const latestPrices = await AdminCommodityPrice.find({ commodity: commodity._id })
        .sort({ week: -1 }) // Sort weeks in descending order (latest first)
        .limit(3)
        .lean();

      // ✅ Format weeks and attach prices (max 3 values)
      commodity.prices = latestPrices.map((price) => ({
        ...price,
        formattedWeek: this.formatWeek(price.week), // Transform week format
      }));

      // ✅ Compute price change history (limit to 3 changes)
      let priceChangeHistory = [];
      for (let i = 1; i < latestPrices.length && priceChangeHistory.length < 3; i++) {
        const currentPrice = latestPrices[i - 1].price;
        const previousPrice = latestPrices[i].price;
        const priceDifference = currentPrice - previousPrice;
        const percentageChange = (priceDifference / previousPrice) * 100;

        priceChangeHistory.push({
          week: latestPrices[i - 1].week, // Week of the most recent price
          difference: priceDifference.toFixed(2),
          percentage: percentageChange.toFixed(2),
          increased: priceDifference > 0,
        });
      }

      commodity.priceChangeHistory = priceChangeHistory;
      commodity.isSubscribed = false;
    }

    // ✅ Get user subscriptions if userId is provided
    let subscribedCommodityIds = new Set();
    if (userId) {
      const userSubscriptions = await Notif.find({ userId }).select("commodityId").lean();
      subscribedCommodityIds = new Set(userSubscriptions.map((sub) => sub.commodityId.toString()));
    }

    // ✅ Attach subscription status
    commodities.forEach((commodity) => {
      commodity.isSubscribed = subscribedCommodityIds.has(commodity._id.toString());
    });

    // ✅ Instantiate QueryListings class
    const queryInstance = new QueryListings(commodities, req.query);
    await queryInstance.attachLatestPrices();

    // ✅ Apply filters in the correct order
    queryInstance
      .categoryQuery()
      .searchQuery()
      .priceQuery()
      .sortByPrice();

    // ✅ Get the total count after filtering
    const totalListing = queryInstance.countListings();

    // ✅ Apply pagination after filtering
    const resultCommodities = queryInstance
      .skip()
      .limit()
      .getListings();

    console.log("Total Commodities:", totalListing);
    console.log("Filtered Commodities:", resultCommodities.length);

    // ✅ Send the response
    responseReturn(res, 200, { commodities: resultCommodities, totalListing, parPage });
  } catch (error) {
    console.log(error);
    responseReturn(res, 500, { message: "An error occurred while querying commodities." });
  }
};





  get_listing = async (req, res) => {
    const {slug} = req.params;
    console.log(slug);
    
    try {
     const listing = await listingModel.findOne({slug})
       .populate("sellerId", "profileImage phoneNumber rating firstName middleName lastName");
 
     if (!listing) {
       return responseReturn(res, 404, { error: "Listing not found" });
     }
 
     // Calculate the shipping fee for the listing
     const SHIPPING_FEE_PER_KG = 2; // Example shipping fee rate per kg
     let totalShippingFee = 0;
 
     if (listing.expectedHarvestYield > 0) {
       totalShippingFee = listing.expectedHarvestYield * SHIPPING_FEE_PER_KG;
     }
 
     // Get related listings
     const relatedListings = await listingModel.find({
       $and: [
         { _id: { $ne: listing.id } },
         { category: { $eq: listing.category } },
       ],
     })
     .populate("sellerId", "profileImage phoneNumber rating firstName middleName lastName")
     .limit(20);
 
     // Calculate the total shipping fee for related listings
     relatedListings.forEach(relatedListing => {
       if (relatedListing.expectedHarvestYield > 0) {
         relatedListing.shippingFee = relatedListing.expectedHarvestYield * SHIPPING_FEE_PER_KG;
       } else {
         relatedListing.shippingFee = 0;
       }
     });
 
     // Get more listings by the same seller
     const moreListings = await listingModel.find({
       $and: [
         { _id: { $ne: listing.id } },
         { sellerId: { $eq: listing.sellerId } },
       ],
     })
     .limit(3);
 
     // Calculate the total shipping fee for more listings
     moreListings.forEach(moreListing => {
       if (moreListing.expectedHarvestYield > 0) {
         moreListing.shippingFee = moreListing.expectedHarvestYield * SHIPPING_FEE_PER_KG;
       } else {
         moreListing.shippingFee = 0;
       }
     });
 
     // Return the response with the listing, related listings, more listings, and total shipping fee
     responseReturn(res, 200, {
       listing,
       relatedListings,
       moreListings,
       totalShippingFee, // Include total shipping fee for the listing
     });
 
     console.log(listing);
 
    } catch (error) {
     console.log(error.message);
     responseReturn(res, 500, { error: "Internal Server Error" });
    }
 };

//  const Seller = require("../models/sellerModel");
//  const { responseReturn } = require("../helpers/responseHelper");



// get_all_Sellers = async (req, res) => {
//   try {
//     const { associationloc_name } = req.query;
//     console.log("Received Query:", req.query);

//     let filter = { status: "active" };

//     if (associationloc_name) {
//       filter["associationloc_name"] = associationloc_name.trim();
//     }

//     console.log("Applying Filter:", filter);

//     const activeSellers = await sellerModel.find(filter).lean();
//     console.log("Filtered Sellers:", activeSellers);

//     responseReturn(res, 200, { sellers: activeSellers });
//   } catch (error) {
//     console.error("Error retrieving sellers:", error);
//     responseReturn(res, 500, { message: "Error retrieving sellers" });
//   }
// };


// get_all_Sellers = async (req, res) => {
//   try {
//     const { associationloc_name, userId } = req.query;
//     console.log("Received Query:", req.query);

//     let filter = { status: "active" };

//     if (associationloc_name) {
//       filter["associationloc_name"] = associationloc_name.trim();
//     }

//     console.log("Applying Filter:", filter);

//     // Get active sellers
//     const activeSellers = await sellerModel.find(filter).lean();

//     // If userId is not provided, return sellers without isSubscribed
//     if (!userId) {
//       return responseReturn(res, 200, { sellers: activeSellers });
//     }

//     // Fetch the list of seller IDs the user is subscribed to
//     const subscribedSellers = await sellerNotifModel.find({ userId }).select("sellerId").lean();
//     const subscribedSellerIds = new Set(subscribedSellers.map(sub => sub.sellerId.toString()));

//     // Attach `isSubscribed` flag to each seller
//     const sellersWithSubscription = activeSellers.map(seller => ({
//       ...seller,
//       isSubscribed: subscribedSellerIds.has(seller._id.toString()),
//     }));

//     console.log("Final Sellers List:", sellersWithSubscription);

//     responseReturn(res, 200, { sellers: sellersWithSubscription });
//   } catch (error) {
//     console.error("Error retrieving sellers:", error);
//     responseReturn(res, 500, { message: "Error retrieving sellers" });
//   }
// };

get_all_Sellers = async (req, res) => {
  try {
    const { associationloc_name, userId } = req.query;
    console.log("Received Query:", req.query);

    let filter = { status: "active" };

    if (associationloc_name) {
      filter["associationloc_name"] = associationloc_name.trim();
    }

    console.log("Applying Filter:", filter);

    // Get active sellers
    const activeSellers = await sellerModel.find(filter).lean();

    // Fetch subscribed sellers even if there's no filter
    let subscribedSellerIds = new Set();
    if (userId) {
      try {
        const subscribedSellers = await sellerNotifModel.find({
          userId: new mongoose.Types.ObjectId(userId), // FIXED: Added 'new' before ObjectId
        }).select("sellerId").lean();

        subscribedSellerIds = new Set(subscribedSellers.map(sub => sub.sellerId.toString()));
      } catch (err) {
        console.error("Error fetching subscribed sellers:", err);
      }
    }

    // Attach `isSubscribed` flag to each seller
    const sellersWithSubscription = activeSellers.map(seller => ({
      ...seller,
      isSubscribed: subscribedSellerIds.has(seller._id.toString()),
    }));

    console.log("Final Sellers List:", sellersWithSubscription);

    responseReturn(res, 200, { sellers: sellersWithSubscription });
  } catch (error) {
    console.error("Error retrieving sellers:", error);
    responseReturn(res, 500, { message: "Error retrieving sellers" });
  }
};








 

//  get_all_Sellers = async (req, res) => {
//   try {
//     // Query to find active sellers
//     const activeSellers = await sellerModel.find({ status: "active" }).lean();

//     // Log the active sellers to check if they are retrieved correctly
//     console.log({ sellers: activeSellers });

//     // Send response with active sellers
//     responseReturn(res, 200, { sellers: activeSellers });
//   } catch (error) {
//     // Handle errors
//     console.error("Error retrieving active sellers:", error);
//     responseReturn(res, 500, { message: "Error retrieving active sellers" });
//   }
// };



  // get_commodity_sellers = async (req, res) => {
  //   try {
  //     const { commodityId } = req.params;
  //     console.log(commodityId)

  //     // Validate if commodityId is provided
  //     if (!commodityId) {
  //       return responseReturn(res, 400, { message: "Commodity ID is required" });
  //     }

  //     // Find sellers who have the given commodity
  //     const sellersWithCommodity = await SellerCommodities.find({ 
  //       "commodities.commodityId": commodityId 
  //     })
  //     .populate("sellerId", "name email phoneNumber profileImage associationImage") // Populate seller details
  //     .lean();

  //     if (!sellersWithCommodity.length) {
  //       console.log("01")
  //       return responseReturn(res, 404, { message: "No sellers found for this commodity " });
  //     }

  //     // Extract seller details
  //     const sellers = sellersWithCommodity.map(entry => entry.sellerId);

  //     responseReturn(res, 200, { sellers });
  //   } catch (error) {
  //     console.error("Error fetching sellers for commodity:", error);
  //     responseReturn(res, 500, { message: "Internal server error" });
  //   }
  // };
//   const SellerCommodities = require("../../models/sellerCommoditiesModel");
// const SellerCommodityPrice = require("../../models/sellerCommodityPriceModel");
// const Seller = require("../../models/sellerModel");

getSellersForCommodity = async (req, res) => {
  try {
      const { commodityId } = req.params;

      if (!commodityId) {
          return res.status(400).json({ message: "Commodity ID is required" });
      }

      // Find sellers who have listed this commodity
      const sellersWithCommodity = await SellerCommodities.find({
          "commodities.commodityId": commodityId
      })
      .populate({
          path: "sellerId",
          model: "Seller",
          select: "firstName lastName email phoneNumber profileImage associationImage associationName associationloc_barangay associationloc_municipalitycity associationloc_province associationloc_street"
      })
      .lean();

      if (!sellersWithCommodity.length) {
          return res.status(404).json({ message: "No sellers found for this commodity" });
      }

      // Fetch the latest 3 prices for each seller and attach it to the response
      const sellersWithPrices = await Promise.all(sellersWithCommodity.map(async (sellerEntry) => {
          const sellerId = sellerEntry.sellerId._id;

          // Fetch latest 3 prices for this seller & commodity
          const latestPrices = await SellerCommodityPrice.find({
              commodity: commodityId,
              updatedBy: sellerId
          })
          .sort({ week: -1 }) // Sort by week in descending order (newest first)
          .limit(3)
          .select("price week createdAt");

          // Generate price change history
          let priceChangeHistory = [];
          for (let i = 1; i < latestPrices.length; i++) {
              priceChangeHistory.push({
                  week: latestPrices[i - 1].week, // The week of the most recent price
                  difference: latestPrices[i - 1].price - latestPrices[i].price,
                  increased: latestPrices[i - 1].price > latestPrices[i].price
              });
          }

          return {
              ...sellerEntry,
              latestPrices,
              priceChangeHistory
          };
      }));

      // Fetch commodity details
      const commodity = await Commodity.findById(commodityId);
      if (!commodity) {
          return res.status(404).json({ message: "Commodity not found" });
      }

      console.log(commodity);

      return res.json({ sellers: sellersWithPrices, commodity });
  } catch (error) {
      console.error("Error fetching sellers for commodity:", error);
      return res.status(500).json({ message: "Server error" });
  }
};





get_seller_details = async (req, res) => {
  console.log(req.params);
  let { sellerId } = req.params;

  try {
    // ✅ Validate sellerId
    if (!mongoose.Types.ObjectId.isValid(sellerId)) {
      return res.status(400).json({ message: "Invalid seller ID" });
    }

    // ✅ Find the seller
    const seller = await sellerModel.findById(sellerId).lean();
    if (!seller) {
      return res.status(404).json({ message: "Seller not found" });
    }

    // ✅ Check if seller is active
    if (seller.status !== "active") {
      return res.status(403).json({ message: "Seller is not active" });
    }

    // ✅ Fetch all commodities associated with the seller
    const sellerCommodities = await SellerCommodities.find({ sellerId })
      .populate({
        path: "commodities.commodityId",
        model: "Commodity",
      })
      .lean();

    if (!sellerCommodities.length) {
      return res.status(200).json({ seller, commodities: [] });
    }

    // ✅ Process each commodity
    const allCommodities = [];

    for (const sellerCommodity of sellerCommodities) {
      if (!sellerCommodity.commodities || !Array.isArray(sellerCommodity.commodities)) {
        continue;
      }

      for (const commodityItem of sellerCommodity.commodities) {
        const commodity = commodityItem.commodityId;
        if (!commodity) continue; // Skip if commodity is missing

        // ✅ Fetch latest 3 prices
        const latestPrices = await SellerCommodityPrice.find({
          commodity: commodity._id,
          updatedBy: sellerId,
        })
          .sort({ week: -1 })
          .limit(3)
          .lean();

        // ✅ Format weeks and attach prices
        commodity.prices = latestPrices.map((price) => ({
          ...price,
          formattedWeek: this.formatWeek(price.week),
        }));

        // ✅ Compute price change history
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

        // ✅ Add commodity to final list
        allCommodities.push({
          ...commodity,
          prices: commodity.prices,
          priceChangeHistory,
        });
      }
    }

    console.log("---------------------------------- 002");
    console.log(allCommodities);

    return res.status(200).json({
      seller,
      commodities: allCommodities,
    });

  } catch (error) {
    console.error("Error retrieving seller details:", error);
    res.status(500).json({ message: "Server error", error });
  }
};





// get_seller_details = async (req, res) => {
//   console.log(req.params);
//   let { sellerId } = req.params;
//   console.log(sellerId)

//   try {
//     // ✅ Find the active seller by ID
//     const seller = await sellerModel.findOne({ _id: sellerId, status: "active" }).lean();


//     if (!seller) {
//       console.log("01")
//       return res.status(404).json({ message: "Seller not found or inactive" });
//     }

//     // ✅ Find commodities associated with this seller
//     const sellerCommodities = await SellerCommodities.find({ "sellerId": sellerId })
//       .populate({
//         path: "commodities.commodityId",
//         model: "Commodity",
//       })
//       .lean();

//     if (!sellerCommodities.length) {
//       return res.status(200).json({ seller, commodities: [] });
//     }

//     // ✅ Fetch latest 3 prices and calculate price changes
//     const commoditiesWithDetails = await Promise.all(
//       sellerCommodities.map(async (sellerCommodity) => {
//         const commodity = sellerCommodity.commodities.commodityId;

//         // Fetch latest 3 prices
//         const latestPrices = await SellerCommodityPrice.find({
//           commodity: commodity._id,
//           updatedBy: sellerId,
//         })
//           .sort({ week: -1 })
//           .limit(3)
//           .lean();

//         // Format weeks and attach prices (max 3 values)
//         commodity.prices = latestPrices.map((price) => ({
//           ...price,
//           formattedWeek: this.formatWeek(price.week),
//         }));

//         // Compute price change history
//         let priceChangeHistory = [];
//         for (let i = 1; i < latestPrices.length; i++) {
//           const currentPrice = latestPrices[i - 1].price;
//           const previousPrice = latestPrices[i].price;
//           const priceDifference = currentPrice - previousPrice;
//           const percentageChange = (priceDifference / previousPrice) * 100;

//           priceChangeHistory.push({
//             week: latestPrices[i - 1].week,
//             difference: priceDifference.toFixed(2),
//             percentage: percentageChange.toFixed(2),
//             increased: priceDifference > 0,
//           });
//         }

//         return {
//           ...commodity,
//           prices: commodity.prices,
//           priceChangeHistory,
//         };
//       })
//     );

//     return res.status(200).json({
//       seller,
//       commodities: commoditiesWithDetails,
//     });

//   } catch (error) {
//     console.error("Error retrieving seller details:", error);
//     res.status(500).json({ message: "Server error", error });
//   }
// };

// ✅ Utility function to format week






}

module.exports = new homeControllers();
