import { useState } from "react";
import { addBill } from "../services/api";
import { motion } from "framer-motion";
import { FaUser, FaHospital, FaStethoscope, FaRupeeSign, FaCalendarAlt, FaFileAlt } from "react-icons/fa";

function AddBill() {
  const [bill, setBill] = useState({
    patientName: "",
    hospitalName: "",
    treatment: "",
    amount: "",
    date: "",
    description: "",
    status: "pending"
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setBill({ ...bill, [name]: value });
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors({ ...errors, [name]: "" });
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!bill.patientName.trim()) newErrors.patientName = "Patient name is required";
    if (!bill.hospitalName.trim()) newErrors.hospitalName = "Hospital name is required";
    if (!bill.treatment.trim()) newErrors.treatment = "Treatment is required";
    if (!bill.amount || bill.amount <= 0) newErrors.amount = "Valid amount is required";
    if (!bill.date) newErrors.date = "Date is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const submit = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const response = await addBill({
        ...bill,
        amount: parseFloat(bill.amount)
      });
      // Reset form
      setBill({
        patientName: "",
        hospitalName: "",
        treatment: "",
        amount: "",
        date: "",
        description: "",
        status: "pending"
      });
      const successMessage = response?.data?.message || "Bill added successfully!";
      alert(successMessage);
    } catch (error) {
      console.error("Error adding bill:", error);
      const errMsg = error?.message || error?.error || "Failed to add bill. Please try again.";
      alert(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const formFields = [
    {
      name: "patientName",
      label: "Patient Name",
      type: "text",
      placeholder: "Enter patient name",
      icon: <FaUser />,
      required: true
    },
    {
      name: "hospitalName",
      label: "Hospital Name",
      type: "text",
      placeholder: "Enter hospital name",
      icon: <FaHospital />,
      required: true
    },
    {
      name: "treatment",
      label: "Treatment",
      type: "text",
      placeholder: "Enter treatment type",
      icon: <FaStethoscope />,
      required: true
    },
    {
      name: "amount",
      label: "Amount (₹)",
      type: "number",
      placeholder: "Enter bill amount",
      icon: <FaRupeeSign />,
      required: true
    },
    {
      name: "date",
      label: "Bill Date",
      type: "date",
      placeholder: "Select bill date",
      icon: <FaCalendarAlt />,
      required: true
    },
    {
      name: "description",
      label: "Description",
      type: "textarea",
      placeholder: "Additional details (optional)",
      icon: <FaFileAlt />,
      required: false
    }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="max-w-2xl mx-auto"
    >
      <div className="mb-8">
        <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent mb-2">
          Add New Bill
        </h1>
        <p className="text-slate-400">Enter the details of your medical bill</p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="backdrop-blur-xl bg-white/5 rounded-2xl p-8 border border-white/10"
      >
        <div className="space-y-6">
          {formFields.map((field, index) => (
            <motion.div
              key={field.name}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 * index }}
            >
              <label className="block text-sm font-medium text-slate-300 mb-2">
                {field.label}
                {field.required && <span className="text-red-400 ml-1">*</span>}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                  {field.icon}
                </div>
                {field.type === "textarea" ? (
                  <textarea
                    name={field.name}
                    value={bill[field.name]}
                    onChange={handleChange}
                    placeholder={field.placeholder}
                    rows={3}
                    className="w-full pl-12 pr-4 py-3 bg-slate-800/50 border border-slate-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-white placeholder-slate-400 transition-all duration-200 resize-none"
                  />
                ) : (
                  <input
                    type={field.type}
                    name={field.name}
                    value={bill[field.name]}
                    onChange={handleChange}
                    placeholder={field.placeholder}
                    className="w-full pl-12 pr-4 py-3 bg-slate-800/50 border border-slate-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-white placeholder-slate-400 transition-all duration-200"
                  />
                )}
              </div>
              {errors[field.name] && (
                <p className="text-red-400 text-sm mt-1">{errors[field.name]}</p>
              )}
            </motion.div>
          ))}

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={submit}
            disabled={loading}
            className="w-full py-4 px-6 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
          >
            {loading ? (
              <div className="flex items-center justify-center">
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                Adding Bill...
              </div>
            ) : (
              "Add Bill"
            )}
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default AddBill;