const AdminCommodityPrice = require("../models/Commodity/adminCommodityPriceModel");

class QueryListings {
    commodities = [];
    query = {};


    constructor(commodities, query) {
        this.commodities = commodities;
        this.query = query;

        console.log("commodities--------------------->")
        console.log(commodities)
    }

    


    async attachLatestPrices() {
        const commodityIds = this.commodities.map(c => c._id);
    
        // Aggregate to find the latest price based on formatted week value
        const latestPrices = await AdminCommodityPrice.aggregate([
            { $match: { commodity: { $in: commodityIds } } },
            {
                $addFields: {
                    formattedWeek: {
                        $concat: [
                            { $substr: ["$week", 0, 4] }, // Extract Year
                            "-",
                            {
                                $dateToString: {
                                    format: "%B", // Month Name
                                    date: {
                                        $dateFromString: {
                                            dateString: {
                                                $concat: [
                                                    { $substr: ["$week", 0, 4] }, // Year
                                                    "-01-01"
                                                ]
                                            }
                                        }
                                    }
                                }
                            },
                            "-Week",
                            { $substr: ["$week", 6, 2] } // Extract Week Number
                        ]
                    }
                }
            },
            { $sort: { week: -1 } }, // Sort by week in descending order
            {
                $group: {
                    _id: "$commodity",
                    latestPrice: { $first: "$price" }, // Get the latest price per commodity
                    latestWeek: { $first: "$formattedWeek" } // Store formatted week for reference
                }
            }
        ]);
    
        // Debugging: Log aggregated results
        console.log("Latest Prices Aggregated:", latestPrices);
    
        // Convert to a map for easy lookup
        const priceMap = latestPrices.reduce((acc, item) => {
            acc[item._id] = {
                price: item.latestPrice,
                formattedWeek: item.latestWeek
            };
            return acc;
        }, {});
    
        // Debugging: Log the price map
        console.log("Price Map:", priceMap);
    
        // Attach latest prices to commodities
        this.commodities = this.commodities.map(commodity => {
            const latestData = priceMap[commodity._id] || { price: null, formattedWeek: null };
            console.log(`Commodity: ${commodity._id}, Latest Price: ${latestData.price}, Week: ${latestData.formattedWeek}`); // Debugging
            return {
                ...commodity,
                latestPrice: latestData.price,
                latestWeek: latestData.formattedWeek
            };
        });
    
        return this;
    }
    
    

    categoryQuery() {
        this.commodities = this.query.category
            ? this.commodities.filter(c => c.category === this.query.category)
            : this.commodities;
        return this;
    }

    ratingQuery() {
        if (this.query.rating) {
            const rating = parseInt(this.query.rating, 10);
            if (!isNaN(rating)) {
                this.commodities = this.commodities.filter(c =>
                    c.sellerId && c.sellerId.rating >= rating && c.sellerId.rating < rating + 1
                );
            }
        }
        return this;
    }

    priceQuery() {
        if (this.query.lowPrice !== undefined && this.query.highPrice !== undefined) {
            const lowPrice = parseFloat(this.query.lowPrice);
            const highPrice = parseFloat(this.query.highPrice);
    
            if (!isNaN(lowPrice) && !isNaN(highPrice)) {
                console.log(`Filtering by price range: ${lowPrice} - ${highPrice}`); // Debugging
    
                this.commodities = this.commodities.filter(c => 
                    c.latestPrice !== null && 
                    c.latestPrice >= lowPrice && 
                    c.latestPrice <= highPrice
                );
                // console.log("c.latestPrice")
                // console.log(c.latestPrice)
    
                console.log("Filtered Commodities after price range:", this.commodities.length); // Debugging
            }
        }
        return this;
    }
    

    searchQuery() {
        this.commodities = this.query.searchValue
            ? this.commodities.filter(c => c.name.toUpperCase().includes(this.query.searchValue.toUpperCase()))
            : this.commodities;
        return this;
    }

    sortByPrice() {
        if (this.query.sortPrice) {
            this.commodities = this.commodities.sort((a, b) =>
                this.query.sortPrice === "low-to-high" ? a.latestPrice - b.latestPrice : b.latestPrice - a.latestPrice
            );
        }
        return this;
    }

    skip() {
        const pageNumber = parseInt(this.query.pageNumber, 10) || 1;
        const perPage = parseInt(this.query.perPage, 10) || this.commodities.length;
        const skipPage = (pageNumber - 1) * perPage;

        this.commodities = this.commodities.slice(skipPage);
        return this;
    }

    limit() {
        const perPage = parseInt(this.query.perPage, 10) || this.commodities.length;
        this.commodities = this.commodities.slice(0, perPage);
        return this;
    }

    getListings() {
        return this.commodities;
    }

    countListings() {
        return this.commodities.length;
    }
}

module.exports = QueryListings;
