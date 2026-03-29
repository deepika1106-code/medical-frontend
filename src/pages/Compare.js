import { useEffect, useState } from "react";
import { getBills } from "../services/api";
import { motion } from "framer-motion";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, ScatterChart, Scatter } from "recharts";
import { FaBalanceScale, FaChartBar, FaArrowUp, FaHospital, FaRupeeSign } from "react-icons/fa";

function CompareBills() {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [comparisonType, setComparisonType] = useState("overview");

  useEffect(() => {
    async function fetchBills() {
      try {
        const response = await getBills();
        const billsData = Array.isArray(response.data)
          ? response.data
          : response.data?.bills || [];
        setBills(billsData);
      } catch (error) {
        console.error("Error fetching bills:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchBills();
  }, []);

  // Calculate statistics
  const totalAmount = bills.reduce((sum, bill) => sum + (bill.amount || 0), 0);
  const averageAmount = bills.length > 0 ? Math.round(totalAmount / bills.length) : 0;
  const highestBill = bills.reduce((max, bill) => Math.max(max, bill.amount || 0), 0);
  const medianAmount = bills.length > 0 ? [...bills].sort((a, b) => (a.amount || 0) - (b.amount || 0))[Math.floor(bills.length / 2)]?.amount || 0 : 0;

  // Group by hospital
  const hospitalStats = bills.reduce((acc, bill) => {
    const hospital = bill.hospitalName || "Unknown";
    if (!acc[hospital]) {
      acc[hospital] = { total: 0, count: 0, bills: [] };
    }
    acc[hospital].total += bill.amount || 0;
    acc[hospital].count += 1;
    acc[hospital].bills.push(bill);
    return acc;
  }, {});

  const hospitalChartData = Object.entries(hospitalStats).map(([hospital, data]) => ({
    hospital: hospital.substring(0, 15),
    average: Math.round(data.total / data.count),
    total: data.total,
    count: data.count
  }));

  // Monthly trend data
  const monthlyData = bills.reduce((acc, bill) => {
    if (bill.date) {
      const date = new Date(bill.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      if (!acc[monthKey]) {
        acc[monthKey] = { month: monthKey, total: 0, count: 0 };
      }
      acc[monthKey].total += bill.amount || 0;
      acc[monthKey].count += 1;
    }
    return acc;
  }, {});

  const trendData = Object.values(monthlyData)
    .sort((a, b) => a.month.localeCompare(b.month))
    .map(item => ({
      ...item,
      average: Math.round(item.total / item.count)
    }));

  const stats = [
    {
      title: "Total Bills",
      value: bills.length,
      icon: <FaBalanceScale />,
      color: "from-blue-500 to-blue-600"
    },
    {
      title: "Highest Bill",
      value: `₹${highestBill.toLocaleString()}`,
      icon: <FaArrowUp />,
      color: "from-red-500 to-red-600"
    },
    {
      title: "Average Bill",
      value: `₹${averageAmount.toLocaleString()}`,
      icon: <FaChartBar />,
      color: "from-green-500 to-green-600"
    },
    {
      title: "Median Bill",
      value: `₹${medianAmount.toLocaleString()}`,
      icon: <FaRupeeSign />,
      color: "from-purple-500 to-purple-600"
    }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="space-y-8"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent mb-2">
            Bill Comparison & Analytics
          </h1>
          <p className="text-slate-400">Analyze and compare your medical bills across hospitals and time</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className={`backdrop-blur-xl bg-gradient-to-r ${stat.color} p-6 rounded-2xl shadow-xl border border-white/10`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white/70 text-sm font-medium">{stat.title}</p>
                <p className="text-2xl font-bold text-white mt-1">{stat.value}</p>
              </div>
              <div className="text-white/80 text-2xl">
                {stat.icon}
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Comparison Type Selector */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="backdrop-blur-xl bg-white/5 rounded-2xl p-6 border border-white/10"
      >
        <div className="flex space-x-4 mb-6">
          {["overview", "hospitals", "trends"].map((type) => (
            <button
              key={type}
              onClick={() => setComparisonType(type)}
              className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
                comparisonType === type
                  ? "bg-purple-600 text-white"
                  : "bg-slate-700 text-slate-300 hover:bg-slate-600"
              }`}
            >
              {type.charAt(0).toUpperCase() + type.slice(1)}
            </button>
          ))}
        </div>

        {comparisonType === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <h3 className="text-xl font-semibold text-white mb-4">Bill Distribution</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={hospitalChartData}>
                  <XAxis
                    dataKey="hospital"
                    stroke="#94a3b8"
                    fontSize={12}
                    angle={-45}
                    textAnchor="end"
                    height={80}
                  />
                  <YAxis stroke="#94a3b8" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      color: '#e2e8f0'
                    }}
                  />
                  <Bar dataKey="average" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div>
              <h3 className="text-xl font-semibold text-white mb-4">Bill Amounts Scatter</h3>
              <ResponsiveContainer width="100%" height={300}>
                <ScatterChart data={bills.map((bill, index) => ({ x: index + 1, y: bill.amount || 0 }))}>
                  <XAxis dataKey="x" stroke="#94a3b8" />
                  <YAxis dataKey="y" stroke="#94a3b8" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      color: '#e2e8f0'
                    }}
                  />
                  <Scatter dataKey="y" fill="#10b981" />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {comparisonType === "hospitals" && (
          <div className="space-y-6">
            <h3 className="text-xl font-semibold text-white">Hospital-wise Analysis</h3>
            {Object.entries(hospitalStats).map(([hospital, data]) => (
              <motion.div
                key={hospital}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="backdrop-blur-xl bg-slate-800/30 rounded-xl p-6 border border-slate-700"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center">
                    <FaHospital className="text-blue-400 mr-3" />
                    <h4 className="text-lg font-semibold text-white">{hospital}</h4>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-green-400">₹{data.total.toLocaleString()}</p>
                    <p className="text-sm text-slate-400">{data.count} bills</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-slate-400 text-sm">Average</p>
                    <p className="text-white font-semibold">₹{Math.round(data.total / data.count).toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-sm">Highest</p>
                    <p className="text-white font-semibold">₹{Math.max(...data.bills.map(b => b.amount || 0)).toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-sm">Lowest</p>
                    <p className="text-white font-semibold">₹{Math.min(...data.bills.map(b => b.amount || 0)).toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-sm">Total Bills</p>
                    <p className="text-white font-semibold">{data.count}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {comparisonType === "trends" && (
          <div>
            <h3 className="text-xl font-semibold text-white mb-4">Monthly Trends</h3>
            <ResponsiveContainer width="100%" height={400}>
              <LineChart data={trendData}>
                <XAxis dataKey="month" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                    color: '#e2e8f0'
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="average"
                  stroke="#6366f1"
                  strokeWidth={3}
                  dot={{ fill: '#6366f1', strokeWidth: 2, r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

export default CompareBills;