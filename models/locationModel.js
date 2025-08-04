const { Schema, model } = require("mongoose");

const locationSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
    },
    image: {
      type: String,
      required: true,
    },
    slug: {
      type: String,
      required: true,
    },
    Street: {
      type: String,
      required: true,
    },
    Barangay: {
      type: String,
      required: true,
    },
    CityMunicipality: {
      type: String,
      required: true,
    },
    Province: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

locationSchema.index({
  name: "text",
});

module.exports = model("locations", locationSchema);
