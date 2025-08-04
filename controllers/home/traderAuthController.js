const User = require('../../models/userModel');  // Updated reference
const { responseReturn } = require('../../utils/response');
const sellerCustomerModel = require('../../models/chat/sellerCustomerModel');
const UserVerification = require('../../models/userVerification');
const bcrypt = require('bcrypt');
const { createToken } = require('../../utils/tokenCreate');
const { v4: uuidv4 } = require("uuid");
const nodemailer = require('nodemailer');

let transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.AUTH_EMAIL,
        pass: process.env.AUTH_PASS
    }
});

transporter.verify((error, success) => {
    if (error) {
        console.log(error);
    } else {
        console.log("Ready");
    }
});

class traderAuthController {

// NodeMailer setup



    // trader_register = async (req, res) => {
    //     const { username, email, password } = req.body;
        
    //     try {
    //         const user = await User.findOne({ email });
    //         if (user) {
    //             responseReturn(res, 404, { error: 'Credentials Already Exist' });
    //         } else {
    //             const createUser = await User.create({
    //                 username: username.trim(),
    //                 email: email.trim(),
    //                 password: password.trim(),  // No need to hash, Mongoose middleware handles it
    //                 method: 'manually'
    //             });
    
    //             await sellerCustomerModel.create({
    //                 myId: createUser.id
    //             });
    
    //             const token = await createToken({
    //                 id: createUser.id,
    //                 username: createUser.username,
    //                 email: createUser.email,
    //                 method: createUser.method
    //             });
    
    //             res.cookie('userToken', token, {
    //                 expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    //             });
    //             responseReturn(res, 201, { message: 'Registration Success', token });
    //         }
    //     } catch (error) {
    //         console.log(error.message);
    //         responseReturn(res, 500, { error: 'Server error, please try again later.' });
    //     }
    // };
    // trader_register = async (req, res) => {
    //     const { username, email, password } = req.body;
    
    //     // Basic validation
    //     if (!username || !email || !password) {
    //         return responseReturn(res, 400, { error: 'All fields are required.' });
    //     }
    
    //     if (username.trim().length < 3) {
    //         return responseReturn(res, 400, { error: 'Username must be at least 3 characters long.' });
    //     }
    
    //     const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    //     if (!emailRegex.test(email.trim())) {
    //         return responseReturn(res, 400, { error: 'Invalid email format.' });
    //     }
    
    //     if (password.length < 6) {
    //         return responseReturn(res, 400, { error: 'Password must be at least 6 characters long.' });
    //     }
    
    //     try {
    //         const user = await User.findOne({ email: email.trim() });
    //         if (user) {
    //             return responseReturn(res, 404, { error: 'Credentials Already Exist' });
    //         }
    
    //         const createUser = await User.create({
    //             username: username.trim(),
    //             email: email.trim(),
    //             password: password.trim(), // Mongoose middleware handles hashing
    //             status: 'pending',
    //             verified : false
    //         });
    

    //         this.sendOTPVerification({})
    //         await sellerCustomerModel.create({ myId: createUser.id });
    
    
    //         responseReturn(res, 201, { message: 'Registration Success'});
    //     } catch (error) {
    //         console.log(error.message);
    //         responseReturn(res, 500, { error: 'Server error, please try again later.' });
    //     }
    // };
    
    // sendOTPVerification = async ({_id, email}, res) => {
    //     try{
    //         const otp = `${Math.floor(1000 + Math.random()* 9000)}`

    //                 const mailOptions = {
    //                     from: process.env.AUTH_EMAIL,
    //                     to: email,
    //                     subject: "Verify Your Email",
    //                     html: `<p>Enter the ${otp} in the app to verify your email address and complete the signup process.</p>
    //                            <p>This OTP will expire in 1 hour.</p>`
                            
    //                 }

    //                 const saltRounds = 10;
    //                 const hashedOTP = await bcrypt.hash(otp, saltRounds);
                    
    //                const newOTPVerification = await new UserVerification({
    //                     userId: _id,
    //                     otp: hashedOTP,
    //                     createdAt : Date.now(),
    //                     expiresAt : Date.now() + 3600000
    //                 })

    //                 await newOTPVerification.save()
    //                 await transporter.sendMail(mailOptions);

    //                 responseReturn(res, 200, {message: 'Login Success', data: {userId: _id, email} });


    //     }catch(error){
    //         responseReturn(res, 500, { error: 'Server error, please try again later.' });

    //     }
    // }
    trader_register = async (req, res) => {
        const { username, email, password } = req.body;
    
        // Basic validation
        if (!username || !email || !password) {
            return responseReturn(res, 400, { error: "All fields are required." });
        }
    
        if (username.trim().length < 3) {
            return responseReturn(res, 400, { error: "Username must be at least 3 characters long." });
        }
    
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email.trim())) {
            return responseReturn(res, 400, { error: "Invalid email format." });
        }
    
        if (password.length < 6) {
            return responseReturn(res, 400, { error: "Password must be at least 6 characters long." });
        }
    
        try {
            // Check if the email already exists
            const existingUserByEmail = await User.findOne({ email: email.trim() });
            if (existingUserByEmail) {
                return responseReturn(res, 400, { error: "Email already exists." });
            }
    
            // Check if the username already exists
            const existingUserByUsername = await User.findOne({ username: username.trim() });
            if (existingUserByUsername) {
                return responseReturn(res, 400, { error: "Username already taken." });
            }
    
            const createUser = await User.create({
                username: username.trim(),
                email: email.trim(),
                password: password.trim(), // Mongoose middleware handles hashing
                status: "pending",
                verified: false,
            });
    
            await sellerCustomerModel.create({ myId: createUser.id });
    

            // Send OTP for email verification (response is sent inside this function)
            return await this.sendOTPVerification(createUser, res);
    
        } catch (error) {
            console.error("Error in trader_register:", error.message);
            return responseReturn(res, 500, { error: "Server error, please try again later." });
        }
    };
    
    
    sendOTPVerification = async (user, res) => {
        try {
            const { _id, email } = user;
            const otp = `${Math.floor(1000 + Math.random() * 9000)}`;
    
            const mailOptions = {
                from: process.env.AUTH_EMAIL,
                to: email,
                subject: "Verify Your Email",
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto; padding: 20px; border: 1px solid #ddd; border-radius: 10px; background-color: #f9f9f9;">
                        <h2 style="color: #2c3e50; text-align: center;">Email Verification</h2>
                        <p style="font-size: 16px; color: #333; text-align: center;">
                            Enter the verification code below to complete your signup process.
                        </p>
                        <div style="text-align: center; margin: 20px 0;">
                            <span style="display: inline-block; font-size: 24px; font-weight: bold; color: #d35400; padding: 10px 20px; border: 2px dashed #d35400; border-radius: 5px;">${otp}</span>
                        </div>
                        <p style="font-size: 14px; color: #555; text-align: center;">
                            This OTP will expire in <strong>1 hour</strong>.
                        </p>
                        <hr style="border: none; border-top: 1px solid #ddd;">
                        <p style="font-size: 12px; color: #999; text-align: center;">
                            If you didn't request this, please ignore this email.
                        </p>
                    </div>
                `,
            };
            
    
            const saltRounds = 10;
            const hashedOTP = await bcrypt.hash(otp, saltRounds);
    
            const newOTPVerification = new UserVerification({
                userId: _id,
                otp: hashedOTP,
                createdAt: Date.now(),
                expiresAt: Date.now() + 3600000,
            });
    
            await newOTPVerification.save();
            await transporter.sendMail(mailOptions);



                const authToken = await createToken({
                            id: _id,
                            email: email,
                        });
                
                        res.cookie('authUserToken', authToken, {
                            expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
                        });
    
            return responseReturn(res, 200, { message: "OTP Sent Successfully", data: { userId: _id, email },authToken });
    
        } catch (error) {
            console.error("Error in sendOTPVerification:", error.message);
            return responseReturn(res, 500, { error: "Server error, please try again later." });
        }
    };

    hashOTP = async (otp) => {
        const saltRounds = 10;
        const hashedOTP = await bcrypt.hash(otp, saltRounds);
        console.log("Hashed OTP:", hashedOTP);
        return hashedOTP;
    };
    
    consumer_verify = async (req, res) => {
        console.log("ASdasdasdasd")
        try {
            let { userId, otp } = req.body;

            console.log(req.body)
            if (!userId || !otp) {
                return responseReturn(res, 403, { redirect: 0, error: 'EMPTY OTP DETAILS ARE NOT ALLOWED' });
            } else {
                const userOTPVerificationRecords = await UserVerification.find({ userId });
    
                if (userOTPVerificationRecords.length <= 0) {
                    return responseReturn(res, 403, { redirect: 0, error: 'THE ACCOUNT IS INVALID' });
                } else {
                    const { expiresAt } = userOTPVerificationRecords[0];
                    const hashedOTP = userOTPVerificationRecords[0].otp;

                    this.hashOTP(hashedOTP)
                    console.log("-----------------??")
                   
    
                    console.log("Received OTP:", otp);
                    console.log("Expected Hashed OTP:", hashedOTP);
    
                    if (expiresAt < Date.now()) {
                        await UserVerification.deleteMany({ userId });
                        return responseReturn(res, 403, { redirect: 0, error: 'THE CODE HAS ALREADY EXPIRED' });
                    } else {
                        const validOTP = await bcrypt.compare(otp, hashedOTP);
    
                        if (!validOTP) {
                            return responseReturn(res, 403, { redirect: 0, error: 'THE OTP CODE IS INVALID' });
                        } else {
                            await User.updateOne({ _id: userId }, { verified: true, status:"active" });
                            await UserVerification.deleteMany({ userId });


                            const currentUser = await User.findOne({ _id: userId });

                            
                            
                            const token = await createToken({
                                id: currentUser.id,
                                username: currentUser.username,
                                email: currentUser.email,
                                method: currentUser.method
                            });
                
                            res.cookie('userToken', token, {
                                expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
                            });
                            // responseReturn(res, 201, { message: 'Registration Success', token });
    
                            return responseReturn(res, 200, { message: "User Verified Successfully" , token });
                        }
                    }
                }
            }
        } catch (error) {
            console.error("Error in consumer_verify:", error.message);
            return responseReturn(res, 500, { error: "Server error, please try again later." });
        }
    };
    
    resendOTP = async (req, res) => {


        console.log(req.body)
        try {
            const { email } = req.body;
    
            if (!email) {
                return responseReturn(res, 400, { error: "Email is required." });
            }
    
            // Check if the user exists
            const user = await User.findOne({ email });
            if (!user) {
                return responseReturn(res, 400, { error: "User not found." });
            }
    
            // Check if user is already verified
            if (user.verified) {
                return responseReturn(res, 400, { error: "User is already verified." });
            }
    
            // Remove any existing OTP records
            await UserVerification.deleteMany({ userId: user._id });
    
            // Send a new OTP
            return await this.sendOTPVerification(user, res);
    
        } catch (error) {
            console.error("Error in resendOTP:", error.message);
            return responseReturn(res, 500, { error: "Server error, please try again later." });
        }
    };
    




    // sendVerificationEmail = ({ _id, email }, res) => {
    //     const currentUrl = "https://whattsmysplit-backend.onrender.com//";
    //     // const currentUrl = "https://wattsmysplit-backend.onrender.com/";
    //     const uniqueString = uuidv4() + _id;
    
    //     const mailOptions = {
    //         from: process.env.AUTH_EMAIL,
    //         to: email,
    //         subject: "Verify Your Email",
    //         html: `<p>Verify your email address to complete the signup and log in to your account.</p>
    //                <p>This link expires in 6 hours.</p>
    //                <p>Press <a href="${currentUrl + "user/verify/" + _id + "/" + uniqueString}">here</a> to proceed.</p>`,
    //     }
    
    //     bcrypt.hash(uniqueString, 10)
    //         .then((hashedUniqueString) => {
    //             const newVerification = new UserVerification({
    //                 userId: _id,
    //                 uniqueString: hashedUniqueString,
    //                 createdAt: Date.now(),
    //                 expiresAt: Date.now() + 21600000, // 6 hours
    //             });
    
    //             return newVerification.save();
    //         })
    //         .then(() => transporter.sendMail(mailOptions))
    //         .then(() => {
    //             res.status(200).json({
    //                 status: "Pending",
    //                 message: "Email verification sent"
    //             });
    //         })
    //         .catch((error) => {
    //             console.log(error);
    //             res.status(500).json({
    //                 status: "Failed",
    //                 message: "Email verification failed"
    //             });
    //         });
    // }



    //     sendVerificationEmail = ({ _id, email }, res) => {
    //     const currentUrl = "https://whattsmysplit-backend.onrender.com//";
    //     // const currentUrl = "https://wattsmysplit-backend.onrender.com/";
    //     const uniqueString = uuidv4() + _id;
    
    //     const mailOptions = {
    //         from: process.env.AUTH_EMAIL,
    //         to: email,
    //         subject: "Verify Your Email",
    //         html: `<p>Verify your email address to complete the signup and log in to your account.</p>
    //                <p>This link expires in 6 hours.</p>
    //                <p>Press <a href="${currentUrl + "user/verify/" + _id + "/" + uniqueString}">here</a> to proceed.</p>`,
    //     }
    
    //     bcrypt.hash(uniqueString, 10)
    //         .then((hashedUniqueString) => {
    //             const newVerification = new UserVerification({
    //                 userId: _id,
    //                 uniqueString: hashedUniqueString,
    //                 createdAt: Date.now(),
    //                 expiresAt: Date.now() + 21600000, // 6 hours
    //             });
    
    //             return newVerification.save();
    //         })
    //         .then(() => transporter.sendMail(mailOptions))
    //         .then(() => {
    //             res.status(200).json({
    //                 status: "Pending",
    //                 message: "Email verification sent"
    //             });
    //         })
    //         .catch((error) => {
    //             console.log(error);
    //             res.status(500).json({
    //                 status: "Failed",
    //                 message: "Email verification failed"
    //             });
    //         });
    // }




    trader_login = async (req, res) => {
        console.log("LOGIN")
        const { email, password } = req.body;
    
        try {
            const user = await User.findOne({ email }).select('+password'); // Ensure password is retrieved
    
            if (user) {
                if (user.status !== 'active') {
                    return responseReturn(res, 403, { redirect: 1, error: 'Account is not active. Please contact support.' });
                }
    
                const match = await bcrypt.compare(password, user.password); // Compare entered password with stored hash
    
                if (match) {
                    const payload = {
                        id: user.id,
                        username: user.username,
                        email: user.email,
                        role: user.role,
                    };
    
                    const token = await createToken(payload);
    
                    res.cookie('userToken', token, {
                        expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
                        httpOnly: true
                    });
    
                    responseReturn(res, 200, { redirect: 0, token, message: 'Login Success' });
                } else {
                    responseReturn(res, 401, { redirect: 0, error: 'Invalid Credentials, Please try Again' });
                }
            } else {
                responseReturn(res, 404, { redirect: 0, error: 'Credential not found' });
            }
        } catch (error) {
            console.error('Login Error:', error);
            responseReturn(res, 500, { redirect: 0, error: 'Server error, please try again later.' });
        }
    };
    
    // trader_register = async (req, res) => {
    //     const { username, email, password } = req.body;
    //     console.log(req.body)

        
    //     try {
    //         const user = await User.findOne({ email });
    //         if (user) {
    //             responseReturn(res, 404, { error: 'Credentials Already Exists' });
    //         } else {
    //             const createUser = await User.create({
    //                 username: username.trim(),
    //                 email: email.trim(),
    //                 password: await bcrypt.hash(password, 10),
    //                 method: 'manually'
    //             });

    //             // await sellerCustomerModel.create({
    //             //     myId: createUser.id
    //             // });

    //             const token = await createToken({
    //                 id: createUser.id,
    //                 username: createUser.username,
    //                 email: createUser.email,
    //                 method: createUser.method
    //             });

    //             res.cookie('userToken', token, {
    //                 expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    //             });
    //             responseReturn(res, 201, { message: 'Registration Success', token });
    //         }
    //     } catch (error) {
    //         console.log(error.message);
    //         responseReturn(res, 500, { error: 'Server error, please try again later.' });
    //     }
    // }


    // trader_login = async (req, res) => {
    //     console.log("LOGIN")
    //     const { email, password } = req.body;
    //     console.log(req.body)
    
    //     try {
    //         const user = await User.findOne({ email }).select('+password');
    
    //         if (user) {
    //             if (user.status !== 'active') {
    //                 return responseReturn(res, 403, { redirect: 1, error: 'Account is not active. Please contact support.' });
    //             }
    
    //             const match = await bcrypt.compare(password, user.password);
    
    //             if (match) {
    //                 const payload = {
    //                     id: user.id,
    //                     username: user.username,
    //                     email: user.email,
    //                     role: user.role,
    //                 };
    
    //                 const token = await createToken(payload);
    
    //                 res.cookie('userToken', token, {
    //                     expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    //                     httpOnly: true,
    //                     secure: process.env.NODE_ENV === 'production',
    //                 });
    
    //                 responseReturn(res, 200, { redirect: 0, token, message: 'Login Success' });
    //             } else {
    //                 responseReturn(res, 401, { redirect: 0, error: 'Invalid Credentials, Please try Again 01' });
    //             }
    //         } else {
    //             responseReturn(res, 404, { redirect: 0, error: 'Credential not found' });
    //         }
    //     } catch (error) {
    //         console.error('Login Error:', error);
    //         responseReturn(res, 500, { redirect: 0, error: 'Server error, please try again later.' });
    //     }
    // }

    trader_changePassword = async (req, res) => {
        const { userId, currentPassword, newPassword, confirmPassword } = req.body;
    
        try {
            if (!userId || !currentPassword || !newPassword || !confirmPassword) {
                return responseReturn(res, 400, { error: 'All fields are required.' });
            }
    
            if (newPassword !== confirmPassword) {
                return responseReturn(res, 400, { error: 'Passwords do not match.' });
            }
    
            const user = await User.findById(userId).select('+password');
            if (!user) {
                return responseReturn(res, 404, { error: 'User not found.' });
            }
    
            const isMatch = await bcrypt.compare(currentPassword, user.password);
            if (!isMatch) {
                return responseReturn(res, 401, { error: 'Current password is incorrect.' });
            }
    
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(newPassword, salt);
    
            user.password = hashedPassword;
            await user.save();
    
            res.cookie('userToken', null, {
                expires: new Date(Date.now()),
                httpOnly: true
            });
    
            responseReturn(res, 200, { message: 'Password changed successfully. Please log in again.' });
        } catch (error) {
            console.error('Change Password Error:', error);
            responseReturn(res, 500, { error: 'An error occurred. Please try again later.' });
        }
    }

    trader_logout = async (req, res) => {
        try {
            res.cookie('userToken', null, {
                expires: new Date(Date.now()),
                httpOnly: true
            });
    
            responseReturn(res, 200, {
                message: 'Logged out Successfully'
            });
        } catch (error) {
            responseReturn(res, 500, {
                error: error.message,
            });
        }
    }
}

module.exports = new traderAuthController();
