const router = require("express").Router();
const { model } = require("mongoose");
const { authMiddleware } = require("../../middlewares/authMiddleware");

const categoryController = require("../../controllers/dashboard/categoryController");

router.post("/category-add", authMiddleware, categoryController.add_category);
router.post("/category-edit", authMiddleware, categoryController.edit_category);
router.post("/category-image-update", authMiddleware, categoryController.edit_category_image);
router.get("/category-get", authMiddleware, categoryController.get_category);
router.get("/category-get-id/:id", categoryController.get_category_by_id);



router.delete("/category-remove/:id", authMiddleware, categoryController.delete_category);

router.delete("/feature-remove/:id", authMiddleware, categoryController.deleteAdditionalFeature);



router.post("/location-add", authMiddleware, categoryController.add_location);
router.get("/location-get", authMiddleware, categoryController.get_location);
router.get("/locations-get", categoryController.get_locations);
router.post("/location-edit", categoryController.edit_location);
router.get("/locations-get-id/:id", categoryController.get_location_by_id);
router.post("/location-image-update", authMiddleware, categoryController.edit_location_image);
router.delete("/location-remove/:id", authMiddleware, categoryController.location_delete);

module.exports = router;
