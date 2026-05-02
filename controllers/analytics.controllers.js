import { asyncHandler } from "../middlewares/asyncHandler.js";
import Order from "../models/order.model.js";
import Product from "../models/product.model.js";
import Auth from "../models/auth.model.js";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const changePercent = (current, prev) => {
    if (prev === 0) return current > 0 ? 100 : 0;
    return Math.round(((current - prev) / prev) * 1000) / 10; // 1 decimal
};

const getPeriodRange = (period) => {
    const now = new Date();

    if (period === "weekly") {
        const day = now.getDay(); // 0=Sun
        const currentStart = new Date(now);
        currentStart.setDate(now.getDate() - day);
        currentStart.setHours(0, 0, 0, 0);

        const prevEnd = new Date(currentStart.getTime() - 1);
        const prevStart = new Date(currentStart);
        prevStart.setDate(prevStart.getDate() - 7);

        return { currentStart, prevStart, prevEnd, now };
    }

    if (period === "monthly") {
        const currentStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const prevStart   = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const prevEnd     = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

        return { currentStart, prevStart, prevEnd, now };
    }

    // daily (default)
    const currentStart = new Date(now);
    currentStart.setHours(0, 0, 0, 0);

    const prevEnd   = new Date(currentStart.getTime() - 1);
    const prevStart = new Date(currentStart);
    prevStart.setDate(prevStart.getDate() - 1);

    return { currentStart, prevStart, prevEnd, now };
};

const revenueAndOrders = async (start, end) => {
    const [result] = await Order.aggregate([
        { $match: { createdAt: { $gte: start, $lte: end }, status: { $ne: "cancelled" } } },
        { $group: { _id: null, revenue: { $sum: "$totalAmount" }, orders: { $sum: 1 } } },
    ]);
    return { revenue: result?.revenue || 0, orders: result?.orders || 0 };
};

const newCustomers = async (start, end) => {
    return Auth.countDocuments({ createdAt: { $gte: start, $lte: end } });
};

// ─── 1. Dashboard Overview + Revenue Chart ────────────────────────────────────
// GET /api/admin/analytics/dashboard?period=daily|weekly|monthly
export const getDashboard = asyncHandler(async (req, res) => {
    const period = req.query.period || "daily";
    const { currentStart, prevStart, prevEnd, now } = getPeriodRange(period);

    const [current, previous, currentCustomers, previousCustomers] = await Promise.all([
        revenueAndOrders(currentStart, now),
        revenueAndOrders(prevStart, prevEnd),
        newCustomers(currentStart, now),
        newCustomers(prevStart, prevEnd),
    ]);

    const currentAvg  = current.orders  > 0 ? current.revenue  / current.orders  : 0;
    const previousAvg = previous.orders > 0 ? previous.revenue / previous.orders : 0;

    // Revenue chart — last 7 days
    const chartStart = new Date();
    chartStart.setDate(chartStart.getDate() - 6);
    chartStart.setHours(0, 0, 0, 0);

    const chartData = await Order.aggregate([
        { $match: { createdAt: { $gte: chartStart }, status: { $ne: "cancelled" } } },
        {
            $group: {
                _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
                revenue: { $sum: "$totalAmount" },
                orders:  { $sum: 1 },
            },
        },
        { $sort: { _id: 1 } },
    ]);

    // Fill missing days with 0
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const revenueChart = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = d.toISOString().split("T")[0];
        const found = chartData.find((c) => c._id === key);
        revenueChart.push({
            date: key,
            day: days[d.getDay()],
            revenue: found?.revenue || 0,
            orders:  found?.orders  || 0,
        });
    }

    return res.status(200).json({
        success: true,
        period,
        overview: {
            totalRevenue:  { value: current.revenue,   change: changePercent(current.revenue,   previous.revenue)   },
            totalOrders:   { value: current.orders,    change: changePercent(current.orders,    previous.orders)    },
            newCustomers:  { value: currentCustomers,  change: changePercent(currentCustomers,  previousCustomers)  },
            avgOrderValue: { value: Math.round(currentAvg), change: changePercent(currentAvg, previousAvg) },
        },
        revenueChart,
    });
});

// ─── 2. Product Analytics ─────────────────────────────────────────────────────
// GET /api/admin/analytics/products
export const getProductAnalytics = asyncHandler(async (req, res) => {
    const [productStats, salesData, revenueByProduct] = await Promise.all([
        // Total products + avg rating
        Product.aggregate([
            { $match: { active: true } },
            {
                $group: {
                    _id: null,
                    totalProducts: { $sum: 1 },
                    avgRating:     { $avg: "$rating.average" },
                },
            },
        ]),

        // Total revenue + units sold (from orders)
        Order.aggregate([
            { $match: { status: { $ne: "cancelled" } } },
            { $unwind: "$items" },
            {
                $group: {
                    _id:       null,
                    unitsSold: { $sum: "$items.quantity" },
                },
            },
        ]),

        // Revenue per product
        Order.aggregate([
            { $match: { status: { $ne: "cancelled" } } },
            { $unwind: "$items" },
            {
                $group: {
                    _id:       "$items.product",
                    name:      { $first: "$items.name" },
                    revenue:   { $sum: { $multiply: ["$items.price", "$items.quantity"] } },
                    unitsSold: { $sum: "$items.quantity" },
                },
            },
            { $sort: { revenue: -1 } },
            { $limit: 10 },
        ]),
    ]);

    // Total revenue from non-cancelled orders
    const [revenueData] = await Order.aggregate([
        { $match: { status: { $ne: "cancelled" } } },
        { $group: { _id: null, totalRevenue: { $sum: "$totalAmount" } } },
    ]);

    const totalRevenue = revenueData?.totalRevenue || 0;

    const revenueShare = revenueByProduct.map((p) => ({
        productId:  p._id,
        name:       p.name,
        revenue:    p.revenue,
        unitsSold:  p.unitsSold,
        percentage: totalRevenue > 0 ? Math.round((p.revenue / totalRevenue) * 100) : 0,
    }));

    return res.status(200).json({
        success: true,
        summary: {
            totalProducts: productStats[0]?.totalProducts || 0,
            totalRevenue,
            unitsSold:     salesData[0]?.unitsSold     || 0,
            avgRating:     Math.round((productStats[0]?.avgRating || 0) * 10) / 10,
        },
        revenueByProduct: revenueShare,
    });
});

// ─── 3. KPI Cards ─────────────────────────────────────────────────────────────
// GET /api/admin/analytics/kpi
export const getKPI = asyncHandler(async (req, res) => {
    const now = new Date();

    // This month
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    // Last month
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd   = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

    // Today
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    // Yesterday
    const yesterdayStart = new Date(todayStart);
    yesterdayStart.setDate(yesterdayStart.getDate() - 1);
    const yesterdayEnd = new Date(todayStart.getTime() - 1);

    // Overdue = pending orders older than 48 hours
    const overdueThreshold = new Date(now.getTime() - 48 * 60 * 60 * 1000);

    const [
        thisMonthRevenue,
        lastMonthRevenue,
        ordersToday,
        ordersYesterday,
        activeCustomersThisMonth,
        activeCustomersLastMonth,
        pendingOrders,
        overdueOrders,
    ] = await Promise.all([
        Order.aggregate([
            { $match: { createdAt: { $gte: monthStart }, status: { $ne: "cancelled" } } },
            { $group: { _id: null, total: { $sum: "$totalAmount" } } },
        ]),
        Order.aggregate([
            { $match: { createdAt: { $gte: lastMonthStart, $lte: lastMonthEnd }, status: { $ne: "cancelled" } } },
            { $group: { _id: null, total: { $sum: "$totalAmount" } } },
        ]),
        Order.countDocuments({ createdAt: { $gte: todayStart }, status: { $ne: "cancelled" } }),
        Order.countDocuments({ createdAt: { $gte: yesterdayStart, $lte: yesterdayEnd }, status: { $ne: "cancelled" } }),
        Order.distinct("user", { createdAt: { $gte: monthStart }, status: { $ne: "cancelled" } }),
        Order.distinct("user", { createdAt: { $gte: lastMonthStart, $lte: lastMonthEnd }, status: { $ne: "cancelled" } }),
        Order.countDocuments({ status: "pending" }),
        Order.countDocuments({ status: "pending", createdAt: { $lte: overdueThreshold } }),
    ]);

    return res.status(200).json({
        success: true,
        kpi: {
            totalRevenue: {
                value:         thisMonthRevenue[0]?.total  || 0,
                monthlyChange: changePercent(thisMonthRevenue[0]?.total || 0, lastMonthRevenue[0]?.total || 0),
            },
            ordersToday: {
                value:       ordersToday,
                vsYesterday: changePercent(ordersToday, ordersYesterday),
            },
            activeCustomers: {
                value:         activeCustomersThisMonth.length,
                monthlyChange: changePercent(activeCustomersThisMonth.length, activeCustomersLastMonth.length),
            },
            pendingOrders: {
                value:   pendingOrders,
                overdue: overdueOrders,
            },
        },
    });
});
