const router = require("express").Router();
const { model } = require("mongoose");
const { authMiddleware } = require("../../middlewares/authMiddleware");

const commodityController = require("../../controllers/dashboard/commodityController");

router.post("/commodity-add", authMiddleware, commodityController.add_commodity);
router.post("/commodity-edit", authMiddleware, commodityController.edit_commodity);
router.post("/commodity-image-update", authMiddleware, commodityController.edit_commodity_image);
router.get("/commodity-get/:id", commodityController.getCommodityById);
router.get("/commodity-get", authMiddleware, commodityController.get_commodities);
router.get("/commodity-get-1", authMiddleware, commodityController.get_commodities_1);
router.get("/commodity-get-seller", authMiddleware, commodityController.get_commodities_seller);
// `/commodity-get-seller?page=${page}&&searchValue=${searchValue}&&parPage=${parPage}&&id=${id}

router.post("/admin-commodity-price-add", authMiddleware, commodityController.add_commodity_price);
router.post("/admin-commodity-price-edit", authMiddleware, commodityController.edit_commodity_price);

router.delete("/commodity-remove/:id", authMiddleware, commodityController.delete_commodity);
router.delete("/commodity-available/:id", authMiddleware, commodityController.available_commodity );
router.post("/commodity-add-seller-listing/:sellerId/:commodityIds", commodityController.Add_Commodity_to_Seller_listing);

router.get("/commodity-statistics/:id", commodityController.get_commodity_data);
// router.get("/commodity-statistics/:id", authMiddleware, commodityController.get_commodity_data);
// router.delete("/category-remove/:id", authMiddleware, commodityController.delete_category);
// router.delete("/feature-remove/:id", authMiddleware, commodityController.deleteAdditionalFeature);

router.get("/seller/:sellerId/commodities",commodityController.Get_Seller_Commodities);

router.delete("/seller/:sellerId/commodity/:commodityId", commodityController.Remove_Commodity_From_Seller_Listing);

router.get("/seller/:sellerId/commodities", commodityController.Get_All_Commodities_Details);

// SELLER COMMODITY PRICES:
router.get("/added-seller-commodity-get", authMiddleware, commodityController.get_seller_added_commodities);


// "/seller-commodity-price-add
// PRICE ADD SELLER
router.post("/seller-commodity-price-add", authMiddleware, commodityController.add_commodity_price_seller);
router.post("/seller-commodity-price-edit", authMiddleware, commodityController.edit_commodity_price_seller);




router.get("/commodity-statistics-seller/:id/:sellerId",commodityController.get_commodity_data_seller);
// router.get("/commodity-statistics-seller/:id", authMiddleware, commodityController.get_commodity_data_seller);
// router.get("/commodity-statistics-seller-customer/:id", commodityController.get_commodity_data_seller);
router.get("/commodity-seller/prices/:commodityId/:week/:sort", authMiddleware, commodityController.get_commodity_seller_prices);
router.get("/with-seller-commodities", authMiddleware, commodityController.get_commodities_wPrices);


// router.get("/commodity-seller/prices/:week", commodityController.get_average_commodity_prices);
router.get("/commodity-seller-avg/prices/:week/:sort", commodityController.get_average_commodity_prices);

// router.get("/:commodityId/:week"

module.exports = router;
