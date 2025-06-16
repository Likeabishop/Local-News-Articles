import React, { useState, useEffect } from "react";
import { useTheme } from "@mui/material/styles";
import {
  Box,
  Typography,
  Paper,
  Divider,
  Tabs,
  Tab,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  TextField,
  Button,
  IconButton,
  LinearProgress,
  Alert,
} from "@mui/material";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  Download as DownloadIcon,
  Refresh as RefreshIcon,
  Print as PrintIcon,
} from "@mui/icons-material";
import useDocumentTitle from '../../hooks/useDocumentTitle';
import axios from 'axios';
import { baseURL } from '../../lib/useApi';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow
} from "@mui/material";
import { MainExportButton } from '../../components/ExportButton'

const ViewReports = () => {
  useDocumentTitle('Reports Dashboard');
  const tokenString = localStorage.getItem('authTokens');
  const tokens = JSON.parse(tokenString);
  
  // State management
  const [tabValue, setTabValue] = useState(0);
  const [timeRange, setTimeRange] = useState("last30");
  const [reportType, setReportType] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reportData, setReportData] = useState({
    journalistArticleStats: [],
    messageStats: [],
    articleStats: [],
    verificationStats: {},
    categoryStats: []
  });

  console.log('reportData:', reportData)

  // Fetch report data from API
  const fetchReportData = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${baseURL}/api/admin/reports/`, {
        headers: {
          Authorization: `Bearer ${tokens?.access}`,
        },
        params: {
          time_range: timeRange,
          report_type: reportType,
          search: searchQuery || undefined,
        },
      });
      setReportData(response.data);
      setLoading(false);
    } catch (err) {
      setError("Failed to load report data. Please try again.");
      setLoading(false);
      console.error('Error fetching report data:', err);
    }
  };

  useEffect(() => {
    fetchReportData();
  }, [timeRange, reportType, searchQuery]);

  // Calculate summary metrics
  const summaryMetrics = {
    totalArticles: (reportData.articleStats || []).reduce((sum, item) => sum + (item?.count || 0), 0),
    verifiedMessages: reportData.verificationStats?.verified || 0,
    pendingMessages: reportData.verificationStats?.pending || 0,
    unverifiedMessages: reportData.verificationStats?.unverified || 0,
  };

  const COLORS = ["#4caf50", "#ff9800", "#f44336", "#2196f3", "#9c27b0"];

const ChartCard = ({ title, data, type }) => {
  const COLORS = ["#4caf50", "#ff9800", "#f44336", "#2196f3", "#9c27b0"];
  const isDataValid = data && Array.isArray(data) && data.length > 0;

  return (
    <Paper sx={{ p: 2, height: "400px" }}>
      <Typography variant="h6" gutterBottom>
        {title}
      </Typography>
      <Box
        sx={{
          height: "calc(100% - 40px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {!isDataValid ? (
          <Typography variant="body2" color="text.secondary">
            No data available for {title}
          </Typography>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            {type === "pie" ? (
              <PieChart>
                <Pie
                  data={data}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label
                >
                  {data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            ) : (
              <BarChart data={data}>
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="total_articles" fill="#4caf50" />

              </BarChart>
            )}
          </ResponsiveContainer>
        )}
      </Box>
    </Paper>
  );
};


const mergeJournalistStats = (articles = [], messages = []) => {
  const merged = {};

  // Add article stats first
  articles.forEach((item) => {
    merged[item.name] = {
      name: item.name,
      total_articles: item.total_articles || 0,
      verified: 0,
      pending: 0
    };
  });

  // Merge message stats
  messages.forEach((item) => {
    if (!merged[item.name]) {
      merged[item.name] = {
        name: item.name,
        total_articles: 0,
        verified: 0,
        pending: 0
      };
    }
    merged[item.name].verified = item.verified || 0;
    merged[item.name].pending = item.pending || 0;
  });

  return Object.values(merged);
};

const renderJournalistTab = () => (
  <JournalistPerformanceTable data={mergedJournalistStats} />
);


  // Tab content components
  const renderOverviewTab = () => (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
      {/* Summary Cards */}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "repeat(4, 1fr)" }, gap: 2 }}>
        <SummaryCard 
          value={summaryMetrics.totalArticles} 
          label="Total Articles" 
          color="primary" 
        />
        <SummaryCard 
          value={summaryMetrics.verifiedMessages} 
          label="Verified Messages" 
          color="success" 
        />
        <SummaryCard 
          value={summaryMetrics.pendingMessages} 
          label="Pending Messages" 
          color="warning" 
        />
        <SummaryCard 
          value={summaryMetrics.unverifiedMessages} 
          label="Unverified Messages" 
          color="error" 
        />
      </Box>

      {/* Main Charts */}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2 }}>
        <ChartCard 
          title="Messages by Status"
          data={Object.entries(reportData.verificationStats || {}).map(([key, value]) => ({
            name: key.charAt(0).toUpperCase() + key.slice(1),
            count: value
          }))}
          type="pie"
        />

        <ChartCard 
          title="Articles by Journalist"
          data={reportData.journalistArticleStats}
          type="bar"
        />
      </Box>
    </Box>
  );

  const mergedJournalistStats = mergeJournalistStats(
  reportData.journalistArticleStats,
  reportData.journalistMessageStats
);

<JournalistPerformanceTable data={mergedJournalistStats} />


  const renderCategoryTab = () => (
    <CategoryBreakdown data={reportData.categoryStats} />
  );

  return (
    <Box sx={{ p: 3, display: "flex", flexDirection: "column", gap: 3 }}>
      {/* Header Section */}
      {loading && <LinearProgress />}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, justifyContent: "space-between", alignItems: "center", gap: 2 }}>
        <Typography variant="h4" component="h1">
          News Analytics Dashboard
        </Typography>
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
          <IconButton onClick={fetchReportData}>
            <RefreshIcon />
          </IconButton>
          <ExportButton data={reportData} />
        </Box>
      </Box>

      {/* Filters Section */}
      <Paper sx={{ p: 3 }}>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "repeat(4, 1fr)" }, gap: 2 }}>
          <FormControl fullWidth>
            <InputLabel>Time Range</InputLabel>
            <Select
              value={timeRange}
              label="Time Range"
              onChange={(e) => setTimeRange(e.target.value)}
            >
              <MenuItem value="last7">Last 7 Days</MenuItem>
              <MenuItem value="last30">Last 30 Days</MenuItem>
              <MenuItem value="last90">Last 90 Days</MenuItem>
              <MenuItem value="custom">Custom Range</MenuItem>
            </Select>
          </FormControl>

          <FormControl fullWidth>
            <InputLabel>Report Type</InputLabel>
            <Select
              value={reportType}
              label="Report Type"
              onChange={(e) => setReportType(e.target.value)}
            >
              <MenuItem value="all">All Reports</MenuItem>
              <MenuItem value="journalists">Journalist Performance</MenuItem>
              <MenuItem value="verification">Verification Status</MenuItem>
            </Select>
          </FormControl>

          <TextField
            fullWidth
            label="Search Reports"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />

          <Button
            fullWidth
            variant="contained"
            color="secondary"
            onClick={fetchReportData}
            sx={{ height: "56px" }}
          >
            Apply Filters
          </Button>
        </Box>
      </Paper>

      {/* Tabs Section */}
      <Tabs value={tabValue} onChange={(e, newValue) => setTabValue(newValue)}>
        <Tab label="Overview" />
        <Tab label="Journalist Performance" />
      </Tabs>

      {/* Tab Content */}
      <Box sx={{ pt: 2 }}>
        {loading ? (
          <LoadingIndicator />
        ) : (
          <>
            {tabValue === 0 && renderOverviewTab()}
            {tabValue === 1 && renderJournalistTab()}
            {tabValue === 2 && renderCategoryTab()}
            {tabValue === 3 && <AuditLogTable />}
          </>
        )}
      </Box>
    </Box>
  );
};

// Helper Components
const SummaryCard = ({ value, label, color }) => (
  <Paper sx={{ p: 3, textAlign: "center" }}>
    <Typography variant="h5" color={color}>
      {value}
    </Typography>
    <Typography variant="subtitle2">{label}</Typography>
  </Paper>
);

const ChartCard = ({ title, data, type }) => (
  <Paper sx={{ p: 2, height: "400px" }}>
    <Typography variant="h6" gutterBottom>
      {title}
    </Typography>
    <Box sx={{ height: "calc(100% - 40px)", display: "flex", alignItems: "center", justifyContent: "center" }}>
      {/* Chart implementation would go here */}
      <Typography variant="body2" color="text.secondary">
        {type === 'pie' ? 'Pie Chart' : 'Bar Chart'} for {title}
      </Typography>
    </Box>
  </Paper>
);

const JournalistPerformanceTable = ({ data }) => (
  <Paper sx={{ p: 2 }}>
    <Typography variant="h6" gutterBottom>
      Journalist Performance Metrics
    </Typography>
    {data && data.length > 0 ? (
      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Journalist Name</TableCell>
              <TableCell align="right">Total Articles</TableCell>
              <TableCell align="right">Verified Messages</TableCell>
              <TableCell align="right">Pending Messages</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.map((journalist, index) => (
              <TableRow key={index}>
                <TableCell>{journalist.name}</TableCell>
                <TableCell align="right">{journalist.total_articles || 0}</TableCell>
                <TableCell align="right">{journalist.verified || 0}</TableCell>
                <TableCell align="right">{journalist.pending || 0}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    ) : (
      <Typography variant="body2" color="text.secondary">
        No journalist data available.
      </Typography>
    )}
  </Paper>
);

const CategoryBreakdown = ({ data }) => (
  <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2 }}>
    <ChartCard title="Category Distribution" data={data} type="pie" />
    <Paper sx={{ p: 2 }}>
      <Typography variant="h6" gutterBottom>
        Category Details
      </Typography>
      {/* Detailed list implementation */}
    </Paper>
  </Box>
);

const AuditLogTable = () => (
  <Paper sx={{ p: 2 }}>
    <Typography variant="h6" gutterBottom>
      System Audit Logs
    </Typography>
    {/* Audit log table implementation */}
  </Paper>
);

const LoadingIndicator = () => (
  <Box sx={{ height: 400, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2 }}>
    <CircularProgress />
    <Typography variant="body2" color="text.secondary">
      Loading report data...
    </Typography>
  </Box>
);

const ExportButton = ({ data }) => (
  <MainExportButton data={data} />
);

export default ViewReports;