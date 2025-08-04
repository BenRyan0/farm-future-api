const router = require("express").Router();
const notificationController = require("../../controllers/home/notificationController")

router.get('/get-consumer-notification/:userId', notificationController.get_user_notifications)
router.post('/set-notification-seen', notificationController.set_notification_seen)
// router.post('/set-notification-seen/:notificationId', notificationController.set_notification_seen)



module.exports = router;
