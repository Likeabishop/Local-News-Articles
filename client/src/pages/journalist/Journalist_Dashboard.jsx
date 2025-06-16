import React, { useEffect, useState, useContext } from "react";
import { Bar, Pie } from "react-chartjs-2";
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';              // ✅ This automatically registers the plugin
import { useRef } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
} from "chart.js";
import AuthContext from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {baseURL} from "../../lib/useApi"
import swal from 'sweetalert2';
import useDocumentTitle from '../../hooks/useDocumentTitle';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend
);

const Journalist_Dashboard = () => {
  useDocumentTitle('Journalist Dashboard');

  const { user, authTokens } = useContext(AuthContext);
  const [showAllTimeStats, setShowAllTimeStats] = useState(false);
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState({
    total_posts_reviewed: 0,
    total_articles: 0,
    status_counts: {
      Unverified: 0,
      Pending: 0,
      Verified: 0
    }
  });
  const [dateFilter, setDateFilter] = useState({
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
    day: new Date().getDate()
  });

  const chartRef = useRef(null);

  // Helper function to get days in month
  const getDaysInMonth = (year, month) => {
    return new Date(year, month, 0).getDate();
  };

  // Update days when year or month changes
  useEffect(() => {
    const daysInMonth = getDaysInMonth(dateFilter.year, dateFilter.month);
    if (dateFilter.day > daysInMonth) {
      setDateFilter(prev => ({...prev, day: daysInMonth}));
    }
  }, [dateFilter.year, dateFilter.month]);

  useEffect(() => {
    const fetchDashboardStats = async () => {
      try {
        const params = showAllTimeStats 
          ? {} 
          : {
              year: dateFilter.year,
              month: dateFilter.month,
              day: dateFilter.day
            };

        const res = await axios.get(`${baseURL}/api/journalist_dashboard_stats/`, {
          headers: {
            Authorization: `Bearer ${authTokens?.access}`,
          },
          params
        });
        
        setStats(res.data);
        swal.fire({
          title: "The search bar is disabled.",
          text: "You can use the search bar on the Post Management page.",
          icon: "info",
          toast: true,
          timer: 4000,
          position: "top-right",
          timerProgressBar: true,
          showConfirmButton: false,
        });
      } catch (err) {
        console.error("Failed to load dashboard stats", err);
      }
    };
  
    if (user) {
      fetchDashboardStats();
    }
  }, [user, authTokens, dateFilter, showAllTimeStats]);
  

  useEffect(() => {
    const fetchJournalists = async () => {
      try {
        const response = await axios.get(`${baseURL}/api/journalists/`, {
          headers: {
            Authorization: `Bearer ${authTokens?.access}`,
          },
        });

        if (response.status === 401) {
          navigate("/");
          return;
        }
  
        const data = await response.data;
        const journalistExists = data.some((journalist) => journalist.user === user?.user_id);

        if (!journalistExists) {
          navigate("/journalist_onboarding");
        } else {
          navigate("/journalist/dashboard")
          setIsLoading(false);
        }
      } catch (error) {
        console.error("Error fetching journalists:", error);
        navigate("/");
      }
    };

    if (user) {
      fetchJournalists();
    } else {
      navigate("/");
    }
  }, [user, authTokens, navigate]);

  const exportFile = (format) => {
  const dateLabel = showAllTimeStats 
    ? "all-time" 
    : `${dateFilter.year}-${String(dateFilter.month).padStart(2, '0')}-${String(dateFilter.day).padStart(2, '0')}`;
  
  const data = [
    ["Metric", "Count"],
    ["Total Posts Reviewed", stats.total_posts_reviewed],
    ["Verified Posts", stats.status_counts.Verified],
    ["Unverified Posts", stats.status_counts.Unverified],
    ["Pending Posts", stats.status_counts.Pending],
    ["News Articles Submitted", stats.total_articles],
    ["Date Range", showAllTimeStats ? "All Time" : dateLabel],
  ];

  const fileName = `post-stats-${dateLabel}`;

  if (format === "csv") {
    const csvContent = data.map(row => row.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${fileName}.csv`;
    link.click();
  } else if (format === "pdf") {
  // Import jsPDF and the necessary plugins

      // Create a new PDF document
      const doc = new jsPDF();
      
      // Add title
      doc.setFontSize(18);
      doc.text('Journalist Dashboard Report', 105, 20, { align: 'center' });
      
      // Add date range info
      doc.setFontSize(12);
      doc.text(`Date Range: ${showAllTimeStats ? 'All Time' : dateLabel}`, 14, 30);
      
      // Add stats table using autoTable
    autoTable(doc, {
    startY: 40,
    head: [data[0]],
    body: data.slice(1, -1),
    styles: {
      halign: 'center'
    },
    headStyles: {
      fillColor: [41, 128, 185],
      textColor: 255,
      fontStyle: 'bold'
    },
    didDrawPage: function(data) {
        // This callback runs after the table is drawn
        const tableEndY = data.cursor.y;
        
        // Get chart canvas
        const chartCanvas = chartRef.current?.canvas;
        
        if (chartCanvas) {
          // Convert canvas to image data
          const chartImage = chartCanvas.toDataURL('image/png');
          
          // Calculate position for chart (tableEndY + some margin)
          const chartY = tableEndY + 20;
          
          // Add chart to PDF below the table
          doc.addImage(chartImage, 'PNG', 15, chartY, 180, 100);
        }
      }
  });
      // Save the PDF
      doc.save(`post-stats-${dateLabel}.pdf`);
} else if (format === "word") {
      const blob = new Blob([data.map(row => row.join("\t")).join("\n")], { type: "application/msword" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `post-stats-${dateLabel}.doc`;
      link.click();
    } else if (format === "excel") {
      // Example: Generate an Excel file (requires a library like SheetJS)
      import("xlsx").then(XLSX => {
        const worksheet = XLSX.utils.aoa_to_sheet(data);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Post Stats");
        XLSX.writeFile(workbook, `post-stats-${dateLabel}.xlsx`);
      });
    }
  };

  if (isLoading) {
    return <div className="text-center mt-10 text-lg">Loading...</div>;
  }

  // Post Status Pie Chart Data
  const postStatusData = {
    labels: ["Verified", "Unverified", "Pending"],
    datasets: [
      {
        label: "Post Status Count",
        data: [
          stats.status_counts.Verified,
          stats.status_counts.Unverified,
          stats.status_counts.Pending
        ],
        backgroundColor: ["#4CAF50", "#F44336", "#FFC107"],
      },
    ],
  };
  
  
    return (
    <div className="flex flex-col h-screen bg-gray-100 text-gray-900 max-h-[720px] overflow-y-auto">
      <main className="flex-1 px-6">
        {/* Date Filter Controls */}
        <div className="mb-6 flex flex-wrap gap-4 items-center">
          
          {/* Add this toggle switch */}
  <div className="flex items-center">
    <span className="mr-2">All Time Stats:</span>
    <label className="relative inline-flex items-center cursor-pointer">
      <input 
        type="checkbox" 
        className="sr-only peer" 
        checked={showAllTimeStats}
        onChange={() => setShowAllTimeStats(!showAllTimeStats)}
      />
      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
    </label>
  </div>

        {/* Only show date filters when not showing all-time stats */}
  {!showAllTimeStats && (
    <>
          {/* Year Selector */}
          <div>
            <label className="mr-2">Year:</label>
            <select
              value={dateFilter.year}
              onChange={(e) => setDateFilter({...dateFilter, year: parseInt(e.target.value)})}
              className="cursor-pointer p-2 border rounded"
            >
              {Array.from({length: 10}, (_, i) => new Date().getFullYear() - i).map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>

          {/* Month Selector */}
          <div>
            <label className="mr-2">Month:</label>
            <select
              value={dateFilter.month}
              onChange={(e) => setDateFilter({...dateFilter, month: parseInt(e.target.value)})}
              className="cursor-pointer p-2 border rounded"
            >
              {Array.from({length: 12}, (_, i) => i + 1).map(month => (
                <option key={month} value={month}>
                  {new Date(2000, month - 1, 1).toLocaleString('default', {month: 'long'})}
                </option>
              ))}
            </select>
          </div>
          

          {/* Day Selector */}
          <div>
            <label className="mr-2">Day:</label>
            <select
              value={dateFilter.day}
              onChange={(e) => setDateFilter({...dateFilter, day: parseInt(e.target.value)})}
              className="cursor-pointer p-2 border rounded"
            >
              {Array.from(
                {length: getDaysInMonth(dateFilter.year, dateFilter.month)}, 
                (_, i) => i + 1
              ).map(day => (
                <option key={day} value={day}>{day}</option>
              ))}
            </select>
          </div>
          </>
  )}

          {/* Export and Reset */}
          <div className="flex gap-4 ml-auto">
          {!showAllTimeStats && (
            <button
              onClick={() => setDateFilter({
                year: new Date().getFullYear(),
                month: new Date().getMonth() + 1,
                day: new Date().getDate()
              })}
              className="bg-gray-200 hover:bg-gray-300 px-3 py-1 rounded"
            >
              Reset to Current Date
            </button>
           )}
            
            <select
              onChange={(e) => exportFile(e.target.value)}
              className="cursor-pointer bg-gray-200 hover:bg-gray-300 px-4 py-2 rounded"
            >
              <option value="">Export as</option>
              <option value="csv">CSV</option>
              <option value="pdf">PDF</option>
              <option value="word">Word</option>
              <option value="excel">Excel</option>
            </select>
          </div>
        </div>
  
          {/* Stats Cards */}
          <div className="grid grid-cols-2 gap-6 mb-8">
            <div className="p-4 bg-blue-100 rounded-lg shadow-md">
              <h2 className="text-lg font-semibold">Total Posts Reviewed</h2>
              <p className="mt-2 text-2xl font-bold">{stats.total_posts_reviewed}</p>
            </div>
            <div className="p-4 bg-yellow-100 rounded-lg shadow-md">
  <h2 className="text-lg font-semibold">News Articles Submitted</h2>
  <p className="mt-2 text-2xl font-bold">{stats.total_articles}</p>
</div>

          </div>
  
          {/* Charts */}
          <div className="bg-white p-4 rounded-lg shadow-md h-96 flex flex-col">
  <h3 className="text-lg font-semibold mb-4">Reviewed Post Status</h3>
  <div className="h-full">
    <Pie ref={chartRef} 
          data={postStatusData} 
          options={{ 
            maintainAspectRatio: false,
            animation: {
        onComplete: () => {
          // This ensures the chart is fully rendered before export
        }
      }
             }} />
  </div>
</div>

        </main>
      </div>
    );
  };
  
  export default Journalist_Dashboard;