import { useState } from "react";
import { login } from "../services/api";
import { useNavigate } from "react-router-dom";
import { FaUser, FaLock, FaSignInAlt } from "react-icons/fa";

export default function Login() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleLogin = async () => {
    setError(""); // reset error
    try {
      const res = await login({ username, password });
      console.log("Login response:", res.data);

      if (res.data.token) {
        navigate("/dashboard"); // redirect on success
      } else {
        setError(res.data.error || "Invalid credentials");
      }
    } catch (err) {
      console.error("Login failed:", err);
      setError(err.error || "❌ Backend not reachable");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="backdrop-blur-xl bg-white/10 border border-white/20 shadow-2xl rounded-2xl p-10 w-full max-w-md space-y-6">
        <h1 className="text-3xl font-bold text-center text-white">Welcome Back 👋</h1>

        {error && (
          <div className="bg-red-500/20 text-red-300 p-3 rounded text-center">
            {error}
          </div>
        )}

        <div className="relative">
          <FaUser className="absolute top-3 left-3 text-gray-400" />
          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-lg bg-slate-800/60 text-white border border-slate-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>

        <div className="relative">
          <FaLock className="absolute top-3 left-3 text-gray-400" />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-lg bg-slate-800/60 text-white border border-slate-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>

        <button
          onClick={handleLogin}
          className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 to-blue-600 py-3 rounded-lg text-white font-semibold shadow-lg hover:from-purple-700 hover:to-blue-700 transition"
        >
          <FaSignInAlt /> Login
        </button>

        <p className="text-center text-sm text-gray-400 mt-4">
          Test users:
          <span className="text-white"> admin/admin123</span>,
          <span className="text-white"> clinician/clinic123</span>,
          <span className="text-white"> auditor/audit123</span>
        </p>
      </div>
    </div>
  );
}