

const AdminCommodityPrice = require('../../models/Commodity/adminCommodityPriceModel')
const CommodityPrice = require('../../models/Commodity/adminCommodityPriceModel')
const CleanedAdminData = require('../../models/Commodity/CleanedAdminData')
const Commodity = require('../../models/Commodity/commodityModel')
const smaLogsModel = require('../../models/Commodity/smaLogsModel')



const SellerCommodities = require("../../models/Commodity/sellerCommodities");
const SellerCommodityPrice = require("../../models/Commodity/sellerCommodityPriceModel");
const SellerCommodityPriceModel = require("../../models/Commodity/sellerCommodityPriceModel");
const mongoose = require("mongoose");

const { mongo: { ObjectId } } = require('mongoose')
const { responseReturn } = require('../../utils/response')


module.exports.get_commodity_data = async (req, res) => {
  console.log("Fetching data... ADMIN");
  try {
      const { month, endMonth, year: queryYear, commodityIds } = req.query;
      console.log(req.query);

      const year = queryYear && queryYear !== 'all' ? queryYear : null;

      // Fetch all unique years from the database (not affected by filters)
      const allYears = await CommodityPrice.distinct('week');
      const uniqueYears = [...new Set(allYears.map(week => week.split('-')[0]))].sort();

      // Fetch all commodities from the database (not affected by filters)
      const allCommodities = await Commodity.find();
      const commodities = allCommodities.map(commodity => ({
          id: commodity._id,
          name: commodity.name
      }));

      // Month Mapping
      const monthMap = {
          "January": "01", "February": "02", "March": "03", "April": "04",
          "May": "05", "June": "06", "July": "07", "August": "08",
          "September": "09", "October": "10", "November": "11", "December": "12"
      };
      const reverseMonthMap = Object.fromEntries(Object.entries(monthMap).map(([k, v]) => [v, k]));

      // Construct Filters for fetching price data
      const weekFilter = year ? { week: { $regex: new RegExp(`^${year}`) } } : {};
      let selectedCommodities = [];

      if (commodityIds) {
          selectedCommodities = Array.isArray(commodityIds) ? commodityIds : [commodityIds];
      }
      const commodityFilter = selectedCommodities.length ? { commodity: { $in: selectedCommodities } } : {};

      // Fetch filtered price data
      const allPriceData = await CommodityPrice.find({ ...weekFilter, ...commodityFilter })
          .populate('commodity')
          .sort({ week: 1 });

      if (!allPriceData.length) {
          return res.status(404).json({ message: 'No price data found for the selected commodities' });
      }

      const commodityGroups = {};
      allPriceData.forEach(item => {
          if (item.commodity) {
              const commodityName = item.commodity.name;
              if (!commodityGroups[commodityName]) {
                  commodityGroups[commodityName] = [];
              }
              commodityGroups[commodityName].push(item);
          }
      });

      let sortedCommodities = Object.keys(commodityGroups).sort();
      if (selectedCommodities.length === 1) {
          const selectedCommodity = commodities.find(c => c.id.toString() === selectedCommodities[0]);
          sortedCommodities = selectedCommodity ? [selectedCommodity.name] : [];
      }

      const chartData = sortedCommodities.map(commodityName => {
          const priceData = commodityGroups[commodityName];

          if (!month) {
              // **Only Year is Provided** → Calculate Monthly Averages
              const monthlyData = {};
              priceData.forEach(item => {
                  const weekInfo = item.week.split('-');
                  const monthName = weekInfo[1];
                  const monthNumber = monthMap[monthName] || '01';

                  if (!monthlyData[monthNumber]) {
                      monthlyData[monthNumber] = { total: 0, count: 0 };
                  }
                  monthlyData[monthNumber].total += item.price;
                  monthlyData[monthNumber].count += 1;
              });

              return {
                  label: commodityName,
                  data: Object.keys(monthlyData).map(monthNumber => ({
                      label: `${year}-${monthNumber}`,
                      value: monthlyData[monthNumber].total / monthlyData[monthNumber].count
                  })).sort((a, b) => a.label.localeCompare(b.label))
              };

          } else if (endMonth) {
              // **Year and Month Range Provided** → Aggregate Monthly Data within Range
              const start = parseInt(month);
              const end = parseInt(endMonth);

              const monthlyData = {};
              priceData.forEach(item => {
                  const weekInfo = item.week.split('-');
                  const monthName = weekInfo[1];
                  const monthNumber = monthMap[monthName] || '01';
                  const monthInt = parseInt(monthNumber);

                  if (monthInt >= start && monthInt <= end) {
                      if (!monthlyData[monthNumber]) {
                          monthlyData[monthNumber] = { total: 0, count: 0 };
                      }
                      monthlyData[monthNumber].total += item.price;
                      monthlyData[monthNumber].count += 1;
                  }
              });

              return {
                  label: commodityName,
                  data: Object.keys(monthlyData).map(monthNumber => ({
                      label: `${year}-${monthNumber}`,
                      value: monthlyData[monthNumber].total / monthlyData[monthNumber].count
                  })).sort((a, b) => a.label.localeCompare(b.label))
              };

          } else {
              // **Year and Month Provided** → Weekly Data Included
              return {
                  label: commodityName,
                  data: priceData
                      .filter(item => item.week.includes(reverseMonthMap[month]))
                      .map(item => {
                          const weekInfo = item.week.split('-');
                          const weekNumber = weekInfo[2].replace('Week', 'W');

                          return {
                              label: `${year}-${month}-${weekNumber}`,
                              value: item.price,
                          };
                      }).sort((a, b) => a.label.localeCompare(b.label))
              };
          }
      });

      return res.status(200).json({
          chartData,
          commodityData: allPriceData, // Raw commodity price data
          years: uniqueYears, // ✅ Now includes ALL available years in the database
          commodities // ✅ Now includes ALL available commodities in the database
      });

  } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Server error' });
  }
};
module.exports.get_commodity_data1 = async (req, res) => {
  console.log("Fetching data... ADMIN");
  try {
      const { month, endMonth, year: queryYear, commodityIds } = req.query;
      console.log(req.query);

      const year = queryYear && queryYear !== 'all' ? queryYear : null;

      // Fetch all unique years from the database
      const allYears = await CleanedAdminData.distinct('week');
      const uniqueYears = [...new Set(allYears.map(week => week.split('-')[0]))].sort();

      // Fetch all commodities from the database
      const allCommodities = await Commodity.find();
      const commodities = allCommodities.map(commodity => ({
          id: commodity._id,
          name: commodity.name
      }));

      // Create a mapping of commodity IDs to names
      const commodityMap = Object.fromEntries(allCommodities.map(commodity => [commodity._id.toString(), commodity.name]));

      // Month Mapping
      const monthMap = {
          "January": "01", "February": "02", "March": "03", "April": "04",
          "May": "05", "June": "06", "July": "07", "August": "08",
          "September": "09", "October": "10", "November": "11", "December": "12"
      };
      const reverseMonthMap = Object.fromEntries(Object.entries(monthMap).map(([k, v]) => [v, k]));

      // Construct Filters for fetching price data
      const weekFilter = year ? { week: { $regex: new RegExp(`^${year}`) } } : {};
      let selectedCommodities = [];

      if (commodityIds) {
          selectedCommodities = Array.isArray(commodityIds) ? commodityIds : [commodityIds];
      }
      const commodityFilter = selectedCommodities.length ? { commodity: { $in: selectedCommodities } } : {};

      // Fetch filtered price data
      const allPriceData = await CleanedAdminData.find({ ...weekFilter, ...commodityFilter })
          .populate('commodity')
          .sort({ week: 1 });

      if (!allPriceData.length) {
          return res.status(404).json({ message: 'No price data found for the selected commodities' });
      }

      const commodityGroups = {};
      allPriceData.forEach(item => {
          if (item.commodity) {
              const commodityName = item.commodity.name;
              if (!commodityGroups[commodityName]) {
                  commodityGroups[commodityName] = [];
              }
              commodityGroups[commodityName].push(item);
          }
      });

      let sortedCommodities = Object.keys(commodityGroups).sort();
      if (selectedCommodities.length === 1) {
          const selectedCommodity = commodities.find(c => c.id.toString() === selectedCommodities[0]);
          sortedCommodities = selectedCommodity ? [selectedCommodity.name] : [];
      }

      const chartData = sortedCommodities.map(commodityName => {
          const priceData = commodityGroups[commodityName];

          if (!month) {
              // **Only Year is Provided** → Calculate Monthly Averages
              const monthlyData = {};
              priceData.forEach(item => {
                  const weekInfo = item.week.split('-');
                  const monthName = weekInfo[1];
                  const monthNumber = monthMap[monthName] || '01';

                  if (!monthlyData[monthNumber]) {
                      monthlyData[monthNumber] = { total: 0, count: 0 };
                  }
                  monthlyData[monthNumber].total += item.cleaned_price;
                  monthlyData[monthNumber].count += 1;
              });

              return {
                  label: commodityName,
                  data: Object.keys(monthlyData).map(monthNumber => ({
                      label: `${year}-${monthNumber}`,
                      value: monthlyData[monthNumber].total / monthlyData[monthNumber].count
                  })).sort((a, b) => a.label.localeCompare(b.label))
              };

          } else if (endMonth) {
              // **Year and Month Range Provided** → Aggregate Monthly Data within Range
              const start = parseInt(month);
              const end = parseInt(endMonth);

              const monthlyData = {};
              priceData.forEach(item => {
                  const weekInfo = item.week.split('-');
                  const monthName = weekInfo[1];
                  const monthNumber = monthMap[monthName] || '01';
                  const monthInt = parseInt(monthNumber);

                  if (monthInt >= start && monthInt <= end) {
                      if (!monthlyData[monthNumber]) {
                          monthlyData[monthNumber] = { total: 0, count: 0 };
                      }
                      monthlyData[monthNumber].total += item.cleaned_price;
                      monthlyData[monthNumber].count += 1;
                  }
              });

              return {
                  label: commodityName,
                  data: Object.keys(monthlyData).map(monthNumber => ({
                      label: `${year}-${monthNumber}`,
                      value: monthlyData[monthNumber].total / monthlyData[monthNumber].count
                  })).sort((a, b) => a.label.localeCompare(b.label))
              };

          } else {
              // **Year and Month Provided** → Weekly Data Included
              return {
                  label: commodityName,
                  data: priceData
                      .filter(item => item.week.includes(reverseMonthMap[month]))
                      .map(item => {
                          const weekInfo = item.week.split('-');
                          const weekNumber = weekInfo[2].replace('Week', 'W');

                          return {
                              label: `${year}-${month}-${weekNumber}`,
                              value: item.cleaned_price,
                          };
                      }).sort((a, b) => a.label.localeCompare(b.label))
              };
          }
      });

      // Fetch SMA Logs
      const adminSmaLogs = await smaLogsModel.find({});

      // Group SMA logs using the separated commodityMap
      const smaLogsGroupedArray = Object.values(
          adminSmaLogs.reduce((acc, log) => {
              const commodityName = commodityMap[log.commodity?.toString()] || 'Unknown Commodity';
              if (!acc[commodityName]) {
                  acc[commodityName] = [];
              }
              acc[commodityName].push({
                  ...log.toObject(),
                  commodityName
              });
              return acc;
          }, {})
      );

      return res.status(200).json({
          chartData,
          commodityData: allPriceData, // Raw commodity price data
          years: uniqueYears, // ✅ Now includes ALL available years in the database
          commodities, // ✅ Now includes ALL available commodities in the database
          adminSmaLogs: smaLogsGroupedArray
      });

  } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Server error' });
  }
};
module.exports.get_seller_commodity_data = async (req, res) => {
  console.log("Fetching seller-specific commodity data...");
  try {
    const { month, endMonth, year: queryYear, commodityIds } = req.query;
    const { sellerId } = req.body;
    console.log(req.query);

    if (!sellerId) {
      return res.status(400).json({ message: "Seller ID is required" });
    }

    // Fetch commodities added by the seller
    const sellerCommodities = await SellerCommodities.findOne({ sellerId }).populate("commodities.commodityId");

    if (!sellerCommodities || sellerCommodities.commodities.length === 0) {
      return res.status(404).json({ message: "No commodities found for this seller" });
    }

    const sellerCommodityIds = sellerCommodities.commodities.map(c => c.commodityId._id);
    let selectedCommodities = [];

    if (commodityIds) {
      selectedCommodities = Array.isArray(commodityIds) ? commodityIds : [commodityIds];
    }

    const year = queryYear && queryYear !== "all" ? queryYear : null;

    // Month Mapping
    const monthMap = {
      "01": "January", "02": "February", "03": "March", "04": "April",
      "05": "May", "06": "June", "07": "July", "08": "August",
      "09": "September", "10": "October", "11": "November", "12": "December"
    };
    const reverseMonthMap = Object.fromEntries(Object.entries(monthMap).map(([k, v]) => [v, k]));

    // Construct Query Filters
    const weekFilter = year ? { week: { $regex: new RegExp(`^${year}`) } } : {};
    if (month && endMonth) {
      weekFilter.week = { $regex: new RegExp(`^${year}-(${monthMap[month]}|${monthMap[endMonth]})`) };
    } else if (month) {
      weekFilter.week = { $regex: new RegExp(`^${year}-${monthMap[month]}`) };
    }

    const commodityFilter = selectedCommodities.length
      ? { commodity: { $in: selectedCommodities } }
      : { commodity: { $in: sellerCommodityIds } };

    // Fetch Data
    const allPriceData = await SellerCommodityPrice.find({ ...weekFilter, ...commodityFilter })
      .populate("commodity")
      .sort({ week: 1 });

    if (!allPriceData.length) {
      return res.status(404).json({ message: "No price data found for the seller's commodities" });
    }

    const commodityGroups = {};
    allPriceData.forEach(item => {
      if (item.commodity) {
        const commodityName = item.commodity.name;
        if (!commodityGroups[commodityName]) {
          commodityGroups[commodityName] = [];
        }
        commodityGroups[commodityName].push(item);
      }
    });

    const sortedCommodities = Object.keys(commodityGroups).sort();

    // **Data Processing Based on Filters**
    const chartData = sortedCommodities.map(commodityName => {
      const priceData = commodityGroups[commodityName];

      if (!month) {
        // **Only Year Provided** → Calculate Monthly Averages
        const monthlyData = {};
        priceData.forEach(item => {
          const weekInfo = item.week.split("-");
          const monthName = weekInfo[1];
          const monthNumber = reverseMonthMap[monthName];

          if (!monthlyData[monthNumber]) {
            monthlyData[monthNumber] = { total: 0, count: 0 };
          }
          monthlyData[monthNumber].total += item.price;
          monthlyData[monthNumber].count += 1;
        });

        return {
          label: commodityName,
          data: Object.keys(monthlyData).map(monthNumber => ({
            label: `${year}-${monthNumber}`,
            value: monthlyData[monthNumber].total / monthlyData[monthNumber].count
          })).sort((a, b) => a.label.localeCompare(b.label))
        };

      } else if (endMonth) {
        // **Year and Month Range Provided** → Aggregate Monthly Data within Range
        const start = parseInt(month);
        const end = parseInt(endMonth);
        const monthlyData = {};

        priceData.forEach(item => {
          const weekInfo = item.week.split("-");
          const monthName = weekInfo[1];
          const monthNumber = reverseMonthMap[monthName];
          const monthInt = parseInt(monthNumber);

          if (monthInt >= start && monthInt <= end) {
            if (!monthlyData[monthNumber]) {
              monthlyData[monthNumber] = { total: 0, count: 0 };
            }
            monthlyData[monthNumber].total += item.price;
            monthlyData[monthNumber].count += 1;
          }
        });

        return {
          label: commodityName,
          data: Object.keys(monthlyData).map(monthNumber => ({
            label: `${year}-${monthNumber}`,
            value: monthlyData[monthNumber].total / monthlyData[monthNumber].count
          })).sort((a, b) => a.label.localeCompare(b.label))
        };

      } else {
        // **Year and Month Provided** → Weekly Data Included
        return {
          label: commodityName,
          data: priceData
            .filter(item => item.week.includes(monthMap[month]))
            .map(item => {
              const weekInfo = item.week.split("-");
              const weekNumber = weekInfo[2].replace("Week", "W");

              return {
                label: `${year}-${month}-${weekNumber}`,
                value: item.price,
              };
            }).sort((a, b) => a.label.localeCompare(b.label))
        };
      }
    });

    // Fetch All Available Years
    const allYears = await SellerCommodityPrice.distinct("week");
    const uniqueYears = [...new Set(allYears.map(week => week.split("-")[0]))].sort();

    // Fetch Seller Commodities
    const allCommodities = await SellerCommodityPrice.find({ commodity: { $in: sellerCommodityIds } })
      .populate("commodity");

    const commodities = [...new Map(
      allCommodities.map(item => [item.commodity._id.toString(), {
        id: item.commodity._id,
        name: item.commodity.name
      }])
    ).values()];

    return res.status(200).json({
      chartData,
      commodityData: allPriceData,
      years: uniqueYears,
      commodities
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

module.exports.getCommoditySellerPricesByMonth = async (req, res) => {
  try {
    const { commodityId, month, year, sort } = req.query;

    // Validate input
    if (!commodityId || !month || !year) {
      return res.status(400).json({ error: "commodityId, month, and year are required." });
    }

    if (!mongoose.Types.ObjectId.isValid(commodityId)) {
      return res.status(400).json({ error: "Invalid commodityId format." });
    }

    const startDate = new Date(`${year}-${month}-01`);
    const endDate = new Date(startDate);
    endDate.setMonth(endDate.getMonth() + 1);

    // Fetch prices with optional sort
    const sellerPrices = await SellerCommodityPrice.find({
      commodity: commodityId,
      createdAt: { $gte: startDate, $lt: endDate }
    })
      .sort({ price: sort === "desc" ? -1 : 1 }) // optional price sort
      .populate({
        path: "updatedBy",
        select: "firstName middleName lastName email phoneNumber profileImage associationName rating status associationloc_name"
      })
      .populate({
        path: "commodity",
        select: "name description category unit image prices",
        populate: {
          path: "prices",
          select: "price createdAt -_id"
        }
      })
      .select("price updatedBy commodity -_id")
      .lean();

    if (!sellerPrices.length) {
      return res.status(404).json({ message: "No prices found for the given month and commodity." });
    }

    const commodityData = sellerPrices[0]?.commodity
      ? {
          id: sellerPrices[0].commodity._id,
          name: sellerPrices[0].commodity.name,
          description: sellerPrices[0].commodity.description,
          category: sellerPrices[0].commodity.category,
          unit: sellerPrices[0].commodity.unit,
          image: sellerPrices[0].commodity.image,
          latestPrices: sellerPrices[0].commodity.prices || []
        }
      : null;

    const totalPrices = sellerPrices.reduce((sum, item) => sum + item.price, 0);
    const averagePrice = totalPrices / sellerPrices.length;

    const sellers = sellerPrices.map(item => ({
      seller: {
        id: item.updatedBy?._id,
        firstName: item.updatedBy?.firstName,
        middleName: item.updatedBy?.middleName,
        lastName: item.updatedBy?.lastName,
        email: item.updatedBy?.email,
        phoneNumber: item.updatedBy?.phoneNumber,
        profileImage: item.updatedBy?.profileImage,
        associationName: item.updatedBy?.associationName,
        rating: item.updatedBy?.rating,
        status: item.updatedBy?.status,
        associationloc_name: item.updatedBy?.associationloc_name
      },
      price: item.price
    }));

    return res.status(200).json({
      month,
      year,
      commodity: commodityData,
      averagePrice: parseFloat(averagePrice.toFixed(2)),
      sellers
    });

  } catch (error) {
    console.error("Error fetching prices by month:", error);
    return res.status(500).json({ error: "Internal server error." });
  }
};

module.exports.getMonthlyAveragePricesBySeller = async (req, res) => {
    try {
        const { commodityId, year, month } = req.query;

        if (!commodityId || !year || !month) {
            return res.status(400).json({ error: "Missing required parameters: commodityId, year, or month." });
        }

        if (!mongoose.Types.ObjectId.isValid(commodityId)) {
            return res.status(400).json({ error: "Invalid commodityId format." });
        }

        const startDate = new Date(`${year}-${month}-01`);
        const endDate = new Date(startDate);
        endDate.setMonth(endDate.getMonth() + 1);

        const sellerPrices = await SellerCommodityPriceModel.find({
            commodity: new mongoose.Types.ObjectId(commodityId),
            createdAt: { $gte: startDate, $lt: endDate }
        })
        .populate({
            path: "updatedBy",
            select: "firstName lastName"
        })
        .select("price updatedBy createdAt")
        .lean()
        .exec();

        if (!sellerPrices.length) {
            return res.status(404).json({ message: "No seller prices found for this commodity in the specified month." });
        }

        const sellerMap = {};

        for (const item of sellerPrices) {
            const sellerId = item.updatedBy?._id;
            const fullName = `${item.updatedBy?.firstName} ${item.updatedBy?.lastName}`;

            if (!sellerMap[sellerId]) {
                sellerMap[sellerId] = { seller: fullName, prices: [] };
            }

            sellerMap[sellerId].prices.push(item.price);
        }

        const result = Object.values(sellerMap).map(entry => ({
            seller: entry.seller,
            monthlyAverage: parseFloat((entry.prices.reduce((sum, p) => sum + p, 0) / entry.prices.length).toFixed(2))
        }));

        return res.status(200).json(result);

    } catch (error) {
        console.error("Error in getMonthlyAveragePricesBySeller:", error);
        return res.status(500).json({ error: "Internal server error." });
    }
};

module.exports.get_seller_commodity_data_1 = async (req, res) => {
    console.log("Fetching data... SELLER COMPARISON");

    try {
        const { month, endMonth, year: queryYear, commodityId } = req.query;
        const year = queryYear && queryYear !== 'all' ? queryYear : null;

        if (!commodityId || !year) {
            return res.status(400).json({ message: "Missing commodityId or year in query." });
        }

        const monthMap = {
            January: "01", February: "02", March: "03", April: "04",
            May: "05", June: "06", July: "07", August: "08",
            September: "09", October: "10", November: "11", December: "12"
        };

        // Normalize month input (supports both names and numbers)
        const normalizeMonth = (m) => monthMap[m] || String(m).padStart(2, '0');

        const startMonth = normalizeMonth(month);
        const endMonthNum = endMonth ? parseInt(normalizeMonth(endMonth)) : parseInt(startMonth);

        if (!startMonth || isNaN(endMonthNum)) {
            return res.status(400).json({ message: "Invalid month provided." });
        }

        // Ensure UTC-based date creation
        const startDate = new Date(Date.UTC(year, parseInt(startMonth) - 1, 1));
        const endDate = new Date(Date.UTC(year, parseInt(endMonthNum), 1));

        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
            return res.status(400).json({ message: "Invalid date format." });
        }

        console.log(`Querying prices from ${startDate.toISOString()} to ${endDate.toISOString()}`);

        const allPrices = await SellerCommodityPriceModel.find({
            commodity: new mongoose.Types.ObjectId(commodityId),
            createdAt: {
                $gte: startDate,
                $lt: endDate
            }
        }).populate({ path: 'updatedBy', select: 'firstName lastName' }).lean();

        console.log("Fetched Prices:", allPrices);

        if (!allPrices.length) {
            return res.status(404).json({ message: 'No price data found for this commodity.' });
        }

        const sellerGroups = allPrices.reduce((groups, entry) => {
            const date = new Date(entry.createdAt);
            const sellerName = `${entry.updatedBy?.firstName ?? "Unknown"} ${entry.updatedBy?.lastName ?? ""}`.trim();
            const monthLabel = `${year}-${String(date.getMonth() + 1).padStart(2, '0')}`;

            groups[sellerName] = groups[sellerName] || {};
            groups[sellerName][monthLabel] = groups[sellerName][monthLabel] || [];
            groups[sellerName][monthLabel].push(entry.price);

            return groups;
        }, {});

        const chartData = Object.entries(sellerGroups).map(([sellerName, monthData]) => ({
            label: sellerName,
            data: Object.entries(monthData)
                .map(([label, prices]) => ({
                    label,
                    value: prices.reduce((sum, price) => sum + price, 0) / prices.length
                }))
                .sort((a, b) => a.label.localeCompare(b.label))
        }));

        return res.status(200).json({ chartData });

    } catch (err) {
        console.error("Error fetching seller commodity data:", err);
        return res.status(500).json({ message: "Server error." });
    }
};


// module.exports.get_filtered_seller_prices = async (req, res) => {
//   try {
//     const { month, endMonth, year: queryYear,} = req.query;
//     const commodityIds = '67b5b3e1ab5e57cdfe691b4e'; // forced test value

//     if (!commodityIds || commodityIds.length === 0) {
//       return res.status(400).json({ message: "At least one commodity ID is required" });
//     }

//     // Normalize year filter
//     const year = queryYear && queryYear !== "all" ? queryYear : null;

//     // Month Mapping
//     const monthMap = {
//       January: "01", February: "02", March: "03", April: "04",
//       May: "05", June: "06", July: "07", August: "08",
//       September: "09", October: "10", November: "11", December: "12"
//     };

//     // Construct Filters
//     const weekFilter = year ? { week: { $regex: new RegExp(`^${year}`) } } : {};
//     let selectedCommodities = Array.isArray(commodityIds) ? commodityIds : [commodityIds];
//     const commodityFilter = selectedCommodities.length ? { commodity: { $in: selectedCommodities } } : {};

//     // Fetch seller price data
//     const sellerPrices = await SellerCommodityPrice.find({ ...weekFilter, ...commodityFilter })
//       .populate("commodity", "name")
//       .populate("updatedBy", "firstName lastName")
//       .sort({ week: 1 });

//     if (!sellerPrices.length) {
//       return res.status(404).json({ message: "No seller price data found for the selected commodities" });
//     }

//     const weekGroups = {};
//     sellerPrices.forEach(item => {
//       const weekLabel = item.week;

//       if (!weekGroups[weekLabel]) {
//         weekGroups[weekLabel] = [];
//       }

//       weekGroups[weekLabel].push({
//         seller: `${item.updatedBy.firstName} ${item.updatedBy.lastName}`,
//         value: item.price
//       });
//     });

//     const formattedData = Object.keys(weekGroups).map(weekLabel => ({
//       week: weekLabel, // ✅ Week is now outside
//       prices: weekGroups[weekLabel] // ✅ Seller information inside price structure
//     }));
// console.log(formattedData)
//     return res.status(200).json({ chartData: formattedData });

//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ message: "Server error" });
//   }
// };



module.exports.get_seller_commodity_data_prices= async (req, res) => {
  console.log("Fetching seller price data... ADMIN");
  try {
    const { month, year: queryYear,  } = req.query;
    const commodityIds = "67b5b3e1ab5e57cdfe691b4e"
    console.log(req.query);

    // Validate required parameters
    if (!queryYear || !month) {
      return res.status(400).json({ message: "Year and month are required." });
    }
    const year = queryYear && queryYear !== "all" ? queryYear : null;
    if (!year) {
      return res.status(400).json({ message: "Invalid year provided." });
    }

    // For month filtering we use a month map and its reverse mapping.
    const monthMap = {
      "January": "01",
      "February": "02",
      "March": "03",
      "April": "04",
      "May": "05",
      "June": "06",
      "July": "07",
      "August": "08",
      "September": "09",
      "October": "10",
      "November": "11",
      "December": "12",
    };
    // Build a reverse mapping: e.g. "03" => "March"
    const reverseMonthMap = Object.fromEntries(
      Object.entries(monthMap).map(([k, v]) => [v, k])
    );
    // Determine the month name corresponding to the provided month (e.g., "03" becomes "March")
    const monthName = reverseMonthMap[month];
    if (!monthName) {
      return res
        .status(400)
        .json({ message: "Invalid month provided (should be two digits, e.g. '03')." });
    }

    // Build filters: week field is filtered via a regex starting with the given year.
    const weekFilter = { week: { $regex: new RegExp(`^${year}`) } };

    let selectedCommodities = [];
    if (commodityIds) {
      selectedCommodities = Array.isArray(commodityIds)
        ? commodityIds
        : [commodityIds];
    }
    const commodityFilter = selectedCommodities.length
      ? { commodity: { $in: selectedCommodities } }
      : {};

    // Fetch filtered seller price data with populated commodity and seller information
    const allPriceData = await SellerCommodityPrice.find({
      ...weekFilter,
      ...commodityFilter,
    })
      .populate("commodity")
      .populate("updatedBy", "firstName lastName")
      .sort({ week: 1 });

    if (!allPriceData.length) {
      return res
        .status(404)
        .json({ message: "No seller price data found for the selected criteria." });
    }

    // Now, since we are given both a year and a month, we only include data for weeks that contain the month name.
    const filteredData = allPriceData.filter((item) => {
      return item.week.includes(monthName);
    });

    // Group the filtered data by commodity name, then by seller.
    // For each seller in a commodity the week data will be mapped to a label like "year-month-W#" (e.g. "2025-03-W4")
    const groupedData = {};
    filteredData.forEach((item) => {
      if (item.commodity) {
        const commodityName = item.commodity.name;
        if (!groupedData[commodityName]) {
          groupedData[commodityName] = {};
        }
        const sellerName = `${item.updatedBy.firstName} ${item.updatedBy.lastName}`;
        if (!groupedData[commodityName][sellerName]) {
          groupedData[commodityName][sellerName] = [];
        }
        // Parse the week information.
        // For example, if item.week is "2025-March-Week4", split it and convert the "Week4" to "W4"
        const weekParts = item.week.split("-");
        const weekLabel =
          weekParts.length >= 3
            ? `${year}-${month}-W${weekParts[2].replace("Week", "")}`
            : item.week;
        groupedData[commodityName][sellerName].push({
          label: weekLabel,
          value: item.price,
        });
      }
    });

    // Build chartData that follows your original format:
    // The final structure will be an array of objects, one per commodity,
    // with each having a label equal to the commodity name and a 'sellers' array
    // containing objects with seller name (as label) and weekly price data.
    const chartData = Object.keys(groupedData).map((commodityName) => {
      const sellerGroups = groupedData[commodityName];
      const sellers = Object.keys(sellerGroups).map((sellerName) => {
        // Sort the weekly data by label so that weeks are in chronological order.
        const sortedWeeklyData = sellerGroups[sellerName].sort((a, b) =>
          a.label.localeCompare(b.label, undefined, { numeric: true })
        );
        return {
          label: sellerName,
          data: sortedWeeklyData,
        };
      });
      return {
        label: commodityName,
        sellers,
      };
    });

    // Also prepare additional response data similar to your original controller:
    // Get all unique years from the week field, and all available commodities.
    const uniqueYears = [
      ...new Set(allPriceData.map((item) => item.week.split("-")[0])),
    ].sort();
    const allCommodities = await Commodity.find();
    const commodities = allCommodities.map((c) => ({ id: c._id, name: c.name }));

    return res.status(200).json({
      chartData,               // Processed chart data grouped by commodity and seller
      commodityData: allPriceData, // Raw seller price data
      years: uniqueYears,      // Unique years from the week values
      commodities,             // All available commodities
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.get_filtered_seller_prices = async (req, res) => {
  try {
    const { month, endMonth, year: queryYear, commodityIds } = req.query;
    console.log("Received query:", req.query);

    let selectedCommodities = Array.isArray(commodityIds)
      ? commodityIds
      : commodityIds
      ? [commodityIds]
      : [];

    const year = queryYear && queryYear !== "all" ? queryYear : null;
    const weekFilter = year ? { week: { $regex: new RegExp(`^${year}`) } } : {};

    // Get all seller prices for extracting all years and commodities (not filtered)
    const allSellerPrices = await SellerCommodityPrice.find().populate("commodity", "name");
    const allCommoditiesWithPricesMap = new Map();
    const yearsSet = new Set();

    allSellerPrices.forEach(p => {
      yearsSet.add(p.week.split("-")[0]);
      allCommoditiesWithPricesMap.set(p.commodity._id.toString(), {
        _id: p.commodity._id,
        name: p.commodity.name,
      });
    });

    const allCommoditiesWithPrices = Array.from(allCommoditiesWithPricesMap.values());
    const years = Array.from(yearsSet);

    // If no commodityIds provided, return empty chartData immediately
    if (selectedCommodities.length === 0) {
      return res.status(200).json({
        chartData: [],
        filteredCommodities: [],
        allCommoditiesWithPrices,
        years,
      });
    }

    // Otherwise, proceed to filter seller prices by commodityIds and year
    const commodityFilter = { commodity: { $in: selectedCommodities } };
    const filteredSellerPrices = await SellerCommodityPrice.find({
      ...weekFilter,
      ...commodityFilter,
    })
      .populate("commodity", "name")
      .populate("updatedBy", "firstName lastName")
      .sort({ week: 1 });

    const reverseMonthMap = {
      "01": "January",
      "02": "February",
      "03": "March",
      "04": "April",
      "05": "May",
      "06": "June",
      "07": "July",
      "08": "August",
      "09": "September",
      "10": "October",
      "11": "November",
      "12": "December"
    };

    let finalFiltered = filteredSellerPrices;
    if (month) {
      if (!endMonth) {
        finalFiltered = filteredSellerPrices.filter(item =>
          item.week.includes(reverseMonthMap[month])
        );
      } else {
        const monthMap = Object.fromEntries(
          Object.entries(reverseMonthMap).map(([k, v]) => [v, k])
        );
        finalFiltered = filteredSellerPrices.filter(item => {
          const parts = item.week.split("-");
          const monthName = parts[1];
          const numericMonth = monthMap[monthName];
          return numericMonth &&
            parseInt(numericMonth) >= parseInt(month) &&
            parseInt(numericMonth) <= parseInt(endMonth);
        });
      }
    }

    const weekGroups = {};
    finalFiltered.forEach(item => {
      const weekLabel = item.week;
      if (!weekGroups[weekLabel]) {
        weekGroups[weekLabel] = {
          week: weekLabel,
          commodityName: item.commodity.name,
          chartData: [],
        };
      }
      weekGroups[weekLabel].chartData.push({
        label: `${item.updatedBy.firstName} ${item.updatedBy.lastName}`,
        price: item.price,
      });
    });

    const chartData = Object.values(weekGroups);

    const usedCommodityIds = new Set(finalFiltered.map(i => i.commodity._id.toString()));
    const filteredCommoditiesDocs = await Commodity.find({
      _id: { $in: Array.from(usedCommodityIds) },
    });
    const filteredCommodities = filteredCommoditiesDocs.map(c => ({
      id: c._id,
      name: c.name,
    }));

    return res.status(200).json({
      chartData,
      filteredCommodities,
      allCommoditiesWithPrices,
      years,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};













module.exports.get_sma_logs = async (req, res) => {
  console.log("Fetching sma logs data...");
  try {
    const logs = await AdminSmaLogs.find();

    // Group logs by commodity
    const groupedLogs = logs.reduce((acc, log) => {
      if (!acc[log.commodity]) {
        acc[log.commodity] = {
          commodity: log.commodity,
          logs: [],
        };
      }
      acc[log.commodity].logs.push({
        commodity_id: log.commodity_id,
        week: log.week,
        prices: log.prices,
        sum: log.sum,
        sma: log.sma,
      });
      return acc;
    }, {});

    console.log(groupedLogs)
    res.json(Object.values(groupedLogs));
  } catch (error) {
    res.status(500).json({ message: "Error fetching logs", error });
  }
  
};


