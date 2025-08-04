const router = require('express').Router()
const { authMiddleware } = require('../../middlewares/authMiddleware')
const { get_seller_dashboard_data,get_admin_dashboard_data,get_commodity_prices_data ,get_commodity_data,get_commodity_data1,getCleanedCommodityData,getCommodityData,get_sma_logs,get_seller_commodity_data,getCommoditySellerPricesByMonth,getMonthlyAveragePricesBySeller,get_seller_commodity_data_1,get_filtered_seller_prices,get_seller_commodity_data_prices} = require('../../controllers/dashboard/dashboardIndexController')

router.get('/admin/get-dashboard-index-data',get_commodity_data)
router.get('/admin/get-dashboard-index-data-1',get_filtered_seller_prices )
// router.get('/admin/get-dashboard-index-data', authMiddleware,get_commodity_data)
router.get('/admin/get-dashboard-index-cleaned-data',get_commodity_data1)
// router.get('/admin/get-dashboard-index-cleaned-data', authMiddleware,get_commodity_data1)
router.get('/admin/get-dashboard-sma-logs',get_sma_logs)

router.post('/seller/get-seller-dashboard-index-data', get_seller_commodity_data);


// router.get('/commodity-prices/monthly', getCommoditySellerPricesByMonth);
// router.get('/commodity-prices/monthly-chart', getMonthlyAveragePricesBySeller);
// router.get('/commodity-prices/monthly-chart', get_seller_commodity_data_prices);


module.exports = router