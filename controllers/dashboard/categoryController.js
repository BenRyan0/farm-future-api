const categoryModel = require("../../models/categoryModel");
const locationModel = require("../../models/locationModel");
// const additionalFeatureModel = require("../../models/additionalFeatureModel");
const { responseReturn } = require("../../utils/response");
const cloudinary = require("cloudinary").v2;
exports.cloudinary = cloudinary;
const formidable = require("formidable");
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

require("dotenv").config();

class categoryController {
  resizeImage = async (imagePath) => {
    const outputDir = path.join(__dirname, "../../uploads");
    const outputFilePath = path.join(
      outputDir,
      "resized_" + path.basename(imagePath)
    );

    // Ensure the output directory exists
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    await sharp(imagePath)
      .resize(800, 800) // Adjust the width and height as needed
      .toFile(outputFilePath);
    return outputFilePath;
  };




  add_category = async (req, res) => {
    const form = new formidable.IncomingForm();
    form.parse(req, async (err, fields, files) => {
      if (err) {
        return responseReturn(res, 404, { error: "Form parsing error" });
      } else {
        console.log("Form parsed successfully");
        let { name } = fields;
        let { image } = files;
        console.log(name)
        if (!name || !image) {
          return responseReturn(res, 400, {
            error: "Name or image not provided",
          });
        }
        name = name.trim();
        const slug = name.split(" ").join("-");
  
        // Check if the category already exists
        const existingCategory = await categoryModel.findOne({ name });
        if (existingCategory) {
          return responseReturn(res, 409, { error: "Category already exists" });
        }
  
        cloudinary.config({
          cloud_name: process.env.cloud_name,
          api_key: process.env.api_key,
          api_secret: process.env.api_secret,
          secure: true,
        });
  
        try {
          const resizedImagePath = await this.resizeImage(
            image.filepath || image.path
          );
          console.log(`Uploading resized image: ${resizedImagePath}`);
          const result = await cloudinary.uploader.upload(resizedImagePath, {
            folder: "categories",
            timeout: 60000,
          });
          console.log("Image upload result: ", result);
  
          // Delete the resized image after upload to Cloudinary
          fs.unlinkSync(resizedImagePath);
  
          if (result) {
            const category = await categoryModel.create({
              name,
              slug,
              image: result.url,
            });
            return responseReturn(res, 201, {
              category,
              message: "Category added successfully",
            });
          } else {
            return responseReturn(res, 500, { error: "Image upload failed" });
          }
        } catch (error) {
          console.error("Error Here", error);
          return responseReturn(res, 500, { error: "Internal server error" });
        }
      }
    });
  };

  delete_category = async (req, res) => {
    const { id } = req.params; // Assuming category ID is passed in the route parameters
    const { name } = req.body; // Alternatively, category name can be passed in the body
  
    if (!id && !name) {
      return responseReturn(res, 400, { error: "Category ID or name must be provided" });
    }
  
    try {
      // Find the category by ID or name
      const category = await categoryModel.findOne(id ? { _id: id } : { name });
      if (!category) {
        return responseReturn(res, 404, { error: "Category not found" });
      }
  
      // Extract image URL from the category
      const imageUrl = category.image;
      const publicId = imageUrl
        .split("/")
        .pop()
        .split(".")[0]; // Extract public ID from the Cloudinary URL
  
      cloudinary.config({
        cloud_name: process.env.cloud_name,
        api_key: process.env.api_key,
        api_secret: process.env.api_secret,
        secure: true,
      });
  
      // Remove the image from Cloudinary
      try {
        await cloudinary.uploader.destroy(`categories/${publicId}`);
        console.log(`Image with public ID ${publicId} deleted successfully from Cloudinary.`);
      } catch (imageError) {
        console.error("Error deleting image from Cloudinary:", imageError);
      }
  
      // Delete the category from the database
      await categoryModel.deleteOne({ _id: category._id });
  
      // Fetch all remaining categories
      const remainingCategories = await categoryModel.find();
      console.log("--------------------------------------->>>")
      console.log(remainingCategories)
  
      return responseReturn(res, 200, {
        message: "Category deleted successfully",
        categories: remainingCategories,
      });
    } catch (error) {
      console.error("Error deleting category:", error);
      return responseReturn(res, 500, { error: "Internal server error" });
    }
  };
  location_delete = async (req, res) => {
    const { id } = req.params; // Get location ID from route parameters
    const { name } = req.body; // Alternatively, get name from body
  
    if (!id && !name) {
      return responseReturn(res, 400, { error: "Location ID or name must be provided" });
    }
  
    try {
      // Find location by ID or name
      const location = await locationModel.findOne(id ? { _id: id } : { name });
      if (!location) {
        return responseReturn(res, 404, { error: "Location not found" });
      }
  
      // Extract image URL from the location
      const imageUrl = location.image;
      if (imageUrl) {
        const publicId = imageUrl.split("/").slice(-2).join("/").split(".")[0]; // Extract Cloudinary public ID
        
        try {
          await cloudinary.uploader.destroy(publicId);
          console.log(`Image deleted successfully from Cloudinary: ${publicId}`);
        } catch (imageError) {
          console.error("Error deleting image from Cloudinary:", imageError);
        }
      }
  
      // Delete the location from the database
      await locationModel.deleteOne({ _id: location._id });
  
      // Fetch all remaining locations
      const remainingLocations = await locationModel.find();
  
      return responseReturn(res, 200, {
        message: "Location deleted successfully",
        locations: remainingLocations,
      });
    } catch (error) {
      console.error("Error deleting location:", error);
      return responseReturn(res, 500, { error: "Internal server error" });
    }
  };
  
  
  

  additional_feature_add = async (req, res) => {
    const form = new formidable.IncomingForm();
    form.parse(req, async (err, fields, files) => {
      if (err) {
        return responseReturn(res, 404, { error: "Form parsing error" });
      } else {
        console.log("Form parsed successfully");
        let { name } = fields;
        let { description } = fields;
        let { image } = files;
        if (!name || !image) {
          return responseReturn(res, 400, {
            error: "Name or image not provided",
          });
        }
        name = name.trim();
        const slug = name.split(" ").join("-");
  
        // Check if the category already exists
        const existingAdditionalFeature = await additionalFeatureModel.findOne({ name });
        if (existingAdditionalFeature) {
          return responseReturn(res, 409, { error: "Additional Features is already added" });
        }
  
        cloudinary.config({
          cloud_name: process.env.cloud_name,
          api_key: process.env.api_key,
          api_secret: process.env.api_secret,
          secure: true,
        });
  
        try {
          const resizedImagePath = await this.resizeImage(
            image.filepath || image.path
          );
          console.log(`Uploading resized image: ${resizedImagePath}`);
          const result = await cloudinary.uploader.upload(resizedImagePath, {
            folder: "additionalFeatures",
            timeout: 60000,
          });
          console.log("Image upload result: ", result);
  
          // Delete the resized image after upload to Cloudinary
          fs.unlinkSync(resizedImagePath);
  
          if (result) {
            const additionalFeature = await additionalFeatureModel.create({
              name,
              slug,
              description,
              image: result.url,
            });
            return responseReturn(res, 201, {
              additionalFeature,
              message: "Additional Feature added successfully",
            });
          } else {
            return responseReturn(res, 500, { error: "Image upload failed" });
          }
        } catch (error) {
          console.error("Error Here", error);
          return responseReturn(res, 500, { error: "Internal server error" });
        }
      }
    });
  };


  edit_category = async (req, res) => {
    const form = new formidable.IncomingForm();
    
    form.parse(req, async (err, fields) => {
        if (err) {
            return responseReturn(res, 400, { error: "Form parsing error" });
        }
        
        let { id, name } = fields;
        console.log(fields)

        try {
            const category = await categoryModel.findById(id);
            if (!category) {
                return responseReturn(res, 404, { error: "Category not found" });
            }
            
            if (name) {
                name = name.trim();
                category.name = name;
                category.slug = name.split(" ").join("-");
            }

            await category.save();
            return responseReturn(res, 200, { category, message: "Category updated successfully" });
        } catch (error) {
            console.error(error.message);
            return responseReturn(res, 500, { error: "Internal server error" });
        }
    });
};

edit_category_image = async (req, res) => {
    const form = new formidable.IncomingForm();
    form.parse(req, async (err, fields, files) => {
        if (err) {
            return responseReturn(res, 400, { error: "Form parsing error" });
        }

        const { categoryId, oldImage } = fields;
        const { newImage } = files;

        if (!categoryId) {
            return responseReturn(res, 400, { error: "Commodity ID is required" });
        }

        try {
            const category = await categoryModel.findById(categoryId);
            if (!category ) {
                return responseReturn(res, 404, { error: "category not found" });
            }

            // Cloudinary configuration
            cloudinary.config({
                cloud_name: process.env.CLOUD_NAME,
                api_key: process.env.API_KEY,
                api_secret: process.env.API_SECRET,
                secure: true,
            });

            let imageUrl = category.image; // Keep existing image by default
            if (newImage && newImage.filepath) {
                try {
                    const result = await cloudinary.uploader.upload(newImage.filepath, {
                        folder: "categories",
                        timeout: 60000,
                    });
                    imageUrl = result.url;

                    // Delete old image from Cloudinary if it exists
                    if (oldImage) {
                        const publicId = oldImage.split("/").pop().split(".")[0];
                        await cloudinary.uploader.destroy(`categories/${publicId}`);
                    }
                } catch (uploadError) {
                    console.error("Image upload error:", uploadError);
                    return responseReturn(res, 500, { error: "Image upload failed" });
                }
            }

            category.image = imageUrl;
            await category.save();

            return responseReturn(res, 200, {
                category,
                message: "Category updated successfully",
            });
        } catch (error) {
            console.error("Server error:", error);
            return responseReturn(res, 500, { error: "Internal server error" });
        }
    });
}

// edit_category_image = async (req, res) => {
//   const form = new formidable.IncomingForm();
//   console.log("Image UPDATE CATEGORY")
  
//   form.parse(req, async (err, fields, files) => {
//       if (err) {
//           return responseReturn(res, 400, { error: "Form parsing error" });
//       }
      
//       const { oldImage } = fields;
//       // let id = {commodityId} = fields;
//       // const { id: commodityId} = fields;
//       const { newImage } = files;

//       if (!id) {
//           return responseReturn(res, 400, { error: "Category ID is required" });
//       }

//       try {
//           const category = await categoryModel.findById(id);
//           if (!category) {
//               return responseReturn(res, 404, { error: "Category not found" });
//           }

//           // Cloudinary configuration
//       // Cloudinary configuration
//       cloudinary.config({
//         cloud_name: process.env.CLOUD_NAME,
//         api_key: process.env.API_KEY,
//         api_secret: process.env.API_SECRET,
//         secure: true,
//     });

//           let imageUrl = category.image; // Keep existing image by default
//           if (newImage && newImage.filepath) {
//               try {
//                   const result = await cloudinary.uploader.upload(newImage.filepath, {
//                       folder: "categories",
//                       timeout: 60000,
//                   });
//                   imageUrl = result.url;

//                   // Delete old image from Cloudinary if it exists
//                   if (oldImage) {
//                       const publicId = oldImage.split("/").pop().split(".")[0];
//                       await cloudinary.uploader.destroy(`categories/${publicId}`);
//                   }
//               } catch (uploadError) {
//                   console.error("Image upload error:", uploadError);
//                   return responseReturn(res, 500, { error: "Image upload failed" });
//               }
//           }

//           category.image = imageUrl;
//           await category.save();

//           return responseReturn(res, 200, {
//               category,
//               message: "Category image updated successfully",
//           });
//       } catch (error) {
//           console.error("Server error:", error);
//           return responseReturn(res, 500, { error: "Internal server error" });
//       }
//   });
// };

  // deleteAdditionalFeature = async (req, res) => {
  //   const { id } = req.params; // Get the ID of the feature to delete from the request parameters
  
  //   if (!id) {
  //     return responseReturn(res, 400, { error: "Feature ID is required" });
  //   }
  
  //   try {
  //     // Find the feature by ID
  //     const additionalFeature = await additionalFeatureModel.findById(id);
  //     if (!additionalFeature) {
  //       return responseReturn(res, 404, { error: "Additional Feature not found" });
  //     }
  
  //     // Delete the image from Cloudinary
  //     const cloudinaryResponse = await cloudinary.uploader.destroy(
  //       additionalFeature.image.split('/').pop().split('.')[0], // Extract the public ID from the image URL
  //       { folder: 'additionalFeatures' }
  //     );
  
  //     if (cloudinaryResponse.result !== 'ok') {
  //       console.error('Failed to delete image from Cloudinary', cloudinaryResponse);
  //     }
  
  //     // Delete the additional feature from the database
  //     await additionalFeatureModel.deleteOne({ _id: id });
  
  //     return responseReturn(res, 200, {
  //       message: "Additional Feature deleted successfully",
  //     });
  //   } catch (error) {
  //     console.error("Error Here", error);
  //     return responseReturn(res, 500, { error: "Internal server error" });
  //   }
  // };
  
  deleteAdditionalFeature = async (req, res) => {
      const { id } = req.params; // Get the ID of the feature to delete from the request parameters
      // const { name } = req.body; // Optionally, name can be passed in the body
      console.log(id)
      console.log(id)
    
      if (!id) {
        console.log("01")
        return responseReturn(res, 400, { error: "Additional Feature ID or name must be provided" });
      }
    
      try {
        // Find the additional feature by ID or name
        const additionalFeature = await additionalFeatureModel.findOne({ _id: id });
        console.log(additionalFeature)
        if (!additionalFeature) {
          return responseReturn(res, 404, { error: "Additional Feature not found" });
        }
    
        // Extract image URL and public ID from the additional feature
        const imageUrl = additionalFeature.image;
        const publicId = imageUrl
        .split("/")
        .pop()
        .split(".")[0]; // Extract public ID from the Cloudinary URL // Extract public ID from the URL (2nd to last segment)
    
        cloudinary.config({
          cloud_name: process.env.cloud_name,
          api_key: process.env.api_key,
          api_secret: process.env.api_secret,
          secure: true,
        });
    
        // Remove the image from Cloudinary
        try {
          const cloudinaryResponse = await cloudinary.uploader.destroy(`additionalFeatures/${publicId}`);
          
          if (cloudinaryResponse.result !== 'ok') {
            console.error(`Failed to delete image with public ID ${publicId} from Cloudinary. Response: ${JSON.stringify(cloudinaryResponse)}`);
          } else {
            console.log(`Image with public ID ${publicId} deleted successfully from Cloudinary.`);
          }
        } catch (imageError) {
          console.error("Error deleting image from Cloudinary:", imageError);
        }
    
        // Delete the additional feature from the database
        await additionalFeatureModel.deleteOne({ _id: additionalFeature._id });
    
        // Fetch all remaining additional features
        const remainingFeatures = await additionalFeatureModel.find();
    
        return responseReturn(res, 200, {
          message: "Additional Feature deleted successfully",
          additionalFeatures: remainingFeatures,
        });
      } catch (error) {
        console.error("Error deleting additional feature:", error);
        return responseReturn(res, 500, { error: "Internal server error" });
      }
    };
  get_category = async (req, res) => {
    const { page, searchValue, parPage } = req.query;

    try {
      let skipPage = "";
      if (parPage && page) {
        skipPage = parseInt(parPage) * (parseInt(page) - 1);
      }
      if (searchValue && page && parPage) {
        const categories = await categoryModel
          .find({
            $text: { $search: searchValue },
          })
          .skip(skipPage)
          .limit(parPage)
          .sort({ createdAt: -1 });
        const totalCategory = await categoryModel
          .find({
            $text: { $search: searchValue },
          })
          .countDocuments();
        responseReturn(res, 200, { totalCategory, categories });
      } else if (searchValue === "" && page && parPage) {
        const categories = await categoryModel
          .find({})
          .skip(skipPage)
          .limit(parPage)
          .sort({ createdAt: -1 });
        const totalCategory = await categoryModel.find({}).countDocuments();
        responseReturn(res, 200, { totalCategory, categories });
      } else {
        const categories = await categoryModel.find({}).sort({ createdAt: -1 });
        const totalCategory = await categoryModel.find({}).countDocuments();
        responseReturn(res, 200, { totalCategory, categories });
      }
    } catch (error) {
      console.log(error.message);
    }
  };

  get_category_by_id = async (req, res) => {
    console.log("CATEGORY GET B Y ID")
    const { id } = req.params;
  
    try {
      const category = await categoryModel.findById(id);
      
      if (!category) {
        return res.status(404).json({ message: "Category not found" });
      }
  
      responseReturn(res, 200, { category });
    } catch (error) {
      console.error(error.message);
      res.status(500).json({ message: "Server error" });
    }
  };
  
  get_additional_feature = async (req, res) => {
    const { page, searchValue, parPage } = req.query;

    try {
      let skipPage = "";
      if (parPage && page) {
        skipPage = parseInt(parPage) * (parseInt(page) - 1);
      }
      if (searchValue && page && parPage) {
        const additionalFeatures = await additionalFeatureModel
          .find({
            $text: { $search: searchValue },
          })
          .skip(skipPage)
          .limit(parPage)
          .sort({ createdAt: -1 });
        const totalAdditionalFeatures = await additionalFeatureModel
          .find({
            $text: { $search: searchValue },
          })
          .countDocuments();
        responseReturn(res, 200, { totalAdditionalFeaturesy, additionalFeatures });
      } else if (searchValue === "" && page && parPage) {
        const additionalFeatures = await additionalFeatureModel
          .find({})
          .skip(skipPage)
          .limit(parPage)
          .sort({ createdAt: -1 });
        const totalAdditionalFeatures = await additionalFeatureModel.find({}).countDocuments();
        responseReturn(res, 200, { totalAdditionalFeatures, additionalFeatures });
      } else {
        const additionalFeatures = await additionalFeatureModel.find({}).sort({ createdAt: -1 });
        const totalAdditionalFeatures = await additionalFeatureModel.find({}).countDocuments();
        responseReturn(res, 200, { totalAdditionalFeatures, additionalFeatures });
      }
    } catch (error) {
      console.log(error.message);
    }
  };




  add_location = async (req, res) => {
    const form = new formidable.IncomingForm();
    form.parse(req, async (err, fields, files) => {
      if (err) {
        return responseReturn(res, 404, { error: "Form parsing error" });
      } else {
        console.log("Form parsed successfully");
  
        let { name, Street, Barangay, CityMunicipality, Province } = fields;
        console.log(fields)
        let { image } = files;
        console.log(image)
        
        // Validation check for required fields
        if (!name || !image) {
          console.log("01")
          return responseReturn(res, 400, {
            error: "Name or image not provided",
          });
        }
  
        name = name.trim();
        const slug = name.split(" ").join("-");
  
        // Check if the location already exists
        const existingLocation = await locationModel.findOne({ name });
        if (existingLocation) {
          console.log("01")
          return responseReturn(res, 409, { error: "Location already exists" });
        }
  
        cloudinary.config({
          cloud_name: process.env.cloud_name,
          api_key: process.env.api_key,
          api_secret: process.env.api_secret,
          secure: true,
        });
  
        try {
          const resizedImagePath = await this.resizeImage(image.filepath || image.path);
          console.log(`Uploading resized image: ${resizedImagePath}`);
  
          const result = await cloudinary.uploader.upload(resizedImagePath, {
            folder: "locations",  // Changed folder name to "locations" to match context
            timeout: 60000,
          });
  
          console.log("Image upload result: ", result);
  
          // Delete the resized image after upload to Cloudinary
          fs.unlinkSync(resizedImagePath);
  
          if (result) {
            const newLocation = await locationModel.create({
              name,
              slug,
              image: result.url,
              Street,
              Barangay,
              CityMunicipality,
              Province,
            });
  
            return responseReturn(res, 201, {
              location: newLocation,
              message: "Location added successfully",
            });
          } else {
            return responseReturn(res, 500, { error: "Image upload failed" });
          }
        } catch (error) {
          console.error("Error Here", error);
          return responseReturn(res, 500, { error: "Internal server error" });
        }
      }
    });
  };
  

  get_location = async (req, res) => {

    console.log("ASdasdasd")
    const { page, searchValue, parPage } = req.query;
  
    try {
      let skipPage = "";
      if (parPage && page) {
        skipPage = parseInt(parPage) * (parseInt(page) - 1);
      }
  
      if (searchValue && page && parPage) {
        const locations = await locationModel
          .find({
            $text: { $search: searchValue },
          })
          .skip(skipPage)
          .limit(parPage)
          .sort({ createdAt: -1 });
          
        const totalLocation = await locationModel
          .find({
            $text: { $search: searchValue },
          })
          .countDocuments();
  
        return responseReturn(res, 200, { totalLocation, locations });
      } else if (searchValue === "" && page && parPage) {
        const locations = await locationModel
          .find({})
          .skip(skipPage)
          .limit(parPage)
          .sort({ createdAt: -1 });
          
        const totalLocation = await locationModel.find({}).countDocuments();
  
        return responseReturn(res, 200, { totalLocation, locations });
      } else {
        const locations = await locationModel.find({}).sort({ createdAt: -1 });
        const totalLocation = await locationModel.find({}).countDocuments();
  
        return responseReturn(res, 200, { totalLocation, locations });
      }
    } catch (error) {
      console.log(error.message);
      return responseReturn(res, 500, { error: "Internal server error" });
    }
  };
  

  get_locations = async (req, res) => {
    console.log("get locations")
    try {
      const locations = await locationModel.find({}).sort({ createdAt: -1 });
      const totalLocation = await locationModel.countDocuments();
  
      return responseReturn(res, 200, { totalLocation, locations });
    } catch (error) {
      console.log(error.message);
      return responseReturn(res, 500, { error: "Internal server error" });
    }
  };

  
  get_location_by_id = async (req, res) => {
    console.log("CATEGORY GET B Y ID")
    const { id } = req.params;
  
    try {
      const location = await locationModel.findById(id);
      
      if (!location) {
        return res.status(404).json({ message: "Location not found" });
      }
  
      responseReturn(res, 200, { location });
    } catch (error) {
      console.error(error.message);
      res.status(500).json({ message: "Server error" });
    }
  };



  edit_location = async (req, res) => {
    console.log("Asdasdasdasd------------------------- ????");
    const form = new formidable.IncomingForm();

    form.parse(req, async (err, fields) => {
        if (err) {
            return responseReturn(res, 400, { error: "Form parsing error" });
        }

        let { id, name, Street, Barangay, CityMunicipality, Province } = fields;
        console.log(fields);

        try {
            const location = await locationModel.findById(id);
            if (!location) {
                return responseReturn(res, 404, { error: "Location not found" });
            }

            if (name) {
                name = name.trim();

                // Check if another location with the same name exists
                const existingLocation = await locationModel.findOne({ name, _id: { $ne: id } });
                if (existingLocation) {
                    return responseReturn(res, 400, { error: "Location name must be unique" });
                }

                location.name = name;
                location.Street = Street;
                location.Barangay = Barangay;
                location.CityMunicipality = CityMunicipality;
                location.Province = Province;
                location.slug = name.split(" ").join("-");
            }

            await location.save();
            return responseReturn(res, 200, { location, message: "Location updated successfully" });
        } catch (error) {
            console.error(error.message);
            return responseReturn(res, 500, { error: "Internal server error" });
        }
    });
};


edit_location_image = async (req, res) => {
  console.log("ASDasdasdasdasd-=-------------------??")
  const form = new formidable.IncomingForm();
  form.parse(req, async (err, fields, files) => {
      if (err) {
          return responseReturn(res, 400, { error: "Form parsing error" });
      }

      const { locationId, oldImage } = fields;
      const { newImage } = files;

      console.log(fields)

      if (!locationId) {
          return responseReturn(res, 400, { error: "Location ID is required" });
      }

      try {
          const location = await locationModel.findById(locationId);
          if (!location ) {
              return responseReturn(res, 404, { error: "location not found" });
          }

          // Cloudinary configuration
          cloudinary.config({
              cloud_name: process.env.CLOUD_NAME,
              api_key: process.env.API_KEY,
              api_secret: process.env.API_SECRET,
              secure: true,
          });

          let imageUrl = location.image; // Keep existing image by default
          if (newImage && newImage.filepath) {
              try {
                  const result = await cloudinary.uploader.upload(newImage.filepath, {
                      folder: "locations",
                      timeout: 60000,
                  });
                  imageUrl = result.url;

                  // Delete old image from Cloudinary if it exists
                  if (oldImage) {
                      const publicId = oldImage.split("/").pop().split(".")[0];
                      await cloudinary.uploader.destroy(`categories/${publicId}`);
                  }
              } catch (uploadError) {
                  console.error("Image upload error:", uploadError);
                  return responseReturn(res, 500, { error: "Image upload failed" });
              }
          }

          location.image = imageUrl;
          await location.save();

          return responseReturn(res, 200, {
              location,
              message: "Location updated successfully",
          });
      } catch (error) {
          console.error("Server error:", error);
          return responseReturn(res, 500, { error: "Internal server error" });
      }
  });
}
  
}

module.exports = new categoryController();
