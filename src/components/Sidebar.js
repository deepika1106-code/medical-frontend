import { useNavigate } from "react-router-dom";
import { logout } from "../services/api";
import {
  FaTachometerAlt,
  FaPlus,
  FaFileAlt,
  FaUpload,
  FaBalanceScale,
  FaRobot,
  FaComments,
  FaSignOutAlt,
} from "react-icons/fa";

export default function Sidebar() {
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const menuItems = [
    { name: "Dashboard", icon: <FaTachometerAlt />, path: "/dashboard" },
    { name: "Add Bill", icon: <FaPlus />, path: "/add" },
    { name: "View Bills", icon: <FaFileAlt />, path: "/view" },
    { name: "Upload Bill", icon: <FaUpload />, path: "/upload" },
    { name: "Compare", icon: <FaBalanceScale />, path: "/compare" },
    { name: "Predict", icon: <FaRobot />, path: "/predict" },
    { name: "Chatbot", icon: <FaComments />, path: "/chat" },
  ];

  return (
    <aside className="w-64 bg-slate-800 p-5 flex flex-col">
      <h2 className="text-2xl font-bold mb-6 text-white">Medical Bills</h2>
      <nav className="flex flex-col gap-3 flex-1">
        {menuItems.map((item) => (
          <button
            key={item.name}
            className="flex items-center gap-3 p-2 hover:bg-slate-700 rounded transition"
            onClick={() => navigate(item.path)}
          >
            {item.icon} {item.name}
          </button>
        ))}
      </nav>
      <button
        onClick={handleLogout}
        className="flex items-center gap-3 p-2 bg-red-600 hover:bg-red-700 rounded mt-4"
      >
        <FaSignOutAlt /> Logout
      </button>
    </aside>
  );
}