import { useState } from "react";
import { predictBill } from "../services/api";
import { motion } from "framer-motion";
import { FaChartLine, FaHospital, FaStethoscope, FaCalculator, FaLightbulb } from "react-icons/fa";

function Predictor() {
  const [input, setInput] = useState({
    hospitalName: "",
    treatment: "",
    patientAge: "",
    insuranceType: ""
  });
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => setInput({ ...input, [e.target.name]: e.target.value });

  const submit = async () => {
    if (!input.hospitalName || !input.treatment) {
      setError("Please fill in hospital name and treatment");
      return;
    }

    try {
      setLoading(true);
      setError("");
      const result = await predictBill(input);
      const data = result.data || {};

      // Support multiple response shapes
      const prediction = data.prediction || data;
      const predictedAmount =
        prediction.estimatedCost ||
        prediction.predictedAmount ||
        prediction.amount ||
        data.estimatedAmount ||
        data.predictedAmount ||
        null;

      if (!predictedAmount && predictedAmount !== 0) {
        setError("Unexpected response from predictor. Please contact backend support.");
        setPrediction(null);
      } else {
        setPrediction({
          predictedAmount,
          confidence:
            prediction.confidence ??
            prediction.confidenceScore ??
            data.confidence ??
            data.confidenceScore ??
            0,
          range: prediction.range || prediction.estimatedRange || data.range || data.estimatedRange || null,
          factors: prediction.factors || prediction.reasons || data.factors || data.reasons || []
        });
      }
    } catch (err) {
      console.error(err);
      setError("Prediction failed. Please try again.");
      setPrediction(null);
    } finally {
      setLoading(false);
    }
  };

  const formFields = [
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
      label: "Treatment Type",
      type: "text",
      placeholder: "Enter treatment type",
      icon: <FaStethoscope />,
      required: true
    },
    {
      name: "patientAge",
      label: "Patient Age",
      type: "number",
      placeholder: "Enter patient age",
      icon: <FaCalculator />,
      required: false
    },
    {
      name: "insuranceType",
      label: "Insurance Type",
      type: "select",
      placeholder: "Select insurance type",
      options: ["None", "Basic", "Premium", "Government"],
      required: false
    }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="max-w-4xl mx-auto"
    >
      <div className="mb-8">
        <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent mb-2">
          Bill Amount Predictor
        </h1>
        <p className="text-slate-400">Get AI-powered predictions for your medical bill costs</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Input Form */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="backdrop-blur-xl bg-white/5 rounded-2xl p-8 border border-white/10"
        >
          <h2 className="text-xl font-semibold text-white mb-6 flex items-center">
            <FaCalculator className="mr-3 text-purple-400" />
            Prediction Parameters
          </h2>

          {error && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-red-500/20 border border-red-500/30 text-red-300 px-4 py-3 rounded-lg mb-6"
            >
              {error}
            </motion.div>
          )}

          <div className="space-y-6">
            {formFields.map((field, index) => (
              <motion.div
                key={field.name}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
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
                  {field.type === "select" ? (
                    <select
                      name={field.name}
                      value={input[field.name]}
                      onChange={handleChange}
                      className="w-full pl-12 pr-4 py-3 bg-slate-800/50 border border-slate-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-white transition-all duration-200"
                    >
                      <option value="">{field.placeholder}</option>
                      {field.options.map(option => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={field.type}
                      name={field.name}
                      value={input[field.name]}
                      onChange={handleChange}
                      placeholder={field.placeholder}
                      className="w-full pl-12 pr-4 py-3 bg-slate-800/50 border border-slate-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-white placeholder-slate-400 transition-all duration-200"
                    />
                  )}
                </div>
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
                  Analyzing...
                </div>
              ) : (
                "Get Prediction"
              )}
            </motion.button>
          </div>
        </motion.div>

        {/* Results */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="backdrop-blur-xl bg-white/5 rounded-2xl p-8 border border-white/10"
        >
          <h2 className="text-xl font-semibold text-white mb-6 flex items-center">
            <FaChartLine className="mr-3 text-green-400" />
            Prediction Results
          </h2>

          {prediction ? (
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-center"
            >
              <div className="mb-6">
                <div className="text-6xl font-bold bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent mb-2">
                  ₹{prediction.predictedAmount?.toLocaleString() || "N/A"}
                </div>
                <p className="text-slate-400">Estimated bill amount</p>
              </div>

              <div className="space-y-4">
                <div className="bg-slate-800/50 rounded-lg p-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-slate-300">Confidence</span>
                    <span className="text-green-400 font-semibold">
                      {prediction.confidence ? `${Math.round(prediction.confidence * 100)}%` : "N/A"}
                    </span>
                  </div>
                  <div className="w-full bg-slate-700 rounded-full h-2">
                    <div
                      className="bg-gradient-to-r from-green-500 to-blue-500 h-2 rounded-full"
                      style={{ width: `${prediction.confidence ? prediction.confidence * 100 : 0}%` }}
                    ></div>
                  </div>
                </div>

                {prediction.range && (
                  <div className="bg-slate-800/50 rounded-lg p-4">
                    <p className="text-slate-300 mb-2">Estimated Range</p>
                    <p className="text-white font-semibold">
                      ₹{prediction.range.min?.toLocaleString()} - ₹{prediction.range.max?.toLocaleString()}
                    </p>
                  </div>
                )}

                {prediction.factors && (
                  <div className="bg-slate-800/50 rounded-lg p-4 text-left">
                    <p className="text-slate-300 mb-3 flex items-center">
                      <FaLightbulb className="mr-2 text-yellow-400" />
                      Key Factors Considered
                    </p>
                    <ul className="space-y-2 text-sm text-slate-300">
                      {prediction.factors.map((factor, index) => (
                        <li key={index} className="flex items-center">
                          <span className="w-2 h-2 bg-purple-400 rounded-full mr-3"></span>
                          {factor}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </motion.div>
          ) : (
            <div className="text-center py-12">
              <FaChartLine className="mx-auto text-6xl text-slate-600 mb-4" />
              <h3 className="text-xl font-semibold text-slate-300 mb-2">No Prediction Yet</h3>
              <p className="text-slate-400">
                Fill in the parameters and click "Get Prediction" to see AI-powered cost estimates
              </p>
            </div>
          )}
        </motion.div>
      </div>

      {/* Info Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="mt-8 backdrop-blur-xl bg-white/5 rounded-2xl p-6 border border-white/10"
      >
        <h3 className="text-lg font-semibold text-white mb-4">How Our AI Predictor Works</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="w-12 h-12 bg-purple-600 rounded-lg flex items-center justify-center mx-auto mb-3">
              <FaHospital className="text-white" />
            </div>
            <h4 className="text-white font-medium mb-2">Hospital Analysis</h4>
            <p className="text-slate-400 text-sm">Analyzes historical data from specific hospitals</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center mx-auto mb-3">
              <FaStethoscope className="text-white" />
            </div>
            <h4 className="text-white font-medium mb-2">Treatment Patterns</h4>
            <p className="text-slate-400 text-sm">Considers treatment complexity and duration</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-green-600 rounded-lg flex items-center justify-center mx-auto mb-3">
              <FaCalculator className="text-white" />
            </div>
            <h4 className="text-white font-medium mb-2">Cost Modeling</h4>
            <p className="text-slate-400 text-sm">Uses machine learning for accurate predictions</p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default Predictor;