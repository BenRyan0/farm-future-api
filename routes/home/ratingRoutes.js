const router = require("express").Router();
const ratingControllers = require("../../controllers/home/ratingController")
const { authMiddleware } = require("../../middlewares/authMiddleware");




router.post('/seller-rating-add',authMiddleware,ratingControllers.seller_rating_submit)
router.get('/ratings/check',authMiddleware,ratingControllers.checkIfSellerRated)


module.exports = router;
