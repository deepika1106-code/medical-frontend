import { useEffect, useState } from "react";
import { getBills } from "../services/api";
import { motion } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from "recharts";
import {
  FaFileMedical, FaRupeeSign, FaHospital, FaCalendarAlt
} from "react-icons/fa";

function Dashboard() {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchBills = async () => {
      try {
        const res = await getBills();

        // ✅ FIX: ensure safe data handling
        if (res && res.data) {
          const parsed = Array.isArray(res.data) ? res.data : res.data.bills || [];
          setBills(parsed);
        } else {
          setBills([]);
        }

      } catch (err) {
        console.error("Backend error:", err);
        setError("⚠️ Backend not reachable (check port 8080)");
      } finally {
        setLoading(false);
      }
    };

    fetchBills();
  }, []);

  // ✅ calculations
  const totalAmount = bills.reduce((sum, b) => sum + (b.amount || 0), 0);
  const totalBills = bills.length;
  const averageAmount = totalBills ? Math.round(totalAmount / totalBills) : 0;

  // ✅ charts data
  const chartData = bills.slice(0, 10).map((b) => ({
    name: b.hospitalName || "Unknown",
    amount: b.amount || 0,
  }));

  const normalizeStatus = (status) => {
    const s = String(status || "").toLowerCase();

    if (["paid", "completed"].includes(s)) return "paid";
    if (["pending"].includes(s)) return "pending";
    if (["overdue"].includes(s)) return "overdue";

    return "unknown";
  };

  const pieData = [
    { name: "Paid", value: bills.filter(b => normalizeStatus(b.status) === "paid").length, color: "#10b981" },
    { name: "Pending", value: bills.filter(b => normalizeStatus(b.status) === "pending").length, color: "#f59e0b" },
    { name: "Overdue", value: bills.filter(b => normalizeStatus(b.status) === "overdue").length, color: "#ef4444" }
  ];

  // ✅ loading UI
  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="w-10 h-10 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <motion.div className="p-6 space-y-8">

      {/* TITLE */}
      <h1 className="text-3xl font-bold text-white">
        Dashboard
      </h1>

      {/* ERROR */}
      {error && (
        <div className="bg-red-500/20 text-red-300 p-3 rounded">
          {error}
        </div>
      )}

      {/* STATS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">

        <div className="bg-blue-600 p-5 rounded">
          <FaFileMedical />
          <p>Total Bills</p>
          <h2>{totalBills}</h2>
        </div>

        <div className="bg-green-600 p-5 rounded">
          <FaRupeeSign />
          <p>Total Amount</p>
          <h2>₹{totalAmount}</h2>
        </div>

        <div className="bg-purple-600 p-5 rounded">
          <FaHospital />
          <p>Average</p>
          <h2>₹{averageAmount}</h2>
        </div>

        <div className="bg-orange-600 p-5 rounded">
          <FaCalendarAlt />
          <p>This Month</p>
          <h2>
            {
              bills.filter(b => {
                if (!b.date) return false;
                const d = new Date(b.date);
                const now = new Date();
                return d.getMonth() === now.getMonth();
              }).length
            }
          </h2>
        </div>
      </div>

      {/* CHARTS */}
      <div className="grid md:grid-cols-2 gap-6">

        {/* BAR */}
        <div className="bg-slate-800 p-5 rounded">
          <h3 className="text-white mb-4">Bills</h3>

          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <XAxis dataKey="name" stroke="#ccc" />
              <YAxis stroke="#ccc" />
              <Tooltip />
              <Bar dataKey="amount" fill="#6366f1" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* PIE */}
        <div className="bg-slate-800 p-5 rounded">
          <h3 className="text-white mb-4">Status</h3>

          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={pieData} dataKey="value">
                {pieData.map((e, i) => (
                  <Cell key={i} fill={e.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

      </div>

      {/* LIST */}
      <div className="bg-slate-800 p-5 rounded">
        <h3 className="text-white mb-4">Recent Bills</h3>

        {bills.length === 0 ? (
          <p>No bills found</p>
        ) : (
          bills.slice(0, 5).map((b, i) => (
            <div key={i} className="flex justify-between border-b py-2">

              <div>
                <p>{b.hospitalName}</p>
                <small>{b.date}</small>
              </div>

              <div>
                ₹{b.amount}
              </div>

            </div>
          ))
        )}
      </div>

    </motion.div>
  );
}

export default Dashboard;