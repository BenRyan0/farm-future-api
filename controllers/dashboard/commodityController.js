const commodityModel = require("../../models/Commodity/commodityModel");
const CommodityModel = require("../../models/Commodity/commodityModel");
const sellerCommoditiesModel = require("../../models/Commodity/sellerCommodities");
const sellerModel = require("../../models/sellerModel");
const NotifModel = require("../../models/notifModel");
const userSellerNotifModel = require("../../models/sellerNotifModel");
const AdminCommodityPriceModel = require("../../models/Commodity/adminCommodityPriceModel");
const SellerCommodityPriceModel = require("../../models/Commodity/sellerCommodityPriceModel");
const { responseReturn } = require("../../utils/response");
const cloudinary = require("cloudinary").v2;
const formidable = require("formidable");
const sharp = require("sharp");
const fs = require("fs");
const { DateTime } = require('luxon');
const mongoose = require('mongoose'); // Import mongoose
// const io = require('socket.io');
// const { io } = require("../../server"); // ✅ Import io from server.js

// const { getIO } = require("../../socket");
const { getIO, getUserSocket } = require("../../socket"); // Import socket functions
const NotificationModel = require("../../models/notifications/notificationModel"); // Import the Notification Model



const path = require("path");
const sellerCommodities = require("../../models/Commodity/sellerCommodities");
const sellerCommodityPriceModel = require("../../models/Commodity/sellerCommodityPriceModel");

require("dotenv").config();

class commodityController {
  resizeImage = async (imagePath) => {
    const outputDir = path.join(__dirname, "../../uploads");
    const outputFilePath = path.join(outputDir, "resized_" + path.basename(imagePath));

    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    await sharp(imagePath).resize(800, 800).toFile(outputFilePath);
    return outputFilePath;
  };
  getCommodityById = async (req, res) => {
  
    const { id } = req.params;
    console.log("GET")

    try {
        const commodity = await commodityModel.findById(id);

        if (!commodity) {
            return responseReturn(res, 404, { error: "Commodity not found" });
        }

        return responseReturn(res, 200, { commodity });
    } catch (error) {
        console.error("Error fetching commodity:", error);
        return responseReturn(res, 500, { error: "Internal server error" });
    }
};
  add_commodity = async (req, res) => {
    if (!req.id) {
      return responseReturn(res, 401, { error: "User not authenticated" });
    }

    const form = new formidable.IncomingForm();
    form.parse(req, async (err, fields, files) => {
      if (err) {
        return responseReturn(res, 400, { error: "Form parsing error" });
      }

      let { name, category, unit, description } = fields;
      console.log(name)
      console.log(category)
      console.log(unit)
      let { image } = files;

      if (unit === "undefined") {
        console.log("DIRI NA")
        return responseReturn(res, 400, {
          error: "Commodity unit is required",
        });
      }
      if (category === "undefined") {
        console.log("DIRI NA")
        return responseReturn(res, 400, {
          error: "Commodity category is required",
        });
      }
      if (!image) {
        console.log("DIRI NA")
        return responseReturn(res, 400, {
          error: "Commodity Image is required",
        });
      }

      name = name.trim();
      category = category.trim();
      unit = unit.trim();
      if (description) description = description.trim();

      // Check if the commodity already exists
      const existingCommodity = await commodityModel.findOne({ name });
      if (existingCommodity) {
        return responseReturn(res, 409, { error: "Commodity already exists" });
      }

      cloudinary.config({
        cloud_name: process.env.cloud_name,
        api_key: process.env.api_key,
        api_secret: process.env.api_secret,
        secure: true,
      });

      try {
        let imageUrl = null;

        if (image) {
          const resizedImagePath = await this.resizeImage(image.filepath || image.path);
          const result = await cloudinary.uploader.upload(resizedImagePath, {
            folder: "commodities",
            timeout: 60000,
          });

          fs.unlinkSync(resizedImagePath); // Delete temp resized image
          imageUrl = result.url;
        }

        const commodity = await commodityModel.create({
          name,
          category,
          unit,
          description,
          image: imageUrl,
          createdAt: Date.now(),
        });

        return responseReturn(res, 201, {
          commodity,
          message: "Commodity added successfully",
        });
      } catch (error) {
        console.error("Error:", error);
        return responseReturn(res, 500, { error: "Internal server error" });
      }
    });
  };
edit_commodity = async (req, res) => {
    console.log("EDIT");
    if (!req.id) {
        return responseReturn(res, 401, { error: "User not authenticated" });
    }

    const form = new formidable.IncomingForm();
    form.parse(req, async (err, fields) => {
        if (err) {
            console.log("01");
            return responseReturn(res, 400, { error: "Form parsing error" });
        }

        let { commodityId, name, category, unit, description } = fields;
        console.log("01");

        if (!commodityId || !name || !category || !unit) {
            return responseReturn(res, 400, { error: "All fields are required" });
        }

        name = name.trim();
        category = category.trim();
        unit = unit.trim();
        if (description) description = description.trim();

        try {
            // Find the existing commodity by ID
            const commodity = await commodityModel.findById(commodityId);
            if (!commodity) {
                return responseReturn(res, 404, { error: "Commodity not found" });
            }

            // Update commodity
            commodity.name = name;
            commodity.category = category;
            commodity.unit = unit;
            commodity.description = description;
            await commodity.save();

            return responseReturn(res, 200, {
                commodity,
                message: "Commodity updated successfully",
            });
        } catch (error) {
            console.error("Server error:", error);
            return responseReturn(res, 500, { error: "Internal server error" });
        }
    });
};

edit_commodity_image = async (req, res) => {
    const form = new formidable.IncomingForm();
    form.parse(req, async (err, fields, files) => {
        if (err) {
            return responseReturn(res, 400, { error: "Form parsing error" });
        }

        const { commodityId, oldImage } = fields;
        const { newImage } = files;

        if (!commodityId) {
            return responseReturn(res, 400, { error: "Commodity ID is required" });
        }

        try {
            const commodity = await commodityModel.findById(commodityId);
            if (!commodity) {
                return responseReturn(res, 404, { error: "Commodity not found" });
            }

            // Cloudinary configuration
            cloudinary.config({
                cloud_name: process.env.CLOUD_NAME,
                api_key: process.env.API_KEY,
                api_secret: process.env.API_SECRET,
                secure: true,
            });

            let imageUrl = commodity.image; // Keep existing image by default
            if (newImage && newImage.filepath) {
                try {
                    const result = await cloudinary.uploader.upload(newImage.filepath, {
                        folder: "commodities",
                        timeout: 60000,
                    });
                    imageUrl = result.url;

                    // Delete old image from Cloudinary if it exists
                    if (oldImage) {
                        const publicId = oldImage.split("/").pop().split(".")[0];
                        await cloudinary.uploader.destroy(`commodities/${publicId}`);
                    }
                } catch (uploadError) {
                    console.error("Image upload error:", uploadError);
                    return responseReturn(res, 500, { error: "Image upload failed" });
                }
            }

            commodity.image = imageUrl;
            await commodity.save();

            return responseReturn(res, 200, {
                commodity,
                message: "Commodity image updated successfully",
            });
        } catch (error) {
            console.error("Server error:", error);
            return responseReturn(res, 500, { error: "Internal server error" });
        }
    });
}
  // Middleware to ensure the seller exists
checkSellerExistence = async (req, res, next) => {
  const seller = await Seller.findById(req.params.sellerId);
  if (!seller) {
    return res.status(404).json({ message: 'Seller not found' });
  }
  next();
};
add_commodity_seller_listing = async (req, res) => {
    try {
      const { sellerId } = req.params;
      let { commodityIds } = req.body; // commodityIds could be a string or a single value
  
      // If commodityIds is a string, split by commas to create an array of IDs
      if (typeof commodityIds === 'string') {
        commodityIds = commodityIds.split(',').map(id => id.trim());
      }
  
      // Validate commodities - check if all the provided commodityIds exist in the database
      const commodities = await commodityModel.find({ '_id': { $in: commodityIds } });
      if (commodities.length !== commodityIds.length) {
        return responseReturn(res, 400, { error: 'Some commodities not found' });
        // return res.status(400).json({ message: 'Some commodities not found' });
      }
  
      // Check if the seller exists
      const seller = await sellerModel.findById(sellerId);
      if (!seller) {
        return responseReturn(res, 404, { error: 'Seller not found' });
        // return res.status(404).json({ message: 'Seller not found' });
      }
  
      // Check if the seller already has a list of commodities
      let sellerCommoditiesList = await sellerCommoditiesModel.findOne({ sellerId });
      if (!sellerCommoditiesList) {
        // If no listing exists, create a new one
        sellerCommoditiesList = new sellerCommoditiesModel({ sellerId, commodities: [] });
      }
  
      // Add the commodities to the seller's list
      sellerCommoditiesList.commodities.push(...commodityIds.map(id => ({ commodityId: id })));
  
      // Save the updated seller commodities list
      await sellerCommoditiesList.save();
  
      res.status(200).json({ message: 'Commodities added to seller\'s list', sellerCommodities: sellerCommoditiesList });
    } catch (err) {
      res.status(500).json({ message: 'Error adding commodities to list', error: err.message });
    }
  };
delete_commodity = async (req, res) => {
    const { id } = req.params;
  
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return responseReturn(res, 400, { error: "Invalid Commodity ID" });
    }
  
    try {
      const commodity = await commodityModel.findById(id);
      if (!commodity) {
        return responseReturn(res, 404, { error: "Commodity not found" });
      }
  
      // Instead of deleting, update isAvailable to false
      await commodityModel.updateOne({ _id: id }, { isAvailable: false });
  
      return responseReturn(res, 200, { message: "Commodity marked as unavailable" });
    } catch (error) {
      console.error("Error updating commodity:", error);
      return responseReturn(res, 500, { error: "Internal server error" });
    }
  };
available_commodity = async (req, res) => {
    const { id } = req.params;

    console.log(req.params)
    console.log("ASDasdasdasd")

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
        return responseReturn(res, 400, { error: "Invalid Commodity ID" });
    }

    try {
        const commodity = await commodityModel.findById(id);
        if (!commodity) {
            return responseReturn(res, 404, { error: "Commodity not found" });
        }

        

        // Update isAvailable to true
        await commodityModel.updateOne({ _id: id }, { isAvailable: true });

        return responseReturn(res, 200, { message: "Commodity marked as available" });
    } catch (error) {
        console.error("Error updating commodity:", error);
        return responseReturn(res, 500, { error: "Internal server error" });
    }
};
Add_Commodity_to_Seller_listing = async (req, res) => {
    try {
      const { sellerId } = req.params;
      let { commodityIds } = req.params; // commodityIds could be a string or a single value
      console.log(sellerId);
      console.log(commodityIds);
  
      // If commodityIds is a string, split by commas to create an array of IDs
      if (typeof commodityIds === 'string') {
        commodityIds = commodityIds.split(',').map((id) => id.trim());
      }
  
      // Validate commodities - check if all the provided commodityIds exist in the database
      const commodities = await commodityModel.find({ '_id': { $in: commodityIds } });
      if (commodities.length !== commodityIds.length) {
        return res.status(400).json({ message: 'Some commodities not found' });
      }
  
      // Check if the seller exists
      const seller = await sellerModel.findById(sellerId);
      if (!seller) {
        return res.status(404).json({ message: 'Seller not found' });
      }
  
      // Check if the seller already has a list of commodities
      let sellerCommoditiesList = await sellerCommoditiesModel.findOne({ sellerId });
      if (!sellerCommoditiesList) {
        // If no listing exists, create a new one
        sellerCommoditiesList = new sellerCommoditiesModel({ sellerId, commodities: [] });
      }
  
      // Filter out commodities that are already in the seller's list
      const existingCommodityIds = sellerCommoditiesList.commodities.map((item) => item.commodityId.toString());
      const newCommodityIds = commodityIds.filter((id) => !existingCommodityIds.includes(id));
  
      if (newCommodityIds.length === 0) {
        return res.status(400).json({ error: 'Commodity Already Added' });
      }
  
      // Add only the new commodities to the seller's list
      sellerCommoditiesList.commodities.push(...newCommodityIds.map((id) => ({ commodityId: id })));
  
      // Save the updated seller commodities list
      await sellerCommoditiesList.save();

      return responseReturn(res, 200, {
        addedCommodities: newCommodityIds, 
        sellerCommodities: sellerCommoditiesList ,
        message: "Commodity added successfully",
      });
  
      res.status(200).json({ 
        message: 'New commodities added to seller\'s list', 
        addedCommodities: newCommodityIds, 
        sellerCommodities: sellerCommoditiesList 
      });


    } catch (err) {
      // res.status(500).json({ message: 'Error adding commodities to list', error: err.message });
      return responseReturn(res, 500, {
       error: 'Error adding commodities to list'
      });
    }
  };
  get_commodities_1 = async (req, res) => {
    console.log("Fetching commodities");

    const { page, searchValue, parPage } = req.query;
    const pageNum = parseInt(page) || 1; // Default to page 1 if not provided
    const limit = parseInt(parPage) || 10; // Default to 10 items per page if not provided
    const skipPage = limit * (pageNum - 1);

    try {
        // Build the query for searching commodities
        let query = {};
        if (searchValue) {
            query = {
                $or: [
                    { name: { $regex: searchValue, $options: "i" } }, // Partial match for 'name'
                    { $text: { $search: searchValue } }, // Full-text search
                ],
            };
        }

        // Fetch commodities without pagination
        let commodities = await CommodityModel.find(query).sort({ createdAt: -1 });

        // Move all isAvailable: false commodities to the end
        commodities = [
            ...commodities.filter((c) => c.isAvailable === true),
            ...commodities.filter((c) => c.isAvailable === false),
        ];

        // Apply pagination after sorting
        const paginatedCommodities = commodities.slice(skipPage, skipPage + limit);

        console.log("Commodities fetched:", paginatedCommodities);

        responseReturn(res, 200, { totalCommodities: commodities.length, commodities: paginatedCommodities });
    } catch (error) {
        console.error(error.message);
        responseReturn(res, 500, { message: "An error occurred while fetching commodities." });
    }
};
get_commodities_seller = async (req, res) => {
    console.log("Fetching commodities");

    const { page, searchValue, parPage, sellerId } = req.query;
    console.log(sellerId);
    const pageNum = parseInt(page) || 1; // Default to page 1 if not provided
    const limit = parseInt(parPage) || 10; // Default to 10 items per page if not provided
    const skipPage = limit * (pageNum - 1);

    try {
        // Fetch the seller's commodity list
        const sellerCommoditiesList = await sellerCommoditiesModel.findOne({ sellerId });
        const excludedCommodityIds = sellerCommoditiesList
            ? sellerCommoditiesList.commodities.map((item) => item.commodityId.toString())
            : [];

        // Build the query for searching commodities
        let query = {
            _id: { $nin: excludedCommodityIds }, // Exclude commodities already in the seller's list
            isAvailable: true, // Only include available commodities
        };

        if (searchValue) {
            query.$or = [
                { name: { $regex: searchValue, $options: "i" } }, // Partial match for 'name'
                { $text: { $search: searchValue } }, // Full-text search
            ];
        }

        // Fetch commodities with pagination and sorting
        const [commodities, totalCommodities] = await Promise.all([
            CommodityModel.find(query).skip(skipPage).limit(limit).sort({ createdAt: -1 }),
            CommodityModel.countDocuments(query),
        ]);

        console.log("Commodities fetched:", commodities);

        responseReturn(res, 200, { totalCommodities, commodities });
    } catch (error) {
        console.error(error.message);
        responseReturn(res, 500, { message: "An error occurred while fetching commodities." });
    }
};
Remove_Commodity_From_Seller_Listing = async (req, res) => {
    try {
      const { sellerId, commodityId } = req.params;
  
      // Validate seller existence
      const sellerCommoditiesList = await sellerCommoditiesModel.findOne({ sellerId });
      if (!sellerCommoditiesList) {
        return responseReturn(res, 404, { error: "Seller not found or has no commodities" });
      }
  
      // Check if the commodity exists in the seller's list
      const commodityIndex = sellerCommoditiesList.commodities.findIndex(
        (item) => item.commodityId.toString() === commodityId
      );
  
      if (commodityIndex === -1) {
        return responseReturn(res, 404, { error: "Commodity not found in the seller's list" });
      }
  
      // Remove the commodity from the list
      sellerCommoditiesList.commodities.splice(commodityIndex, 1);
  
      // Save the updated seller commodities list
      await sellerCommoditiesList.save();
  
      return responseReturn(res, 200, {
        message: "Commodity removed successfully",
        sellerCommodities: sellerCommoditiesList,
      });
    } catch (error) {
      console.error("Error removing commodity:", error.message);
      return responseReturn(res, 500, { error: "An error occurred while removing the commodity" });
    }
  };
Get_Seller_Commodities = async (req, res) => {
    console.log("Fetching seller commodities...");
    try {
        const { sellerId } = req.params;
        const { page, searchValue, parPage } = req.query;

        console.log("Seller ID:", sellerId);
        console.log("Search Value:", searchValue);
        console.log("Page:", page);
        console.log("Per Page:", parPage);

        // Validate seller
        const seller = await sellerModel.findById(sellerId);
        if (!seller) {
            return responseReturn(res, 404, {
                error: 'Seller not found',
            });
        }

        // Pagination setup
        const limit = parseInt(parPage) || 10; 
        const currentPage = parseInt(page) || 1; 
        const skip = (currentPage - 1) * limit;

        // Build search query
        let query = {};
        if (searchValue) {
            query = {
                $or: [
                    { name: { $regex: searchValue, $options: "i" } }, 
                    { description: { $regex: searchValue, $options: "i" } },
                ],
            };
        }

        // Retrieve seller's commodity list with populated commodity details
        const sellerCommoditiesList = await sellerCommoditiesModel
            .findOne({ sellerId: sellerId })
            .populate({
                path: 'commodities.commodityId',
                match: query,
            });

        if (!sellerCommoditiesList || sellerCommoditiesList.commodities.length === 0) {
            return responseReturn(res, 404, {
                error: 'No commodities found for this seller',
            });
        }

        // Filter out null commodities
        let filteredCommodities = sellerCommoditiesList.commodities
            .filter(item => item.commodityId !== null);

        // Sort: Available commodities first, unavailable ones last
        filteredCommodities.sort((a, b) => {
            return (b.commodityId.isAvailable ? 1 : 0) - (a.commodityId.isAvailable ? 1 : 0);
        });

        // Apply pagination
        const paginatedCommodities = filteredCommodities.slice(skip, skip + limit);

        // Send response
        return responseReturn(res, 200, {
            totalCommodities: filteredCommodities.length,
            commodities: paginatedCommodities.map(item => item.commodityId),
            currentPage: currentPage,
            totalPages: Math.ceil(filteredCommodities.length / limit),
        });

    } catch (err) {
        console.error(err);
        return responseReturn(res, 500, {
            error: 'Error retrieving seller commodities',
            details: err.message,
        });
    }
};
get_commodities = async (req, res) => { 
  console.log("Commodities---------------------1");
  console.log(req.query);

  const { page, searchValue, parPage, firstDay, lastDay } = req.query;
  console.log(req.query)
  const pageNum = parseInt(page);
  const limit = parseInt(parPage);
  const skipPage = limit * (pageNum - 1);

  // Convert firstDay and lastDay to Date objects
  const firstDayDate = new Date(firstDay);
  const lastDayDate = new Date(lastDay);

  // Check if the dates are valid
  if (isNaN(firstDayDate.getTime()) || isNaN(lastDayDate.getTime())) {
    return responseReturn(res, 400, { message: "Invalid date format" });
  }

  // Convert to ISO string format (UTC)
  const firstDayUTC = firstDayDate.toISOString();
  const lastDayUTC = lastDayDate.toISOString();

  const week = {
    firstDay: firstDayUTC,
    lastDay: lastDayUTC
  };

  console.log(week);

  try {
    // Parse the 'week' range (directly using the dates)
    let startDate, endDate;
    if (week) {
      startDate = new Date(week.firstDay);
      endDate = new Date(week.lastDay);
    }

    // Calculate the weekString using Luxon (for the first day of the week)
    const firstDayDateLuxon = DateTime.fromISO(week.firstDay);

    // Format month (e.g., "2025-February")
    const month = firstDayDateLuxon.toFormat('yyyy-MMMM');

    // Calculate the week number in the month (using firstDay)
    const startOfMonth = firstDayDateLuxon.startOf('month');  // Get the first day of the month
    const weekOfMonth = Math.floor(firstDayDateLuxon.diff(startOfMonth, 'days').days / 7) + 1;  // Week number within the month
    
    // Create the week string, e.g., "2025-February-Week1"
    const weekString = `${month}-Week${weekOfMonth}`;

    console.log("weekString:", weekString);

    // Fetch commodities with prices set within the week range (weekString)
    const commoditiesWithPrice = await AdminCommodityPriceModel.find({
      week: weekString,  // Find the commodity with price for the exact weekString
    }).distinct('commodity');  // Get distinct commodity IDs with prices for the week range

    console.log("commoditiesWithPrice:", commoditiesWithPrice);

    // Build the query for commodities
    let query = {};
    if (searchValue) {
      query = {
        $or: [
          { name: { $regex: searchValue, $options: "i" } }, // Partial match for 'name'
          { $text: { $search: searchValue } }, // Full-text search
        ],
      };
    }

    // Fetch commodities with pagination and sorting
    const [commodities, totalCommodities] = await Promise.all([
      CommodityModel.find(query).skip(skipPage).limit(limit).sort({ createdAt: -1 }),
      CommodityModel.countDocuments(query),
    ]);

    // Fetch all seller prices for the commodities in this week
    const sellerPrices = await SellerCommodityPriceModel.find({
      commodity: { $in: commodities.map(c => c._id) },
      week: weekString
    }).lean();

    // Group seller prices by commodity
    const sellerPriceMap = sellerPrices.reduce((acc, priceEntry) => {
      const commodityId = priceEntry.commodity.toString();
      if (!acc[commodityId]) acc[commodityId] = [];
      acc[commodityId].push(priceEntry.price);
      return acc;
    }, {});

    // Calculate min, max, and average seller prices per commodity
    const calculatePriceStats = (prices) => {
      if (!prices || prices.length === 0) return { min: null, max: null, avg: null };
      const min = Math.min(...prices);
      const max = Math.max(...prices);
      const avg = (prices.reduce((sum, p) => sum + p, 0) / prices.length).toFixed(2);
      return { min, max, avg };
    };

    // Include the 'done' variable and the associated AdminCommodityPrice in the response for each commodity
    const commoditiesWithDoneStatus = await Promise.all(commodities.map(async (commodity) => {
      const commodityObj = commodity.toObject(); // Convert to plain object

      // Check if the commodity exists in commoditiesWithPrice (i.e., if its _id is present)
      const commodityId = commodityObj._id.toString(); // Convert ObjectId to string for comparison
      commodityObj.done = commoditiesWithPrice.some(id => id.toString() === commodityId); // Compare as strings

      // Fetch the AdminCommodityPrice for this commodity within the week range
      const priceData = await AdminCommodityPriceModel.findOne({
        commodity: commodityObj._id,
        week: weekString
      });

      // Include price data (if it exists)
      if (priceData) {
        commodityObj.price = priceData.price;
        commodityObj.updatedBy = priceData.updatedBy;
      }

      // Fetch and calculate seller price statistics
      const sellerPricesForCommodity = sellerPriceMap[commodityId] || [];
      const priceStats = calculatePriceStats(sellerPricesForCommodity);

      commodityObj.sellerMinPrice = priceStats.min;
      commodityObj.sellerMaxPrice = priceStats.max;
      commodityObj.sellerAvgPrice = priceStats.avg;

      return commodityObj;
    }));

    console.log(commoditiesWithDoneStatus);
    responseReturn(res, 200, { totalCommodities, commodities: commoditiesWithDoneStatus });
  } catch (error) {
    console.error(error.message);
    responseReturn(res, 500, { message: "An error occurred while fetching commodities." });
  }
};
update_commodity = async (req, res) => {
    const { id } = req.params;
    const { name, description, price } = req.body;

    if (!id || !name || !description || !price) {
      return responseReturn(res, 400, { error: "Missing required fields" });
    }

    try {
      const commodity = await commodityModel.findById(id);
      if (!commodity) {
        return responseReturn(res, 404, { error: "Commodity not found" });
      }

      commodity.name = name;
      commodity.description = description;
      commodity.price = price;
      commodity.updatedBy = req.id; // Use req.id from authMiddleware

      await commodity.save();

      return responseReturn(res, 200, {
        message: "Commodity updated successfully",
        commodity,
      });
    } catch (error) {
      console.error("Error updating commodity:", error);
      return responseReturn(res, 500, { error: "Internal server error" });
    }
  };
add_commodity_price = async (req, res) => {
  const { commodityId, price, week } = req.body;

  if (!req.id || !req.role || !commodityId || !price || !week?.firstDay || !week?.lastDay) {
    return res.status(400).json({ error: "Required fields missing" });
  }

 if (isNaN(price) || price <= 0) {
    return res.status(400).json({ error: "Invalid price value" });
  }

  console.log(price)
  console.log("price")

  console.log(req.body)
  console.log("req.body")

  try {
    const firstDayDate = DateTime.fromISO(week.firstDay);
    const month = firstDayDate.toFormat("yyyy-MMMM");
    const startOfMonth = firstDayDate.startOf("month");
    const weekOfMonth = Math.floor(firstDayDate.diff(startOfMonth, "days").days / 7) + 1;
    const weekString = `${month}-Week${weekOfMonth}`;

    // Check if price already exists
    const existingPrice = await AdminCommodityPriceModel.findOne({ commodity: commodityId, week: weekString });
    if (existingPrice) {
      return res.status(409).json({ error: "Price for this week already exists" });
    }

    // Fetch commodity name
    const commodity = await CommodityModel.findById(commodityId).select("name");
    if (!commodity) {
      return res.status(404).json({ error: "Commodity not found" });
    }

    // Create new price entry
    const newPrice = await AdminCommodityPriceModel.create({
      commodity: commodityId,
      price: parseFloat(price),
      week: weekString,
      updatedBy: req.id,
    });

    // Fetch distinct user IDs who subscribed to this commodity
    const uniqueUserIds = await NotifModel.distinct("userId", { commodityId });

    // Initialize Socket.IO instance
    const io = getIO();

    // Track notifications sent
    let notificationsSent = 0;
    const notificationRecords = [];

    for (const userId of uniqueUserIds) {
      const socketId = getUserSocket(userId); // Fetch the user's socket

      // Notification payload
      const notificationData = {
        userId,
        commodityId,
        commodityName: commodity.name,
        commodityUnit: commodity.unit,
        price,
        week: weekString,
        message: `The price of ${commodity.name} has been updated.`,
        updatedBy: req.id,
        createdAt: new Date(),
      };

      // Store the notification in the database
      notificationRecords.push(notificationData);

      // Emit notification if the user is online
      if (socketId) {
        io.to(socketId).emit("price_update_notification", notificationData);
        console.log(`📢 Sent notification to user ${userId} (socket: ${socketId})`);
      } else {
        console.log(`⚠ User ${userId} has no active socket.`);
      }

      notificationsSent++;
    }

    // Bulk insert notifications into the database
    if (notificationRecords.length > 0) {
      await NotificationModel.insertMany(notificationRecords);
      console.log(`✅ Stored ${notificationsSent} notifications in the database.`);
    }

    return res.status(201).json({ message: "Commodity price added successfully01", newPrice });
  } catch (error) {
    console.error("Error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
edit_commodity_price = async (req, res) => {
  const { commodityId, price, week } = req.body;

  if (!req.id || !req.role || !commodityId || !price || !week?.firstDay || !week?.lastDay) {
    return res.status(400).json({ error: "Required fields missing" });
  }

  if (isNaN(price) || price <= 0) {
    return res.status(400).json({ error: "Invalid price value" });
  }

  try {
    const firstDayDate = DateTime.fromISO(week.firstDay);
    const month = firstDayDate.toFormat("yyyy-MMMM");
    const startOfMonth = firstDayDate.startOf("month");
    const weekOfMonth = Math.floor(firstDayDate.diff(startOfMonth, "days").days / 7) + 1;
    const weekString = `${month}-Week${weekOfMonth}`;

    // Check if price entry exists
    const existingPrice = await AdminCommodityPriceModel.findOne({ commodity: commodityId, week: weekString });
    if (!existingPrice) {
      return res.status(404).json({ error: "Price entry not found for the specified week" });
    }

    // Update price entry
    existingPrice.price = parseFloat(price);
    existingPrice.updatedBy = req.id;
    await existingPrice.save();

    // Fetch commodity details
    const commodity = await CommodityModel.findById(commodityId).select("name unit");
    if (!commodity) {
      return res.status(404).json({ error: "Commodity not found" });
    }

    // Fetch distinct user IDs who subscribed to this commodity
    const uniqueUserIds = await NotifModel.distinct("userId", { commodityId });

    // Initialize Socket.IO instance
    const io = getIO();

    // Track notifications sent
    let notificationsSent = 0;
    const notificationRecords = [];

    for (const userId of uniqueUserIds) {
      const socketId = getUserSocket(userId); // Fetch the user's socket

      // Notification payload
      const notificationData = {
        userId,
        commodityId,
        commodityName: commodity.name,
        commodityUnit: commodity.unit,
        price,
        week: weekString,
        message: `The price of ${commodity.name} has been updated.`,
        updatedBy: req.id,
        createdAt: new Date(),
      };

      // Store the notification in the database
      notificationRecords.push(notificationData);

      // Emit notification if the user is online
      if (socketId) {
        io.to(socketId).emit("price_update_notification", notificationData);
        console.log(`📢 Sent notification to user ${userId} (socket: ${socketId})`);
      } else {
        console.log(`⚠ User ${userId} has no active socket.`);
      }

      notificationsSent++;
    }

    // Bulk insert notifications into the database
    if (notificationRecords.length > 0) {
      await NotificationModel.insertMany(notificationRecords);
      console.log(`✅ Stored ${notificationsSent} notifications in the database.`);
    }

    return res.status(200).json({
      message: "Commodity price updated successfully",
      newPrice: existingPrice,
    });
  } catch (error) {
    console.error("[Error] Editing commodity price:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
// Utility function for sending notifications
sendPriceUpdateNotification = async (commodity, price, weekString, updatedBy) => {
  try {
    const uniqueUserIds = await NotifModel.distinct("userId", { commodityId: commodity._id });
    const io = getIO();
    const notificationRecords = [];

    for (const userId of uniqueUserIds) {
      const socketId = getUserSocket(userId);
      const notificationData = {
        userId,
        commodityId: commodity._id,
        commodityName: commodity.name,
        commodityUnit: commodity.unit,
        price,
        week: weekString,
        message: `The price of ${commodity.name} has been updated.`,
        updatedBy,
        createdAt: new Date(),
      };
      notificationRecords.push(notificationData);
      if (socketId) {
        io.to(socketId).emit("price_update_notification", notificationData);
      }
    }

    if (notificationRecords.length > 0) {
      await NotifModel.insertMany(notificationRecords);
    }
  } catch (error) {
    console.error("[Error] Sending notifications:", error);
  }
};

add_commodity_price = async (req, res) => {
    const { commodityId, price, week } = req.body;
  
    if (!req.id || !req.role || !commodityId || !price || !week?.firstDay || !week?.lastDay) {
      return res.status(400).json({ error: "Required fields missing" });
    }
     if (isNaN(price) || price <= 0) {
    return res.status(400).json({ error: "Invalid price value" });
  }
  
    try {
      const firstDayDate = DateTime.fromISO(week.firstDay);
      const month = firstDayDate.toFormat("yyyy-MMMM");
      const startOfMonth = firstDayDate.startOf("month");
      const weekOfMonth = Math.floor(firstDayDate.diff(startOfMonth, "days").days / 7) + 1;
      const weekString = `${month}-Week${weekOfMonth}`;
  
      // Check if price already exists
      const existingPrice = await AdminCommodityPriceModel.findOne({ commodity: commodityId, week: weekString });
      if (existingPrice) {
        return res.status(409).json({ error: "Price for this week already exists" });
      }
  
      // Fetch commodity name and unit
      const commodity = await CommodityModel.findById(commodityId).select("name unit");
      if (!commodity) {
        return res.status(404).json({ error: "Commodity not found" });
      }
  
      // Create new price entry
      const newPrice = await AdminCommodityPriceModel.create({
        commodity: commodityId,
        price: parseFloat(price),
        week: weekString,
        updatedBy: req.id,
      });
  
      // Fetch distinct user IDs who subscribed to this commodity
      const uniqueUserIds = await NotifModel.distinct("userId", { commodityId });
  
      // Initialize Socket.IO instance
      const io = getIO();
  
      // Track notifications sent
      let notificationsSent = 0;
      const notificationRecords = [];
  
      for (const userId of uniqueUserIds) {
        const socketId = getUserSocket(userId); // Fetch the user's socket
  
        // Notification payload
        const notificationData = {
          userId,
          commodityId,
          commodityName: commodity.name,
          commodityUnit: commodity.unit,
          price,
          week: weekString,
          message: `The price of ${commodity.name} (${commodity.unit}) has been updated.`,
          updatedBy: req.id,
          createdAt: new Date(),
        };
  
        // Store the notification in the database
        notificationRecords.push(notificationData);
  
        // Emit notification if the user is online
        if (socketId) {
          io.to(socketId).emit("price_update_notification", notificationData);
          console.log(`📢 Sent notification to user ${userId} (socket: ${socketId})`);
        } else {
          console.log(`⚠ User ${userId} has no active socket.`);
        }
  
        notificationsSent++;
      }
  
      // Bulk insert notifications into the database
      if (notificationRecords.length > 0) {
        await NotificationModel.insertMany(notificationRecords);
        console.log(`✅ Stored ${notificationsSent} notifications in the database.`);
      }
  
      return res.status(201).json({ message: "Commodity price added successfully02", newPrice });
    } catch (error) {
      console.error("Error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  };
  // Update Admin Commodity Price
  update_commodity_price = async (req, res) => {
    const { priceId } = req.params;
    const { price, week } = req.body;

    if (!price || !week) {
      return responseReturn(res, 400, { error: "Price and week are required" });
    }

    try {
      const priceData = await AdminCommodityPriceModel.findById(priceId);
      if (!priceData) {
        return responseReturn(res, 404, { error: "Price not found" });
      }

      priceData.price = price;
      priceData.week = week;
      priceData.updatedBy = req.id; // Admin ID from authenticated user

      await priceData.save();

      return responseReturn(res, 200, {
        message: "Commodity price updated successfully",
        priceData,
      });
    } catch (error) {
      console.error("Error:", error);
      return responseReturn(res, 500, { error: "Internal server error" });
    }
  };
  // Delete Admin Commodity Price
  delete_commodity_price = async (req, res) => {
    const { priceId } = req.params;

    if (!priceId) {
      return responseReturn(res, 400, { error: "Price ID must be provided" });
    }

    try {
      const priceData = await AdminCommodityPriceModel.findById(priceId);
      if (!priceData) {
        return responseReturn(res, 404, { error: "Price not found" });
      }

      await AdminCommodityPriceModel.deleteOne({ _id: priceData._id });

      return responseReturn(res, 200, {
        message: "Commodity price deleted successfully",
      });
    } catch (error) {
      console.error("Error:", error);
      return responseReturn(res, 500, { error: "Internal server error" });
    }
  };
  get_commodity_data = async (req, res) => {
    console.log("Fetching data...");
    try {
        const { id } = req.params;
        const { month, year: queryYear, sortBy, sortOrder } = req.query;

        // Use the provided year or default to the current year if not provided
        const currentYear = new Date().getFullYear();
        const year = queryYear || currentYear;

        // Validate ID
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: 'Invalid commodity ID' });
        }

        // Fetch commodity and price data
        const commodity = await CommodityModel.findById(id);
        if (!commodity) {
            return res.status(404).json({ message: 'Commodity not found' });
        }

        // Filter by week value for the specified year or month
        const weekFilter = { week: { $regex: new RegExp(`^${year}`) } };
        if (month) {
            const monthMap = {
                "01": "January", "02": "February", "03": "March", "04": "April",
                "05": "May", "06": "June", "07": "July", "08": "August",
                "09": "September", "10": "October", "11": "November", "12": "December"
            };
            const monthName = monthMap[month];
            weekFilter.week.$regex = new RegExp(`^${year}-${monthName}`);
        }

        // Fetch all price data to determine unique years
        const allPriceData = await AdminCommodityPriceModel.find({ commodity: id });
        
        if (!allPriceData.length) {
            return res.status(404).json({ message: 'No price data found for the commodity' });
        }

        // Extract unique years from all week values
        const uniqueYears = [...new Set(allPriceData.map(item => item.week.split('-')[0]))];

        // Fetch price data based on week filter, sorting, and commodity ID for the specified year
        const priceData = await AdminCommodityPriceModel.find({ commodity: id, ...weekFilter }).sort({
            [sortBy || 'week']: sortOrder === 'desc' ? -1 : 1, // Default sort by week, ascending
        });

        if (!priceData.length) {
            return res.status(404).json({ message: 'No price data found for the commodity' });
        }

        // Prepare chart data (for the chart itself)
        const chartData = priceData.map(item => {
            // Extract the week (e.g., "2025-February-Week1")
            const weekInfo = item.week.split('-');  // ["2025", "February", "Week1"]
            const year = weekInfo[0];  // Extract year from "2025"
            const monthName = weekInfo[1];  // Extract month name, e.g., "February"
            const weekNumber = weekInfo[2].slice(4); // Extract "1" from "Week1"
            const formattedWeek = `W${String(weekNumber).padStart(2, '0')}`; // Format "Week1" to "W01"

            // Map month name to month number (January = 01, February = 02, etc.)
            const monthMap = {
                January: '01',
                February: '02',
                March: '03',
                April: '04',
                May: '05',
                June: '06',
                July: '07',
                August: '08',
                September: '09',
                October: '10',
                November: '11',
                December: '12',
            };
            const month = monthMap[monthName] || '01'; // Default to '01' if the month is not found

            // Construct label as YYYY-MM-Wxx (e.g., 2025-02-W01)
            const label = `${year}-${month}-${formattedWeek}`;
            return {
                label, // formatted week label with year and correct month
                value: item.price, // Price value
            };
        });

        // Fetch price data based on week filter, sorting, and commodity ID
        const priceData1 = await AdminCommodityPriceModel.find({ commodity: id, ...weekFilter }).sort({
            [sortBy || 'week']: sortOrder === 'desc' ? -1 : 1, // Default sort by week, ascending
        });

        if (!priceData1.length) {
            return res.status(404).json({ message: 'No price data found for the commodity' });
        }

        // Get the last 6 items based on the 'week' value
        const latestPriceData = priceData1
            .sort((a, b) => {
                // Parse week into components: year, month, and week number
                const parseWeek = (week) => {
                    const [year, month, weekNumber] = week.split("-");
                    return {
                        year: parseInt(year), // Convert year to integer
                        month: new Date(`${month} 1, 2000`).getMonth() + 1, // Convert month to integer
                        weekNumber: parseInt(weekNumber.replace('Week', '')), // Remove "Week" and convert to integer
                    };
                };

                const weekA = parseWeek(a.week);
                const weekB = parseWeek(b.week);

                // Sort by year, month, then week number in ascending order
                if (weekA.year !== weekB.year) return weekA.year - weekB.year;
                if (weekA.month !== weekB.month) return weekA.month - weekB.month;
                return weekA.weekNumber - weekB.weekNumber;
            })
            .slice(0, -6); // Take the last 6 items after sorting

        // Calculate fluctuation for all data, not just the last 6
        const fluctuationData = priceData.map((item, index, array) => {
            const previousPrice = index > 0 ? array[index - 1].price : null;
            const fluctuation = previousPrice !== null ? item.price - previousPrice : 0;
            const change = fluctuation > 0 ? `+${fluctuation}` : `${fluctuation}`;

            return {
                commodity: commodity.name, // Name of the commodity
                price: item.price, // Price for the week
                change, // Fluctuation value
                updatedAt: item.week, // Use the week value as the updated time
                unit: commodity.unit, // Unit of the commodity (from the commodity model)
            };
        });



         // Fetch all price data to determine unique years
         const commodityData = await commodityModel.findById(id);

        // Return chart data, fluctuation data, and years
        return res.status(200).json({
            chartData,  // Send chart data for the chart
            fluctuationData, // Send fluctuation data for the table
            years: uniqueYears, // Send array of unique years from the week values
            commodity : commodityData
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

Get_All_Commodities_Details = async (req, res) => {
  console.log("Fetching Commodities for Seller...");
  const { sellerId, page, searchValue, parPage, firstDay, lastDay } = req.query;

  const pageNum = parseInt(page) || 1;
  const limit = parseInt(parPage) || 10;
  const skipPage = limit * (pageNum - 1);

  try {
    // Validate sellerId
    if (!sellerId) {
      return res.status(400).json({ message: "Seller ID is required" });
    }

    // Fetch seller's commodities
    const sellerCommodities = await se.findOne({ sellerId }).populate({
      path: "commodities.commodityId",
      select: "-__v -createdAt -updatedAt", // Exclude unwanted fields
    });

    if (!sellerCommodities || !sellerCommodities.commodities.length) {
      return res.status(404).json({ message: "No commodities found for this seller." });
    }

    // Convert dates to ISO strings
    const firstDayDate = new Date(firstDay);
    const lastDayDate = new Date(lastDay);
    if (isNaN(firstDayDate.getTime()) || isNaN(lastDayDate.getTime())) {
      return res.status(400).json({ message: "Invalid date format" });
    }
    const firstDayUTC = firstDayDate.toISOString();
    const lastDayUTC = lastDayDate.toISOString();

    const week = { firstDay: firstDayUTC, lastDay: lastDayUTC };
    const firstDayLuxon = DateTime.fromISO(week.firstDay);

    const month = firstDayLuxon.toFormat("yyyy-MMMM");
    const startOfMonth = firstDayLuxon.startOf("month");
    const weekOfMonth = Math.floor(firstDayLuxon.diff(startOfMonth, "days").days / 7) + 1;
    const weekString = `${month}-Week${weekOfMonth}`;

    console.log("Week String:", weekString);

    // Get all commodity IDs linked to the seller
    const allCommodityIds = sellerCommodities.commodities.map((item) => item.commodityId._id);

    // Build search and filter query
    let query = { _id: { $in: allCommodityIds } };
    if (searchValue) {
      query.$or = [
        { name: { $regex: searchValue, $options: "i" } }, // Partial match for 'name'
        { $text: { $search: searchValue } }, // Full-text search
      ];
    }

    // Fetch paginated commodities
    const [commodities, totalCommodities] = await Promise.all([
      Commodity.find(query).skip(skipPage).limit(limit).sort({ createdAt: -1 }),
      Commodity.countDocuments(query),
    ]);

    // Include 'done' status and price data
    const commoditiesWithDetails = await Promise.all(
      commodities.map(async (commodity) => {
        const commodityObj = commodity.toObject();

        // Check if the commodity has price data for the week range
        const priceData = await SellerCommodityPrice.findOne({
          commodity: commodityObj._id,
          week: weekString,
        });

        commodityObj.done = !!priceData; // Done if price data exists
        if (priceData) {
          commodityObj.price = priceData.price;
          commodityObj.updatedBy = priceData.updatedBy;
        }

        return commodityObj;
      })
    );

    res.status(200).json({ totalCommodities, commodities: commoditiesWithDetails });
  } catch (error) {
    console.error("Error fetching commodities:", error.message);
    res.status(500).json({ message: "An error occurred while fetching commodities." });
  }
};

get_seller_added_commodities = async (req, res) => {
  console.log("Commodities---------------------1");
  console.log(req.query);

  const { page, searchValue, parPage, firstDay, lastDay, sellerId } = req.query; // Receive sellerId
  console.log(req.query);
  const pageNum = parseInt(page);
  const limit = parseInt(parPage);
  const skipPage = limit * (pageNum - 1);

  // Convert firstDay and lastDay to Date objects
  const firstDayDate = new Date(firstDay);
  const lastDayDate = new Date(lastDay);

  // Check if the dates are valid
  if (isNaN(firstDayDate.getTime()) || isNaN(lastDayDate.getTime())) {
      return responseReturn(res, 400, { message: "Invalid date format" });
  }

  // Convert to ISO string format (UTC)
  const firstDayUTC = firstDayDate.toISOString();
  const lastDayUTC = lastDayDate.toISOString();

  const week = {
      firstDay: firstDayUTC,
      lastDay: lastDayUTC
  };

  console.log(week);

  try {
      // Parse the 'week' range (directly using the dates)
      let startDate, endDate;
      if (week) {
          startDate = new Date(week.firstDay);
          endDate = new Date(week.lastDay);
      }

      // Calculate the weekString using Luxon (for the first day of the week)
      const firstDayDateLuxon = DateTime.fromISO(week.firstDay);

      // Format month (e.g., "2025-February")
      const month = firstDayDateLuxon.toFormat('yyyy-MMMM');

      // Calculate the week number in the month (using firstDay)
      const startOfMonth = firstDayDateLuxon.startOf('month');  // Get the first day of the month
      const weekOfMonth = Math.floor(firstDayDateLuxon.diff(startOfMonth, 'days').days / 7) + 1;  // Week number within the month

      // Create the week string, e.g., "2025-February-Week1"
      const weekString = `${month}-Week${weekOfMonth}`;

      console.log("weekString:", weekString);

      // Fetch distinct commodities where this seller has updated the price
      const commoditiesWithPrice = await sellerCommodityPriceModel.find({
          week: weekString,
          updatedBy: sellerId // Ensure only prices updated by this seller
      }).distinct('commodity');

      console.log("commoditiesWithPrice:", commoditiesWithPrice);

      // Build the query for seller commodities
      let query = { sellerId: sellerId }; // Filter by sellerId
      if (searchValue) {
          query.$or = [
              { name: { $regex: searchValue, $options: "i" } }, // Partial match for 'name'
              { $text: { $search: searchValue } }, // Full-text search
          ];
      }

      // Fetch seller commodities
      const sellerCommodities = await sellerCommoditiesModel.findOne(query)
          .populate('commodities.commodityId')
          .lean();

      if (!sellerCommodities) {
          return responseReturn(res, 404, { message: "No commodities found for the given seller." });
      }

      // Fetch commodities with pagination and sorting
      const [commodities, totalCommodities] = await Promise.all([
          CommodityModel.find({ _id: { $in: sellerCommodities.commodities.map(c => c.commodityId) } })
              .skip(skipPage)
              .limit(limit)
              .sort({ createdAt: -1 }),
          CommodityModel.countDocuments({ _id: { $in: sellerCommodities.commodities.map(c => c.commodityId) } })
      ]);

      // Include the 'done' variable, latest prices, and current week price
      const commoditiesWithPrices = await Promise.all(commodities.map(async (commodity) => {
          const commodityObj = commodity.toObject(); // Convert to plain object

          // Check if the commodity exists in commoditiesWithPrice (i.e., if its _id is present)
          const commodityId = commodityObj._id.toString(); // Convert ObjectId to string for comparison
          commodityObj.done = commoditiesWithPrice.some(id => id.toString() === commodityId); // Compare as strings

          // Fetch the latest 3 prices added by this seller for this commodity
          const priceData = await sellerCommodityPriceModel.find({
              commodity: commodityObj._id,
              updatedBy: sellerId // Ensure only the seller's prices are fetched
          })
          .sort({ week: -1 }) // Get the latest first
          .limit(3)
          .select("price week createdAt");

          // Include price data (if available)
          commodityObj.prices = priceData.length ? priceData : [];

          // Fetch the price of this commodity for the requested `weekString`
          const currentWeekPriceData = await sellerCommodityPriceModel.findOne({
              commodity: commodityObj._id,
              updatedBy: sellerId,
              week: weekString
          }).select("price");

          // Add the `currentWeekPrice` field (null if no price exists)
          commodityObj.currentWeekPrice = currentWeekPriceData ? currentWeekPriceData.price : null;

          return commodityObj;
      }));


      console.log(commoditiesWithPrices)
      responseReturn(res, 200, { totalCommodities, commodities: commoditiesWithPrices });
  } catch (error) {
      console.error(error.message);
      responseReturn(res, 500, { message: "An error occurred while fetching commodities." });
  }
};



// get_seller_added_commodities = async (req, res) => {
//   console.log("Commodities---------------------1");
//   console.log(req.query);

//   const { page, searchValue, parPage, firstDay, lastDay, sellerId } = req.query; // Receive sellerId
//   console.log(req.query);
//   const pageNum = parseInt(page);
//   const limit = parseInt(parPage);
//   const skipPage = limit * (pageNum - 1);

//   // Convert firstDay and lastDay to Date objects
//   const firstDayDate = new Date(firstDay);
//   const lastDayDate = new Date(lastDay);

//   // Check if the dates are valid
//   if (isNaN(firstDayDate.getTime()) || isNaN(lastDayDate.getTime())) {
//       return responseReturn(res, 400, { message: "Invalid date format" });
//   }

//   // Convert to ISO string format (UTC)
//   const firstDayUTC = firstDayDate.toISOString();
//   const lastDayUTC = lastDayDate.toISOString();

//   const week = {
//       firstDay: firstDayUTC,
//       lastDay: lastDayUTC
//   };

//   console.log(week);

//   try {
//       // Parse the 'week' range (directly using the dates)
//       let startDate, endDate;
//       if (week) {
//           startDate = new Date(week.firstDay);
//           endDate = new Date(week.lastDay);
//       }

//       // Calculate the weekString using Luxon (for the first day of the week)
//       const firstDayDateLuxon = DateTime.fromISO(week.firstDay);

//       // Format month (e.g., "2025-February")
//       const month = firstDayDateLuxon.toFormat('yyyy-MMMM');

//       // Calculate the week number in the month (using firstDay)
//       const startOfMonth = firstDayDateLuxon.startOf('month');  // Get the first day of the month
//       const weekOfMonth = Math.floor(firstDayDateLuxon.diff(startOfMonth, 'days').days / 7) + 1;  // Week number within the month

//       // Create the week string, e.g., "2025-February-Week1"
//       const weekString = `${month}-Week${weekOfMonth}`;

//       console.log("weekString:", weekString);

//       // Fetch distinct commodities where this seller has updated the price
//       const commoditiesWithPrice = await sellerCommodityPriceModel.find({
//           week: weekString,
//           updatedBy: sellerId // Ensure only prices updated by this seller
//       }).distinct('commodity');

//       console.log("commoditiesWithPrice:", commoditiesWithPrice);

//       // Build the query for seller commodities
//       let query = { sellerId: sellerId }; // Filter by sellerId
//       if (searchValue) {
//           query.$or = [
//               { name: { $regex: searchValue, $options: "i" } }, // Partial match for 'name'
//               { $text: { $search: searchValue } }, // Full-text search
//           ];
//       }

//       // Fetch seller commodities
//       const sellerCommodities = await sellerCommoditiesModel.findOne(query)
//           .populate('commodities.commodityId')
//           .lean();

//       if (!sellerCommodities) {
//           return responseReturn(res, 404, { message: "No commodities found for the given seller." });
//       }

//       // Fetch commodities with pagination and sorting
//       const [commodities, totalCommodities] = await Promise.all([
//           CommodityModel.find({ _id: { $in: sellerCommodities.commodities.map(c => c.commodityId) } })
//               .skip(skipPage)
//               .limit(limit)
//               .sort({ createdAt: -1 }),
//           CommodityModel.countDocuments({ _id: { $in: sellerCommodities.commodities.map(c => c.commodityId) } })
//       ]);

//       // Include the 'done' variable and the associated seller's latest prices
//       const commoditiesWithPrices = await Promise.all(commodities.map(async (commodity) => {
//           const commodityObj = commodity.toObject(); // Convert to plain object

//           // Check if the commodity exists in commoditiesWithPrice (i.e., if its _id is present)
//           const commodityId = commodityObj._id.toString(); // Convert ObjectId to string for comparison
//           commodityObj.done = commoditiesWithPrice.some(id => id.toString() === commodityId); // Compare as strings

//           // Fetch the latest 3 prices added by this seller for this commodity
//           const priceData = await sellerCommodityPriceModel.find({
//               commodity: commodityObj._id,
//               updatedBy: sellerId // Ensure only the seller's prices are fetched
//           })
//           .sort({ week: -1 }) // Get the latest first
//           .limit(3)
//           .select("price week createdAt");

//           // Include price data (if available)
//           commodityObj.prices = priceData.length ? priceData : [];

//           return commodityObj;
//       }));

//       console.log(commoditiesWithPrices)

//       responseReturn(res, 200, { totalCommodities, commodities: commoditiesWithPrices });
//   } catch (error) {
//       console.error(error.message);
//       responseReturn(res, 500, { message: "An error occurred while fetching commodities." });
//   }
// };






add_commodity_price_seller = async (req, res) => {
  try {
    const { commodityId, price, week } = req.body;

    console.log("ADD SELLER PRICE:", req.body);

    // Validate required fields
    if (!req.id || !req.role || !commodityId || !price || !week?.firstDay || !week?.lastDay) {
      return res.status(400).json({ error: "Required fields missing" });
    }
    if (price <= 0) {
      return res.status(400).json({ error: "Price Cant Be 0" });
    }

    // Format the week string
    const firstDayDate = DateTime.fromISO(week.firstDay);
    const month = firstDayDate.toFormat("yyyy-MMMM");
    const startOfMonth = firstDayDate.startOf("month");
    const weekOfMonth = Math.floor(firstDayDate.diff(startOfMonth, "days").days / 7) + 1;
    const weekString = `${month}-Week${weekOfMonth}`;

    // Check if the price for this week already exists
    const existingPrice = await sellerCommodityPriceModel.findOne({
      commodity: commodityId,
      week: weekString,
      updatedBy: req.id,
    });

    if (existingPrice) {
      return res.status(409).json({ error: "Price for this week already exists" });
    }

    // Fetch commodity details
    const commodity = await commodityModel.findOne({ _id: commodityId });
    if (!commodity) {
      return res.status(404).json({ error: "Commodity not found" });
    }

    // Fetch seller details
    const seller = await sellerModel.findOne({ _id: req.id });
    if (!seller) {
      return res.status(404).json({ error: "Seller not found" });
    }

    console.log("COMMODITY:", commodity);
    console.log("SELLER:", seller);

    // Create new commodity price entry
    const newPrice = await sellerCommodityPriceModel.create({
      commodity: commodityId,
      price: parseFloat(price),
      week: weekString,
      updatedBy: req.id,
    });

    // Fetch users following the seller
    const followers = await userSellerNotifModel.find({ sellerId: req.id }).distinct("userId");

    // Initialize Socket.IO
    const io = getIO();
    let notificationsSent = 0;
    const notificationRecords = [];

    for (const userId of followers) {
      const socketId = getUserSocket(userId);

      // Notification payload
      const notificationData = {
        userId,
        commodityId,
        commodityName: `${seller.name} - ${commodity.name}`,
        commodityUnit: commodity.unit,
        price,
        week: weekString,
        message: `The price of ${commodity.name} has been updated by ${seller.name}.`,
        updatedBy: req.id,
        createdAt: new Date(),
      };

      // Store notification for offline users
      notificationRecords.push(notificationData);

      // Emit notification if the user is online
      if (socketId) {
        io.to(socketId).emit("seller_price_update", notificationData);
        console.log(`📢 Sent notification to user ${userId} (socket: ${socketId})`);
      } else {
        console.log(`⚠ User ${userId} has no active socket.`);
      }

      notificationsSent++;
    }

    // Bulk insert notifications into the database
    if (notificationRecords.length > 0) {
      await NotificationModel.insertMany(notificationRecords);
      console.log(`✅ Stored ${notificationsSent} notifications in the database.`);
    }

    return res.status(201).json({ message: "Commodity price added successfully", newPrice });

  } catch (error) {
    console.error("⚠ Error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};



edit_commodity_price_seller = async (req, res) => {
  try {
    const { commodityId, price, week } = req.body;

    console.log("EDIT SELLER PRICE:", req.body);

    // Validate required fields
    if (!req.id || !req.role || !commodityId || !price || !week?.firstDay || !week?.lastDay) {
      return res.status(400).json({ error: "Required fields missing" });
    }
     if (price <= 0) {
      return res.status(400).json({ error: "Price Cant Be 0" });
    }

    // Format the week string
    const firstDayDate = DateTime.fromISO(week.firstDay);
    const month = firstDayDate.toFormat("yyyy-MMMM");
    const startOfMonth = firstDayDate.startOf("month");
    const weekOfMonth = Math.floor(firstDayDate.diff(startOfMonth, "days").days / 7) + 1;
    const weekString = `${month}-Week${weekOfMonth}`;

    // Find the existing price entry
    const existingPrice = await sellerCommodityPriceModel.findOne({
      commodity: commodityId,
      week: weekString,
      updatedBy: req.id,
    });

    if (!existingPrice) {
      return res.status(404).json({ error: "Price entry not found for this week" });
    }

    // Fetch commodity details
    const commodity = await commodityModel.findOne({ _id: commodityId });
    if (!commodity) {
      return res.status(404).json({ error: "Commodity not found" });
    }

    // Fetch seller details
    const seller = await sellerModel.findOne({ _id: req.id });
    if (!seller) {
      return res.status(404).json({ error: "Seller not found" });
    }

    console.log("COMMODITY:", commodity);
    console.log("SELLER:", seller);

    // Update the price
    existingPrice.price = parseFloat(price);
    await existingPrice.save();

    // Fetch users following the seller
    const followers = await userSellerNotifModel.find({ sellerId: req.id }).distinct("userId");

    // Initialize Socket.IO
    const io = getIO();
    let notificationsSent = 0;
    const notificationRecords = [];

    for (const userId of followers) {
      const socketId = getUserSocket(userId);

      // Notification payload
      const notificationData = {
        userId,
        sellerId: req.id,
        commodityId,
        commodityName: `${seller.name} - ${commodity.name}`,
        commodityUnit: commodity.unit,
        price,
        week: weekString,
        message: `The price of ${commodity.name} has been updated by ${seller.name}.`,
        updatedBy: req.id,
        createdAt: new Date(),
      };

      // Store notification for offline users
      notificationRecords.push(notificationData);

      // Emit notification if the user is online
      if (socketId) {
        io.to(socketId).emit("seller_price_update", notificationData);
        console.log(`📢 Sent notification to user ${userId} (socket: ${socketId})`);
      } else {
        console.log(`⚠ User ${userId} has no active socket.`);
      }

      notificationsSent++;
    }

    // Bulk insert notifications into the database
    if (notificationRecords.length > 0) {
      await NotificationModel.insertMany(notificationRecords);
      console.log(`✅ Stored ${notificationsSent} notifications in the database.`);
    }

    return res.status(200).json({ message: "Commodity price updated successfully", updatedPrice: existingPrice });

  } catch (error) {
    console.error("⚠ Error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};



  get_commodity_data_seller = async (req, res) => {
    console.log("Fetching data......SELLER KANI?");
    try {
        const { id } = req.params;
        const { month, year: queryYear, sortBy, sortOrder } = req.query;
        console.log(req.params)
        console.log(req.query)

        // Validate ID
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: 'Invalid commodity ID' });
        }

        // Fetch commodity and price data
        const commodity = await CommodityModel.findById(id);
        if (!commodity) {
            return res.status(404).json({ message: 'Commodity not found' });
        }

        let weekFilter = {};

        if (queryYear !== 'all') {
            const currentYear = new Date().getFullYear();
            const year = queryYear || currentYear;
            weekFilter.week = { $regex: new RegExp(`^${year}`) };
            if (month) {
                const monthMap = {
                    "01": "January", "02": "February", "03": "March", "04": "April",
                    "05": "May", "06": "June", "07": "July", "08": "August",
                    "09": "September", "10": "October", "11": "November", "12": "December"
                };
                const monthName = monthMap[month];
                weekFilter.week.$regex = new RegExp(`^${year}-${monthName}`);
            }
        }

        // Fetch all price data to determine unique years
        const allPriceData = await sellerCommodityPriceModel.find({ commodity: id });
        
        if (!allPriceData.length) {
            return res.status(404).json({ message: 'No price data found for the commodity' });
        }

        // Extract unique years from all week values
        const uniqueYears = [...new Set(allPriceData.map(item => item.week.split('-')[0]))];

        // Fetch price data based on week filter, sorting, and commodity ID
        const priceData = await sellerCommodityPriceModel.find({ commodity: id, ...weekFilter }).sort({
            [sortBy || 'week']: sortOrder === 'desc' ? -1 : 1, // Default sort by week, ascending
        });

        if (!priceData.length) {
            return res.status(404).json({ message: 'No price data found for the commodity' });
        }

        // Prepare chart data (for the chart itself)
        const chartData = priceData.map(item => {
            // Extract the week (e.g., "2025-February-Week1")
            const weekInfo = item.week.split('-');  // ["2025", "February", "Week1"]
            const year = weekInfo[0];  // Extract year from "2025"
            const monthName = weekInfo[1];  // Extract month name, e.g., "February"
            const weekNumber = weekInfo[2].slice(4); // Extract "1" from "Week1"
            const formattedWeek = `W${String(weekNumber).padStart(2, '0')}`; // Format "Week1" to "W01"

            // Map month name to month number (January = 01, February = 02, etc.)
            const monthMap = {
                January: '01',
                February: '02',
                March: '03',
                April: '04',
                May: '05',
                June: '06',
                July: '07',
                August: '08',
                September: '09',
                October: '10',
                November: '11',
                December: '12',
            };
            const month = monthMap[monthName] || '01'; // Default to '01' if the month is not found

            // Construct label as YYYY-MM-Wxx (e.g., 2025-02-W01)
            const label = `${year}-${month}-${formattedWeek}`;
            return {
                label, // formatted week label with year and correct month
                value: item.price, // Price value
            };
        });

        // Fetch price data based on week filter, sorting, and commodity ID
        const priceData1 = await sellerCommodityPriceModel.find({ commodity: id, ...weekFilter }).sort({
            [sortBy || 'week']: sortOrder === 'desc' ? -1 : 1, // Default sort by week, ascending
        });

        if (!priceData1.length) {
            return res.status(404).json({ message: 'No price data found for the commodity' });
        }

        // Get the last 6 items based on the 'week' value
        const latestPriceData = priceData1
            .sort((a, b) => {
                // Parse week into components: year, month, and week number
                const parseWeek = (week) => {
                    const [year, month, weekNumber] = week.split("-");
                    return {
                        year: parseInt(year), // Convert year to integer
                        month: new Date(`${month} 1, 2000`).getMonth() + 1, // Convert month to integer
                        weekNumber: parseInt(weekNumber.replace('Week', '')), // Remove "Week" and convert to integer
                    };
                };

                const weekA = parseWeek(a.week);
                const weekB = parseWeek(b.week);

                // Sort by year, month, then week number in ascending order
                if (weekA.year !== weekB.year) return weekA.year - weekB.year;
                if (weekA.month !== weekB.month) return weekA.month - weekB.month;
                return weekA.weekNumber - weekB.weekNumber;
            })
            .slice(0, -6); // Take the last 6 items after sorting

        // Calculate fluctuation for all data, not just the last 6
        const fluctuationData = priceData.map((item, index, array) => {
            const previousPrice = index > 0 ? array[index - 1].price : null;
            const fluctuation = previousPrice !== null ? item.price - previousPrice : 0;
            const change = fluctuation > 0 ? `+${fluctuation}` : `${fluctuation}`;

            return {
                commodity: commodity.name, // Name of the commodity
                price: item.price, // Price for the week
                change, // Fluctuation value
                updatedAt: item.week, // Use the week value as the updated time
                unit: commodity.unit, // Unit of the commodity (from the commodity model)
            };
        });

        console.log("fluctuationData")
        console.log(fluctuationData)

        // Return chart data, fluctuation data, and years
        return res.status(200).json({
            chartData,  // Send chart data for the chart
            fluctuationData, // Send fluctuation data for the table
            years: uniqueYears // Send array of unique years from the week values
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};


get_average_commodity_prices = async (req, res) => {
    console.log("AHHHH YAWAA");

    try {
        const { week,sort } = req.params;
        // const {  } = req.query; // Get sort option from query string

        if (!week) {
            return res.status(400).json({ error: "Missing required parameter: week." });
        }

        console.log(`Calculating average prices for all commodities for week: ${week}, sort: ${sort}`);

        // Determine sort order
        let sortStage = {};
        if (sort === 'asc') {
            sortStage = { averagePrice: 1 };
        } else if (sort === 'desc') {
            sortStage = { averagePrice: -1 };
        }

        // Aggregation pipeline
        const pipeline = [
            { $match: { week: week } },
            {
                $group: {
                    _id: "$commodity",
                    averagePrice: { $avg: "$price" }
                }
            },
            {
                $lookup: {
                    from: "commodities",
                    localField: "_id",
                    foreignField: "_id",
                    as: "commodityInfo"
                }
            },
            { $unwind: "$commodityInfo" },
            {
                $project: {
                    commodity: "$commodityInfo.name",
                    unit: "$commodityInfo.unit",
                    averagePrice: 1
                }
            }
        ];

        // Add sort stage if applicable
        if (Object.keys(sortStage).length) {
            pipeline.push({ $sort: sortStage });
        }

        const averagePrices = await SellerCommodityPriceModel.aggregate(pipeline);

        if (!averagePrices.length) {
            return res.status(404).json({ message: "No price data found for the given week." });
        }
        console.log( averagePrices)

        return responseReturn(res, 200, { averagePrices });

    } catch (error) {
        console.error("Error calculating average prices:", error);
        return res.status(500).json({ error: "Internal server error." });
    }
};

get_commodity_seller_prices = async (req, res) => {
    try {
        const { commodityId, week, sort } = req.params;

        // Validate input parameters
        if (!commodityId || !week) {
            return res.status(400).json({ error: "Missing required parameters: commodityId or week." });
        }

        console.log(`Fetching data for commodity: ${commodityId}, week: ${week}, sort: ${sort}`);

        // Validate commodityId format
        if (!mongoose.Types.ObjectId.isValid(commodityId)) {
            return res.status(400).json({ error1: "Invalid commodityId format." });
        }

        // Fetch seller prices with detailed seller and commodity information
        const sellerPrices = await SellerCommodityPriceModel.find({
            commodity: new mongoose.Types.ObjectId(commodityId),
            week: week
        })
        .sort({ price: sort === 'desc' ? -1 : 1 }) // apply sorting
        .populate({
            path: "updatedBy",
            select: "firstName middleName lastName email phoneNumber profileImage associationName rating status associationloc_name"
        })
        .populate({
            path: "commodity",
            select: "name description category unit image prices",
            populate: {
                path: "prices",
                select: "price createdAt -_id",
            }
        })
        .select("price updatedBy commodity -_id")
        .lean()
        .exec();

        if (!sellerPrices.length) {
            return res.status(404).json({ message1: "No seller prices found for the given commodity and week." });
        }

        const commodityData = sellerPrices[0]?.commodity
            ? {
                id: sellerPrices[0].commodity._id,
                name: sellerPrices[0].commodity.name,
                description: sellerPrices[0].commodity.description,
                category: sellerPrices[0].commodity.category,
                unit: sellerPrices[0].commodity.unit,
                image: sellerPrices[0].commodity.image,
                latestPrices: sellerPrices[0].commodity.prices || [],
            }
            : null;

        const totalPrices = sellerPrices.reduce((sum, item) => sum + item.price, 0);
        const averagePrice = totalPrices / sellerPrices.length;

        const sellers = sellerPrices.map(item => ({
            seller: {
                id: item.updatedBy?._id,
                firstName: item.updatedBy?.firstName,
                middleName: item.updatedBy?.middleName,
                lastName: item.updatedBy?.lastName,
                email: item.updatedBy?.email,
                phoneNumber: item.updatedBy?.phoneNumber,
                profileImage: item.updatedBy?.profileImage,
                associationName: item.updatedBy?.associationName,
                rating: item.updatedBy?.rating,
                status: item.updatedBy?.status,
                associationloc_name: item.updatedBy?.associationloc_name
            },
            price: item.price
        }));

        return res.status(200).json({
            commodity: commodityData,
            averagePrice: parseFloat(averagePrice.toFixed(2)),
            sellers
        });

    } catch (error) {
        console.error("Error fetching seller prices:", error);
        return res.status(500).json({ error: "Internal server error." });
    }
};




get_commodities_wPrices = async (req, res) => {
  try {
      const sellerCommodities = await sellerCommoditiesModel.aggregate([
          { $unwind: "$commodities" }, // Flatten the commodities array
          { $group: { _id: "$commodities.commodityId" } } // Get unique commodityIds
      ]);

      const commodityIds = sellerCommodities.map(item => item._id);

      if (commodityIds.length === 0) {
          return res.status(404).json({ message: "No commodities found with sellers." });
      }

      const commodities = await CommodityModel.find({ _id: { $in: commodityIds } })
          .select("_id name"); // Get both ID and name

      return responseReturn(res, 201, {
          commodities: commodities.map(commodity => ({
              id: commodity._id,
              name: commodity.name
          }))
      });

  } catch (error) {
      console.error("Error fetching commodities with sellers:", error);
      return res.status(500).json({ error: "Internal server error" });
  }
};


get_commodity_data_seller = async (req, res) => {
    console.log("Fetching data......SELLER DIRI??");

    try {
        const { id, sellerId } = req.params;
        console.log(req.params)
        console.log("req.params")
        const { month, year: queryYear, sortBy, sortOrder } = req.query;

        const currentYear = new Date().getFullYear();
        const year = queryYear || currentYear;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: 'Invalid commodity ID' });
        }

        const commodity = await CommodityModel.findById(id);
        if (!commodity) {
            return res.status(404).json({ message: 'Commodity not found' });
        }

        const weekFilter = { week: { $regex: new RegExp(`^${year}`) } };
        if (month) {
            const monthMap = {
                "01": "January", "02": "February", "03": "March", "04": "April",
                "05": "May", "06": "June", "07": "July", "08": "August",
                "09": "September", "10": "October", "11": "November", "12": "December"
            };
            const monthName = monthMap[month];
            weekFilter.week.$regex = new RegExp(`^${year}-${monthName}`);
        }

        const allPriceData = await SellerCommodityPriceModel.find({
          commodity: new mongoose.Types.ObjectId(id),
          updatedBy: new mongoose.Types.ObjectId(sellerId)
      });
        const seller = await sellerModel.findById(sellerId);
        
      
        // const allPriceData = await SellerCommodityPriceModel.find({ commodity: id, updatedBy: sellerId });
        console.log(allPriceData)

        if (!allPriceData.length) {
            return res.status(404).json({ message: 'No price data found for the commodity' });
        }

        const uniqueYears = [...new Set(allPriceData.map(item => item.week.split('-')[0]))];

        const priceData = await SellerCommodityPriceModel.find({ commodity: id, ...weekFilter ,updatedBy: new mongoose.Types.ObjectId(sellerId)}).sort({
            [sortBy || 'week']: sortOrder === 'desc' ? -1 : 1
        });

        if (!priceData.length) {
            return res.status(404).json({ message: 'No price data found for the commodity' });
        }

        const chartData = priceData.map(item => ({
            label: item.week,
            value: item.price
        }));

        const fluctuationData = priceData.map((item, index, array) => {
          const previousPrice = index > 0 ? array[index - 1].price : null;
          const fluctuation = previousPrice !== null ? item.price - previousPrice : 0;
          const change = fluctuation > 0 ? `+${fluctuation}` : `${fluctuation}`;

          return {
              commodity: commodity.name, // Name of the commodity
              price: item.price, // Price for the week
              change, // Fluctuation value
              updatedAt: item.week, // Use the week value as the updated time
              unit: commodity.unit, // Unit of the commodity (from the commodity model)
          };
      });


      console.log(fluctuationData)
      console.log("fluctuationData----------")
        return res.status(200).json({
            chartData,
            years: uniqueYears,
            fluctuationData,
            seller,
            commodity 
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
};

Get_All_Commodities_Details = async (req, res) => {
    try {
        const { sellerId } = req.params;

        const sellerCommodities = await sellerCommoditiesModel.findOne({ sellerId })
            .populate('commodities.commodityId');

        if (!sellerCommodities || sellerCommodities.commodities.length === 0) {
            return res.status(404).json({ error: "No commodities found for this seller." });
        }

        const detailedCommodities = sellerCommodities.commodities.map((item) => item.commodityId);

        return res.status(200).json({
            sellerId,
            commodities: detailedCommodities,
            totalCommodities: detailedCommodities.length,
        });
    } catch (err) {
        console.error("Error fetching commodity details:", err.message);
        return res.status(500).json({
            error: "An error occurred while fetching the commodity details.",
            details: err.message,
        });
    }
};








}

module.exports = new commodityController();
