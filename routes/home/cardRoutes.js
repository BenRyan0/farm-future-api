const router = require("express").Router();
const cardController = require("../../controllers/home/cardController")


router.post('/home/commodities/add-to-card', cardController.add_to_card)
router.post('/home/commodities/add-to-card-seller', cardController.add_to_card_seller)



router.post('/home/commodities/remove-to-card', cardController.remove_from_card)
router.post('/home/commodities/remove-to-card-seller', cardController.remove_from_card_seller)
router.get('/home/commodities/get-followed-commodities/:userId', cardController.get_followed_commodities)



router.get('/home/listing/get-card-listings/:userId', cardController.get_card_listings)
router.delete('/home/listing/delete-card-listings/:card_id', cardController.delete_card_listings)


router.post('/home/listing/add-to-wishlist', cardController.add_to_wishlist)
router.get('/home/listing/get-wishlist-listings/:userId', cardController.get_wishlist_listings)
router.delete('/home/listing/remove-wishlist-listings/:wishlist_id', cardController.remove_wishlist_listings)


// /home/listing/remove-wishlist-listings/${wishlist_id}


module.exports = router;
