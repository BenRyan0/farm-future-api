const sellerModel = require('../../models/sellerModel')
const userModel = require('../../models/userModel')
const traderModel = require('../../models/traderModel')
const sellerCustomerModel = require('../../models/chat/sellerCustomerModel')
const sellerCustomerMessage= require('../../models/chat/sellerCustomerMessage')
const AdminSellerMessage= require('../../models/chat/adminSellerMessage')
const Message= require('../../models/chat/sellerCustomerMessage')
const adminSellerMessage = require('../../models/chat/adminSellerMessage')
const {responseReturn} = require('../../utils/response')
const mongoose = require("mongoose");
const moment = require('moment');


class chatController{
 
    // add_trader_friend = async (req, res) => {
    
    //     console.log(req.body)
    //     const { sellerId, userId, text, name, customerId } = req.body;
    //     console.log(req.body);
    
    //     try {
    //         if (sellerId !== '') {
    //             console.log("01")
                
    //             const seller = await sellerModel.findById(sellerId);
    //             const user = await userModel.findById(userId);
    
    //             // Check if the user's partner entry exists in the sellerCustomer model
    //             const checkSeller = await sellerCustomerModel.findOne({
    //                 myId: userId,
    //                 "myPartners.fdId": sellerId
    //             });
    //             console.log("02")
    
    //             if (!checkSeller) {
    //                 await sellerCustomerModel.updateOne(
    //                     { myId: userId },
    //                     {
    //                         $push: {
    //                             myPartners: {
    //                                 fdId: sellerId,
    //                                 sellerName: seller.firstName + " " + seller.lastName,
    //                                 name: seller.clusterInfo?.clusterName,
    //                                 image: seller.profileImage
    //                             }
    //                         }
    //                     },
    //                     { upsert: true }
    //                 );
    //             }
    //             console.log("03")
    
    //             // Check if the seller's partner entry exists in the sellerCustomer model
    //             const checkCustomer = await sellerCustomerModel.findOne({
    //                 myId: sellerId,
    //                 "myPartners.fdId": userId
    //             });
    //             console.log("04")
    
    //             if (!checkCustomer) {
    //                 await sellerCustomerModel.updateOne(
    //                     { myId: sellerId },
    //                     {
    //                         $push: {
    //                             myPartners: {
    //                                 fdId: userId,
    //                                 name: user.firstName + user.lastName,
    //                                 image: user.profileImage // Optional, add image if needed
    //                             }
    //                         }
    //                     },
    //                     { upsert: true }
    //                 );
    //             }
    
    //             console.log("05")
    //             // Check for existing messages between user and seller
    //             let messages = await sellerCustomerMessage.find({
    //                 $or: [
    //                     { receiverId: sellerId, senderId: userId },
    //                     { receiverId: userId, senderId: sellerId }
    //                 ]
    //             });
    //             console.log("06")
    //             // If no messages exist, only send a message from user to seller
    //             if (messages.length === 0) {
    //                 // Send message from user to seller (greeting 👋)
    //                 const userMessage = await sellerCustomerMessage.create({
    //                     senderId: userId,
    //                     receiverId: sellerId,
    //                     senderName:user.firstName + user.lastName, // Ensure senderName is populated
    //                     message: '👋',
    //                     status: 'unseen',
    //                 });
    
    //                 // Add the automatically created message to the messages array
    //                 messages = [userMessage, ...messages];
    //             }

    //             console.log("07")
    
    //             // If a message is provided in the request body, save it
    //             if (text && text.trim()) {
    //                 const messageData = {
    //                     senderId: userId,
    //                     receiverId: sellerId,
    //                     senderName: name || user.firstName + user.lastName, // use name from frontend request
    //                     message: text,
    //                     status: 'unseen',
    //                 };
    
    //                 await sellerCustomerMessage.create(messageData);
    
    //                 // Also add the message to the messages array for response
    //                 messages.push({
    //                     ...messageData,
    //                     message: text, // New message content
    //                 });
    //             }
    
    //             console.log("08")
    //             // Fetch user's partners and ensure it's not null
    //             const MyPartners = await sellerCustomerModel.findOne({ myId: userId });
    //             if (MyPartners) {
    //                 const currentConnections = MyPartners.myPartners.find(s => s.fdId === sellerId);
    //                 console.log("00")
    //                 responseReturn(res, 200, { myPartners: MyPartners.myPartners, currentConnections, messages });
    //             } else {
    //                 // Handle case where no partners exist (empty list)
    //                 console.log("01")
    //                 responseReturn(res, 200, { myPartners: [], currentConnections: null, messages });
    //             }
    //         } else {
    //             // Handle case where sellerId is empty
    //             const MyPartners = await sellerCustomerModel.findOne({ myId: userId });
    //             if (MyPartners) {
    //                 console.log("02")
    //                 responseReturn(res, 200, { myPartners: MyPartners.myPartners });
    //             } else {
    //                 console.log("03")
    //                 responseReturn(res, 200, { myPartners: [] });
    //             }
    //         }
    //     } catch (error) {
    //         console.log(error.message);
    //         return res.status(500).json({ error: 'An unexpected error occurred. Please try again later.' });
    //     }
    // };
    
    
    
    
    


    trader_message_add = async(req,res)=>{
        const {userId, text, sellerId, name} = req.body;
        console.log(req.body)
        console.log(req.body)
        console.log("-----------------------------------??")
        try {
            const message = await sellerCustomerMessage.create({
                senderId: userId,
                senderName: name,
                receiverId: sellerId,
                message: text
            })
            

            console.log("____________________________ 1.1")
            const data = await sellerCustomerModel.findOne({
                myId: userId
            })
            console.log("____________________________ 1.2")
            console.log(data)

            let myPartners = data.myPartners
            console.log("____________________________ 1")
            let index = myPartners.findIndex(f=>f.fdId === sellerId)
            console.log("____________________________ 2")

            while(index > 0){
                let temp = myPartners[index]
                myPartners[index] = myPartners[index - 1]
                myPartners[index - 1] = temp
                index--
            }
            console.log("____________________________ 3")
            await sellerCustomerModel.updateOne(
                {
                myId: userId
                },
                {
                myPartners
                }
        )
        console.log("____________________________ 4")
        const data1 = await sellerCustomerModel.findOne({
            myId: sellerId
        })

        console.log(data1)
        let myPartners1 = data1.myPartners
        console.log("____________________________ 5")
        let index1 = myPartners1.findIndex(f=>f.fdId === userId) 
        
        while(index1 > 0){
            let temp1 = myPartners1[index1]
            myPartners1[index1] = myPartners[index1 - 1]
            myPartners1[index1 - 1] = temp1
            index1--
        }


        await sellerCustomerModel.updateOne(
            {
                myId: sellerId
            },
            {
                myPartners1
            }
        )


        console.log("ASdasdasd")

        console.log(message)



        responseReturn(res, 200,{message})
        } catch (error) {
            console.log(error.message)
            
        }
    }
    add_trader_friend = async (req, res) => {
    console.log(req.body);
    const { sellerId, userId, text, name, customerId } = req.body;
    console.log("--------------------");
    console.log(req.body);

    // Declare variables here so they are accessible in all scopes
    let messages = [];
    let currentConnections = null;

    try {
        if (sellerId !== '') {
            const seller = await sellerModel.findById(sellerId);
            const user = await userModel.findById(userId);

            console.log(user);

            if (!user) {
                console.log("ASdasdasd");
                return res.status(404).json({ error: "User not found." });
            }

            const checkSeller = await sellerCustomerModel.findOne({
                myId: userId,
                "myPartners.fdId": sellerId
            });

            if (!checkSeller) {
                await sellerCustomerModel.updateOne(
                    { myId: userId },
                    {
                        $push: {
                            myPartners: {
                                fdId: sellerId,
                                sellerName: seller.firstName + " " + seller.lastName,
                                name: seller.clusterInfo?.clusterName,
                                image: seller.profileImage
                            }
                        }
                    },
                    { upsert: true }
                );
            }

            const checkCustomer = await sellerCustomerModel.findOne({
                myId: sellerId,
                "myPartners.fdId": userId
            });

            if (!checkCustomer) {
                await sellerCustomerModel.updateOne(
                    { myId: sellerId },
                    {
                        $push: {
                            myPartners: {
                                fdId: userId,
                                name: user.username,
                                image: user.profileImage 
                            }
                        }
                    },
                    { upsert: true }
                );
            }

            messages = await sellerCustomerMessage.find({
                $or: [
                    { receiverId: sellerId, senderId: userId },
                    { receiverId: userId, senderId: sellerId }
                ]
            });

            if (messages.length === 0) {
                const userMessage = await sellerCustomerMessage.create({
                    senderId: userId,
                    receiverId: sellerId,
                    senderName: user.firstName + " " + user.lastName,
                    message: '👋',
                    status: 'unseen',
                });

                messages = [userMessage, ...messages];
            }

            if (text && text.trim()) {
                const messageData = {
                    senderId: userId,
                    receiverId: sellerId,
                    senderName: name || user.firstName + " " + user.lastName,
                    message: text,
                    status: 'unseen',
                };

                await sellerCustomerMessage.create(messageData);
                messages.push({ ...messageData, message: text });
            }

            try {
                const MyPartnersData = await sellerCustomerModel.findOne({ myId: userId });

                if (!MyPartnersData || !Array.isArray(MyPartnersData.myPartners)) {
                    return responseReturn(res, 404, { message: "Partners not found." });
                }

                const enrichedPartners = await Promise.all(
                    MyPartnersData.myPartners
                        .filter(p => p.fdId)
                        .map(async (partner) => {
                            const latestMessage = await Message.findOne({
                                $or: [
                                    { senderId: partner.fdId, receiverId: userId },
                                    { senderId: userId, receiverId: partner.fdId }
                                ]
                            })
                            .sort({ createdAt: -1 })
                            .limit(1);

                            const unseenCount = await Message.countDocuments({
                                senderId: partner.fdId,
                                receiverId: userId,
                                status: 'unseen'
                            });

                            return {
                                ...partner,
                                lastMessage: latestMessage?.message || "",
                                lastMessageDate: latestMessage?.createdAt || new Date(0),
                                lastMessageTimeAgo: latestMessage?.createdAt ? this.formatTimeAgoShort(latestMessage.createdAt) : null,
                                unseenCount,
                                isCurrentUserSender: latestMessage?.senderId === userId
                            };
                        })
                );

                const sortedPartners = enrichedPartners.sort(
                    (a, b) => b.lastMessageDate - a.lastMessageDate
                );
                console.log("01");
                 const MyPartners = MyPartnersData;
                  currentConnections = MyPartners.myPartners.find(s => s.fdId === sellerId);

                responseReturn(res, 200, {
                    myPartners: sortedPartners,
                    currentConnections,
                    messages
                });

            } catch (error) {
                console.error(error);
                responseReturn(res, 500, { message: "Server error." });
            }

        } else {
            try {
                const MyPartnersData = await sellerCustomerModel.findOne({ myId: userId });

                if (!MyPartnersData || !Array.isArray(MyPartnersData.myPartners)) {
                    return responseReturn(res, 404, { message: "Partners not found." });
                }

                const enrichedPartners = await Promise.all(
                    MyPartnersData.myPartners
                        .filter(p => p.fdId)
                        .map(async (partner) => {
                            const latestMessage = await Message.findOne({
                                $or: [
                                    { senderId: userId, receiverId: partner.fdId },
                                    { senderId: partner.fdId, receiverId: userId }
                                ]
                            })
                            .sort({ createdAt: -1 })
                            .limit(1);

                            const unseenCount = await Message.countDocuments({
                                senderId: partner.fdId,
                                receiverId: userId,
                                status: 'unseen'
                            });

                            return {
                                ...partner,
                                lastMessage: latestMessage?.message || "",
                                lastMessageDate: latestMessage?.createdAt || new Date(0),
                                lastMessageTimeAgo: latestMessage?.createdAt ? this.formatTimeAgoShort(latestMessage.createdAt) : null,
                                unseenCount,
                                isCurrentUserSender: latestMessage?.senderId === userId
                            };
                        })
                );

                const sortedPartners = enrichedPartners.sort(
                    (a, b) => b.lastMessageDate - a.lastMessageDate
                );
                console.log("02");

                const MyPartners = MyPartnersData;
                currentConnections = MyPartners.myPartners.find(s => s.fdId === sellerId);

                responseReturn(res, 200, {
                    myPartners: sortedPartners,
                    currentConnections,
                    messages
                });

            } catch (error) {
                console.error(error);
                responseReturn(res, 500, { message: "Server error." });
            }
        }
    } catch (error) {
        console.log(error.message);
        return res.status(500).json({ error: 'An unexpected error occurred. Please try again later.' });
    }
};



//     add_trader_friend = async (req, res) => {
//         console.log(req.body);
//         const { sellerId, userId, text, name, customerId } = req.body;
//         console.log("--------------------");
//         console.log(req.body);
    
//         try {
//             if (sellerId !== '') {
//                 const seller = await sellerModel.findById(sellerId);
//                 const user = await userModel.findById(userId); // Corrected findById usage

//                 console.log(user)

//                 if (!user) {
//                     console.log("ASdasdasd")
//                     return res.status(404).json({ error: "User not found." });
//                 }
    
//                 // Check if the user's partner entry exists in the sellerCustomer model
//                 const checkSeller = await sellerCustomerModel.findOne({
//                     myId: userId,
//                     "myPartners.fdId": sellerId
//                 });
    
//                 if (!checkSeller) {
//                     await sellerCustomerModel.updateOne(
//                         { myId: userId },
//                         {
//                             $push: {
//                                 myPartners: {
//                                     fdId: sellerId,
//                                     sellerName: seller.firstName + " " + seller.lastName,
//                                     name: seller.clusterInfo?.clusterName,
//                                     image: seller.profileImage
//                                 }
//                             }
//                         },
//                         { upsert: true }
//                     );
//                 }
    
//                 // Check if the seller's partner entry exists in the sellerCustomer model
//                 const checkCustomer = await sellerCustomerModel.findOne({
//                     myId: sellerId,
//                     "myPartners.fdId": userId
//                 });
    
//                 if (!checkCustomer) {
//                     await sellerCustomerModel.updateOne(
//                         { myId: sellerId },
//                         {
//                             $push: {
//                                 myPartners: {
//                                     fdId: userId,
//                                     name: user.username,
//                                     image: user.profileImage 
//                                 }
//                             }
//                         },
//                         { upsert: true }
//                     );
//                 }
    
//                 // Check for existing messages between user and seller
//                 let messages = await sellerCustomerMessage.find({
//                     $or: [
//                         { receiverId: sellerId, senderId: userId },
//                         { receiverId: userId, senderId: sellerId }
//                     ]
//                 });
    
//                 // If no messages exist, send a default greeting
//                 if (messages.length === 0) {
//                     const userMessage = await sellerCustomerMessage.create({
//                         senderId: userId,
//                         receiverId: sellerId,
//                         senderName: user.firstName + " " + user.lastName,
//                         message: '👋',
//                         status: 'unseen',
//                     });
    
//                     messages = [userMessage, ...messages];
//                 }
    
//                 // If a message is provided, save it
//                 if (text && text.trim()) {
//                     const messageData = {
//                         senderId: userId,
//                         receiverId: sellerId,
//                         senderName: name || user.firstName + " " + user.lastName,
//                         message: text,
//                         status: 'unseen',
//                     };
    
//                     await sellerCustomerMessage.create(messageData);
//                     messages.push({ ...messageData, message: text });
//                 }



// try {
//     const MyPartnersData = await sellerCustomerModel.findOne({ myId: userId });

//     if (!MyPartnersData || !Array.isArray(MyPartnersData.myPartners)) {
//       return responseReturn(res, 404, { message: "Partners not found." });
//     }

//     const enrichedPartners = await Promise.all(
//       MyPartnersData.myPartners
//         .filter(p => p.fdId)
//         .map(async (partner) => {
//           const latestMessage = await Message.findOne({
//             $or: [
//               { senderId: partner.fdId, receiverId: userId },
//               { senderId: userId, receiverId: partner.fdId }
//             ]
//           })
//             .sort({ createdAt: -1 })
//             .limit(1);

//           const unseenCount = await Message.countDocuments({
//             senderId: partner.fdId,
//             receiverId: userId,
//             status: 'unseen'
//           });

//           return {
//             ...partner,
//             lastMessage: latestMessage?.message || "",
//             lastMessageDate: latestMessage?.createdAt || new Date(0),
//             lastMessageTimeAgo: latestMessage?.createdAt ? this.formatTimeAgoShort(latestMessage.createdAt) : null,
//             unseenCount,
//             isCurrentUserSender: latestMessage?.senderId === userId
//           };
//         })
//     );

//     const sortedPartners = enrichedPartners.sort(
//       (a, b) => b.lastMessageDate - a.lastMessageDate
//     );
// console.log("01")
//     responseReturn(res, 200, {
//        myPartners: sortedPartners,
//         currentConnections, messages
//     });

//   } catch (error) {
//     console.error(error);
//     responseReturn(res, 500, { message: "Server error." });
//   }

    
//                 // Fetch user's partners
//                 // const MyPartners = await sellerCustomerModel.findOne({ myId: userId });
//                 // console.log("YWA0")
              
//             } else {


//                 try {
//     const MyPartnersData = await sellerCustomerModel.findOne({ myId: userId });

//     if (!MyPartnersData || !Array.isArray(MyPartnersData.myPartners)) {
//       return responseReturn(res, 404, { message: "Partners not found." });
//     }

//     const enrichedPartners = await Promise.all(
//       MyPartnersData.myPartners
//         .filter(p => p.fdId)
//         .map(async (partner) => {
//           const latestMessage = await Message.findOne({
//             $or: [
//               { senderId: userId, receiverId: partner.fdId },
//               { senderId: partner.fdId, receiverId: userId }
//             ]
//           })
//             .sort({ createdAt: -1 })
//             .limit(1);

//           const unseenCount = await Message.countDocuments({
//             senderId: partner.fdId,
//             receiverId: userId,
//             status: 'unseen'
//           });

//           return {
//             ...partner,
//             lastMessage: latestMessage?.message || "",
//             lastMessageDate: latestMessage?.createdAt || new Date(0),
//             lastMessageTimeAgo: latestMessage?.createdAt ? this.formatTimeAgoShort(latestMessage.createdAt) : null,
//             unseenCount,
//              isCurrentUserSender: latestMessage?.senderId === userId
//           };
//         })
//     );

//     const sortedPartners = enrichedPartners.sort(
//       (a, b) => b.lastMessageDate - a.lastMessageDate
//     );
// console.log("02")


//     responseReturn(res, 200, {
//        myPartners: sortedPartners,
//         currentConnections, messages
//     });

//   } catch (error) {
//     console.error(error);
//     responseReturn(res, 500, { message: "Server error." });
//   }
//                 // Handle case where sellerId is empty
//                 // const MyPartners = await sellerCustomerModel.findOne({ myId: userId });
//                 // console.log("YWA")
//                 // responseReturn(res, 200, { myPartners: MyPartners ? MyPartners.myPartners : [] });
//             }
//         } catch (error) {
//             console.log(error.message);
//             return res.status(500).json({ error: 'An unexpected error occurred. Please try again later.' });
//         }
//     };
    
 formatTimeAgoShort(date) {
  const now = new Date();
  const diffMs = now - date;

  const seconds = Math.floor(diffMs / 1000);
  const minutes = Math.floor(diffMs / (1000 * 60));
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (days > 0) return `${days}d`;
  if (hours > 0) return `${hours}h`;
  if (minutes > 0) return `${minutes}m`;
  return `${seconds}s`;
}


    // LET THE GAMES BEGIN

get_customers = async (req, res) => {
  const { sellerId } = req.params;

  try {
    const data = await sellerCustomerModel.findOne({ myId: sellerId });

    if (!data || !Array.isArray(data.myPartners)) {
      return responseReturn(res, 404, { message: "Seller or partners not found" });
    }

    const enrichedPartners = await Promise.all(
      data.myPartners
        .filter(p => p.fdId)
        .map(async (partner) => {
          const latestMessage = await Message.findOne({
            $or: [
              { senderId: sellerId, receiverId: partner.fdId },
              { senderId: partner.fdId, receiverId: sellerId }
            ]
          })
            .sort({ createdAt: -1 })
            .limit(1);

          const unseenCount = await Message.countDocuments({
            senderId: partner.fdId,
            receiverId: sellerId,
            status: 'unseen'
          });

          const timeAgoShort = latestMessage?.createdAt
            ? this.formatTimeAgoShort(latestMessage.createdAt)
            : null;

          return {
            ...partner,
            lastMessage: latestMessage?.message || "",
            lastMessageDate: latestMessage?.createdAt || new Date(0),
            lastMessageTimeAgo: timeAgoShort,
            unseenCount: unseenCount,
             isCurrentUserSender: latestMessage?.senderId === sellerId
          };
        })
    );

    const sortedPartners = enrichedPartners.sort(
      (a, b) => b.lastMessageDate - a.lastMessageDate
    );

    responseReturn(res, 200, {
      customers: sortedPartners,
    });

  } catch (error) {
    console.error(error);
    responseReturn(res, 500, { message: "Server error" });
  }
};



    get_customer_seller_message = async (req, res) => {
        const { customerId } = req.params
        const { id } = req

        console.log("-=-----------------------------??")
        console.log(req.params)
        console.log(id)

        try {
            const messages = await sellerCustomerMessage.find({
                $or: [
                    {
                        $and: [{
                            receiverId: { $eq: customerId }
                        }, {
                            senderId: {
                                $eq: id
                            }
                        }]
                    },
                    {
                        $and: [{
                            receiverId: { $eq: id }
                        }, {
                            senderId: {
                                $eq: customerId
                            }
                        }]
                    }
                ]
            })
            const currentCustomer = await userModel.findById(customerId)


            responseReturn(res, 200, { messages, currentCustomer })


        } catch (error) {
            console.log(error)
        }

    }

    seller_message_add = async (req, res) => {
        const { senderId, text, receiverId, name } = req.body
        try {
            const message = await sellerCustomerMessage.create({
                senderId: senderId,
                senderName: name,
                receiverId: receiverId,
                message: text
            })

            const data = await sellerCustomerModel.findOne({ myId: senderId })
            let myPartners = data.myPartners
            let index = myPartners.findIndex(f => f.fdId === receiverId)
            while (index > 0) {
                let temp = myPartners[index]
                myPartners[index] = myPartners[index - 1]
                myPartners[index - 1] = temp
                index--
            }
            await sellerCustomerModel.updateOne(
                {
                    myId: senderId
                },
                {
                    myPartners
                }
            )
            const data1 = await sellerCustomerModel.findOne({ myId: receiverId })
            let myPartners1 = data1.myPartners
            let index1 = myPartners1.findIndex(f => f.fdId === senderId)

            while (index1 > 0) {
                let temp1 = myPartners1[index1]
                myPartners1[index1] = myPartners[index1 - 1]
                myPartners1[index1 - 1] = temp1
                index1--
            }

            await sellerCustomerModel.updateOne(
                {
                    myId: receiverId
                },
                {
                    myPartners1
                }
            )


            responseReturn(res, 201, { message })

        } catch (error) {
            console.log(error)
        }
    }

    // get_sellers = async (req, res) => {
    //     try {
    //         const sellers = await sellerModel.find({})
    //         responseReturn(res, 200, { sellers })
    //     } catch (error) {
    //         console.log(error)
    //     }
    // }



    seller_admin_message_insert = async (req, res) => {
        console.log(req.body)
        const { senderId, receiverId, message, senderName } = req.body
        try {
            const messageData = await adminSellerMessage.create({
                senderId,
                receiverId,
                senderName,
                message
            })
            console.log(messageData)
            responseReturn(res, 200, { message: messageData })

        } catch (error) {
            console.log(error)
        }
    }

    get_admin_messages = async (req, res) => {

        const { receiverId } = req.params;
        const id = ""
        try {
            const messages = await adminSellerMessage.find({
                $or: [
                    {
                        $and: [{
                            receiverId: { $eq: receiverId }
                        }, {
                            senderId: {
                                $eq: id
                            }
                        }]
                    },
                    {
                        $and: [{
                            receiverId: { $eq: id }
                        }, {
                            senderId: {
                                $eq: receiverId
                            }
                        }]
                    }
                ]
            })
            let currentSeller = {}
            if (receiverId) {
                currentSeller = await sellerModel.findById(receiverId)

            }
            console.log(messages)
            responseReturn(res, 200, { messages, currentSeller })
        } catch (error) {
            console.log(error)
        }
    }

    get_seller_messages = async (req, res) => {
        console.log(req.body)
        const receiverId = ""
        const { id } = req
        try {
            const messages = await adminSellerMessage.find({
                $or: [
                    {
                        $and: [{
                            receiverId: { $eq: receiverId }
                        }, {
                            senderId: {
                                $eq: id
                            }
                        }]
                    },
                    {
                        $and: [{
                            receiverId: { $eq: id }
                        }, {
                            senderId: {
                                $eq: receiverId
                            }
                        }]
                    }
                ]
            })
            console.log("_____________________________________________ >")
            console.log(messages)
            console.log("_____________________________________________ >")
            
            responseReturn(res, 200, { messages })
        } catch (error) {
            console.log(error)
        }
    }

get_sellers = async (req, res) => {

  try {
    const sellers = await sellerModel.find({});

    const enrichedSellers = await Promise.all(
      sellers.map(async (seller) => {
        const sellerId = seller._id.toString();

        const latestMessage = await AdminSellerMessage.findOne({
          $or: [
            { senderId: sellerId },
            { receiverId: sellerId }
          ]
        })
          .sort({ createdAt: -1 })
          .limit(1);

        const unseenCount = await AdminSellerMessage.countDocuments({
          senderId: sellerId,
          status: "unseen"
        });

        const lastMessageDate = latestMessage?.createdAt || null;
        const lastMessageTimeAgo = lastMessageDate
          ? this.formatTimeAgoShort(lastMessageDate)
          : "";

        return {
          _id: seller._id,
          name: seller.name || `${seller.firstName} ${seller.lastName}`,
          profileImage: seller.profileImage,
          lastMessage: latestMessage?.message || "",
          lastMessageDate,
          lastMessageTimeAgo,
          unseenCount,
          isCurrentUserSender: latestMessage?.senderId === sellerId
        };
      })
    );

    const sortedSellers = enrichedSellers.sort((a, b) => {
      const dateA = a.lastMessageDate ? new Date(a.lastMessageDate) : new Date(0);
      const dateB = b.lastMessageDate ? new Date(b.lastMessageDate) : new Date(0);
      return dateB - dateA;
    });

    responseReturn(res, 200, { sellers: sortedSellers });
  } catch (error) {
    console.error("get_sellers error:", error);
    responseReturn(res, 500, { message: "Server error" });
  }
};

}
    


module.exports = new chatController()