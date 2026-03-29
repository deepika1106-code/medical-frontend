import { useState, useRef } from "react";
import { uploadBill } from "../services/api";
import { motion } from "framer-motion";
import {
  FaCloudUploadAlt,
  FaCheckCircle,
  FaTimesCircle,
} from "react-icons/fa";

function UploadBill() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files[0];

    if (!selectedFile) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "application/pdf",
    ];

    if (!allowedTypes.includes(selectedFile.type)) {
      setError("Only JPG, PNG, PDF allowed ❌");
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setError("Max size is 5MB ❌");
      return;
    }

    setFile(selectedFile);
    setError("");
    setMessage("");
  };

  const submit = async () => {
    if (!file) {
      setError("Select a file first ❌");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const res = await uploadBill(file);

      setMessage(res.data.message);
      setFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (err) {
      console.error(err);

      if (err.response) {
        setError(err.response.data?.message || "Upload failed ❌");
      } else if (err.request) {
        setError("Backend not reachable ❌");
      } else {
        setError("Something went wrong ❌");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div className="max-w-xl mx-auto text-white">
      <h2 className="text-2xl mb-4">Upload Bill</h2>

      {error && (
        <div className="bg-red-500/20 p-2 mb-3 flex items-center">
          <FaTimesCircle className="mr-2" /> {error}
        </div>
      )}

      {message && (
        <div className="bg-green-500/20 p-2 mb-3 flex items-center">
          <FaCheckCircle className="mr-2" /> {message}
        </div>
      )}

      <div
        onClick={() => fileInputRef.current.click()}
        className="border-2 border-dashed p-6 text-center cursor-pointer"
      >
        <FaCloudUploadAlt className="mx-auto text-3xl mb-2" />
        Click to Upload
      </div>

      <input
        ref={fileInputRef}
        type="file"
        hidden
        onChange={handleFileSelect}
      />

      {file && (
        <div className="mt-3">
          Selected: {file.name}
        </div>
      )}

      <button
        onClick={submit}
        disabled={loading}
        className="mt-4 bg-purple-600 px-4 py-2 rounded"
      >
        {loading ? "Uploading..." : "Upload"}
      </button>
    </motion.div>
  );
}

export default UploadBill;