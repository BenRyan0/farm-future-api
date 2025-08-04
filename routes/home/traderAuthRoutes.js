const router = require("express").Router();
const traderAuthController = require('../../controllers/home/traderAuthController')

router.post('/consumer/consumer-register', traderAuthController.trader_register)
router.post('/consumer/consumer-verify', traderAuthController.consumer_verify)
router.post('/consumer/consumer-verify-resend', traderAuthController.resendOTP)
// router.post('/trader/trader-register', traderAuthController.trader_register)
router.post('/trader/trader-login', traderAuthController.trader_login)
router.get('/customer/logout', traderAuthController.trader_logout)


router.post('/trader/change-password', traderAuthController.trader_changePassword)
module.exports = router;
