import { FaUserCircle } from "react-icons/fa";

export default function Navbar() {
  return (
    <header className="bg-slate-900 h-16 flex items-center justify-between px-6 shadow-md">
      <h1 className="text-xl font-bold text-white">Medical Billing App</h1>
      <div className="flex items-center gap-2 text-white">
        <FaUserCircle size={24} />
        <span>Admin</span>
      </div>
    </header>
  );
}