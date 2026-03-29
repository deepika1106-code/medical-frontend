import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend
} from "chart.js";

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend);

function DashboardChart({ bills }) {
  const hospitals = {};

  bills.forEach((b) => {
    hospitals[b.hospitalName] =
      (hospitals[b.hospitalName] || 0) + b.amount;
  });

  const data = {
    labels: Object.keys(hospitals),
    datasets: [
      {
        label: "Total Cost by Hospital",
        data: Object.values(hospitals),
      },
    ],
  };

  return (
    <div style={{ width: "600px", margin: "auto" }}>
      <Bar data={data} />
    </div>
  );
}

export default DashboardChart;