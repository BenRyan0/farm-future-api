// const cardModel = require('../../models/cardModel');
const NotificationModel = require("../../models/notifications/notificationModel");

const mongoose = require('mongoose'); // Import mongoose
class notificationController {

    // get_user_notifications = async (req, res) => {
    //     const { userId } = req.params;
      
    //     if (!userId) {
    //       return res.status(400).json({ error: "User ID is required" });
    //     }
      
    //     try {
    //       // Fetch unseen notifications and limit to 6
    //       const notifications = await NotificationModel.find({ userId, seen: false })
    //         .lean();
      
    //       // Function to convert "YYYY-MMMM-WeekX" into a sortable numeric value
    //       const parseWeek = (week) => {
    //         const [year, month, weekStr] = week.split("-");
    //         const monthNumber = new Date(`${month} 1, ${year}`).getMonth() + 1; // Convert month to numeric
    //         const weekNumber = parseInt(weekStr.replace("Week", "")); // Extract week number
    //         return parseInt(year) * 10000 + monthNumber * 100 + weekNumber; // Create sortable number
    //       };
      
    //       // Group notifications based on commodityId, commodityName, commodityUnit, and userId
    //       const groupedNotifications = notifications.reduce((acc, notification) => {
    //         const key = `${notification.commodityId}-${notification.commodityName}-${notification.commodityUnit}-${notification.userId}`;
      
    //         if (!acc[key]) {
    //           acc[key] = {
    //             commodityId: notification.commodityId,
    //             commodityName: notification.commodityName,
    //             commodityUnit: notification.commodityUnit,
    //             userId: notification.userId,
    //             messages: [], // Store multiple messages with week
    //             weeks: [], // Store all weeks
    //           };
    //         }
      
    //         acc[key].messages.push({
    //           week: notification.week,
    //           message: notification.message,
    //           price: notification.price,
    //         });
      
    //         acc[key].weeks.push(notification.week);
      
    //         return acc;
    //       }, {});
      
    //       // Convert groupedNotifications object to an array
    //       let sortedNotifications = Object.values(groupedNotifications);
      
    //       // Sort messages within each group by `week` value
    //       sortedNotifications = sortedNotifications.map((group) => {
    //         // Sort weeks chronologically
    //         group.weeks.sort((a, b) => parseWeek(a) - parseWeek(b));
      
    //         // Sort messages by `week` as well
    //         group.messages.sort((a, b) => parseWeek(a.week) - parseWeek(b.week));
      
    //         return group;
    //       });
      
    //       // Sort the entire notification list based on the earliest week in each group
    //       sortedNotifications.sort((a, b) => parseWeek(a.weeks[0]) - parseWeek(b.weeks[0]));
      
    //       // Limit the final list to 6
    //       sortedNotifications = sortedNotifications.slice(0, 6);
      
    //       return res.status(200).json({ notifications: sortedNotifications, totalNotifications: sortedNotifications.length });
    //     } catch (error) {
    //       console.error("Error fetching notifications:", error);
    //       return res.status(500).json({ error: "Internal server error" });
    //     }
    //   };
      
      
      
    // const mongoose = require("mongoose");
    // const NotificationModel = require("../models/Notification"); // Adjust the path as needed
    
    set_notification_seen = async (req, res) => {
        const { notificationId, userId } = req.body; // Get notificationId and userId from request body
    
        // Validate notificationId format
        if (!notificationId || !mongoose.Types.ObjectId.isValid(notificationId)) {
            return res.status(400).json({ error: "Invalid or missing Notification ID" });
        }
    
        if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({ error: "Invalid or missing User ID" });
        }
    
        try {
            // Update the notification's seen status
            const updatedNotification = await NotificationModel.findByIdAndUpdate(
                notificationId,
                { seen: true },
                { new: true } // Return the updated document
            );
    
            if (!updatedNotification) {
                return res.status(404).json({ error: "Notification not found" });
            }
    
            // Fetch updated notifications and unseen count for the user
            const totalNotifications = await NotificationModel.countDocuments({ userId, seen: false });
    
            const notifications = await NotificationModel.find({ userId }) 
                .sort({ createdAt: -1 })
                .limit()
                .lean();
    
            return res.status(200).json({ notifications, totalNotifications });
        } catch (error) {
            console.error("Error updating notification:", error);
            return res.status(500).json({ error: "Internal server error" });
        }
    };
    
    

    

    get_user_notifications = async (req, res) => {
        const { userId } = req.params; // Get user ID from the request params
      
        if (!userId) {
          return res.status(400).json({ error: "User ID is required" });
        }
      
        try {
          const totalNotifications = await NotificationModel.countDocuments({ userId, seen: false }); // Count only unseen notifications
      
          const notifications = await NotificationModel.find({ userId }) // Fetch only unseen notifications
            .sort({ createdAt: -1 })
            .limit()
            .lean();
      
          return res.status(200).json({ notifications, totalNotifications });
        } catch (error) {
          console.error("Error fetching notifications:", error);
          return res.status(500).json({ error: "Internal server error" });
        }
      };

    get_user_notification_counts = async (req, res) => {
        const { userId } = req.params; // Get user ID from the request params
      
        if (!userId) {
          return res.status(400).json({ error: "User ID is required" });
        }
      
        try {
          const totalNotifications = await NotificationModel.countDocuments({ userId, seen: false }); // Count only unseen notifications
      
          const notifications = await NotificationModel.find({ userId, seen: false }) // Fetch only unseen notifications
            .sort({ createdAt: -1 })
            .limit(6)
            .lean();
      
          return res.status(200).json({ notifications, totalNotifications });
        } catch (error) {
          console.error("Error fetching notifications:", error);
          return res.status(500).json({ error: "Internal server error" });
        }
      };
      
  
 
}

module.exports = new notificationController();
