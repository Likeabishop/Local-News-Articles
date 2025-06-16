import React, { useContext, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate  } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext"; // Import your AuthProvider
import Login from "./pages/Login"; // Your Login page
import Register from "./pages/Register"; // Your Register page
import Client_Dashboard from "./pages/client/Client_Dashboard"; // Your Dashboard page
import PrivateRoute from "./utils/PrivateRoute"; // A custom route component to protect private routes
import Client_Profile from "./pages/client/Client_Profile";
import Client_Onboarding from "./pages/client/Client_Onboarding";
import Admin_Onboarding from "./pages/admin/Admin_Onboarding";
import Journalist_Dashboard from "./pages/journalist/Journalist_Dashboard";
import MainLayout from './layouts/MainLayout';
import JournoLayout from './layouts/JournoLayout';
import AdminLayout from './layouts/AdminLayout';
import Client_Settings from './pages/client/Client_Settings';
import PostManagement from './pages/journalist/PostManagement';
import Journalist_Edit_Message from './pages/journalist/Journalist_Edit_Message'
import Journalist_Onboarding from './pages/journalist/Journalist_Onboarding'
import ViewArticles from './pages/journalist/ViewArticles'
import { LanguageProvider } from "./context/LanguageContext";
import Unauthorized  from "./pages/Unauthorized";
import Profile from "./pages/journalist/Profile";
import { PostProvider } from "./context/PostContext";
import Admin_Login from "./pages/admin/Admin_Login";
import Admin_Dashboard from "./pages/admin/Admin_Dashboard";
import ViewUsers from "./pages/admin/ViewUsers";
import ViewReports from "./pages/admin/ViewReports";
import PageNotFound from "./pages/PageNotFound"
import AuditTrails from "./pages/admin/AuditTrails"
import PasswordResetRequest from './utils/PasswordResetRequest';
import PasswordResetForm from './pages/PasswordResetForm';
import OTPVerificationForm from './pages/OTPVerificationForm'

function App() {
  return (
    <PostProvider>
      <LanguageProvider>
        <Router>
          <AuthProvider>
            <Routes>
              <Route path="*" element={<PageNotFound />} />
              <Route path="/unauthorized" element={<Unauthorized />} />
              <Route path="/" element={<Login />} />
              <Route path="/register" element={<Register />} />
 
              <Route path="/request-password-reset" element={<PasswordResetRequest />} />
              <Route path="/reset-password/:uidb64/:token" element={<PasswordResetForm />} />
              <Route path="/verify-otp/:uidb64/:token" element={<OTPVerificationForm />} />

              <Route 
                  path="admin/login" 
                  element={
                    <Admin_Login />
                  } 
                />
              <Route 
                  path="admin_onboarding" 
                  element={
                    <PrivateRoute allowedRoles={["Admin"]}>
                      <Admin_Onboarding />
                    </PrivateRoute>
                  } 
                />
              <Route 
                  path="/journalist_onboarding" 
                  element={
                    <PrivateRoute allowedRoles={["Journalist"]}>
                      <Journalist_Onboarding />
                    </PrivateRoute>
                  } 
                />
              <Route 
                path="/neighbour_onboarding" 
                element={
                  <PrivateRoute allowedRoles={["Neighbour"]}>
                    <Client_Onboarding />
                  </PrivateRoute>
                } 
              />

              {/* Client Routes */}
              <Route path="/" element={<MainLayout />}>
                <Route 
                  path="profile" 
                  element={
                    <PrivateRoute allowedRoles={["Neighbour"]}>
                      <Client_Profile />
                    </PrivateRoute>
                  } 
                />
                <Route 
                  path="settings" 
                  element={
                    <PrivateRoute allowedRoles={["Neighbour"]}>
                      <Client_Settings />
                    </PrivateRoute>
                  } 
                />
                <Route 
                  path="dashboard" 
                  element={
                    <PrivateRoute allowedRoles={["Neighbour"]}>
                      <Client_Dashboard />
                    </PrivateRoute>
                  } 
                />
                
              </Route>

              {/* Journalist Routes */}
              <Route path="/journalist" element={<JournoLayout />}>
                <Route 
                  path="dashboard" 
                  element={
                    <PrivateRoute allowedRoles={["Journalist"]}>
                      <Journalist_Dashboard />
                    </PrivateRoute>
                  } 
                />
                <Route 
                  path="manage-posts" 
                  element={
                    <PrivateRoute allowedRoles={["Journalist"]}>
                      <PostManagement />
                    </PrivateRoute>
                  } 
                />
                <Route 
                  path="edit_message" 
                  element={
                    <PrivateRoute allowedRoles={["Journalist"]}>
                      <Journalist_Edit_Message />
                    </PrivateRoute>
                  } 
                />
                <Route 
                  path="viewArticles" 
                  element={
                    <PrivateRoute allowedRoles={["Journalist"]}>
                      <ViewArticles />
                    </PrivateRoute>
                  } 
                />

                <Route 
                  path="profile" 
                  element={
                    <PrivateRoute allowedRoles={["Journalist"]}>
                      <Profile />
                    </PrivateRoute>
                  } 
                />
                
              </Route>

              {/* Admin Routes */}
              <Route path="/admin" element={<AdminLayout />}>
                <Route 
                  path="dashboard" 
                  element={
                    <PrivateRoute allowedRoles={["Admin"]}>
                      <Admin_Dashboard />
                    </PrivateRoute>
                  } 
                />
                <Route 
                  path="users" 
                  element={
                    <PrivateRoute allowedRoles={["Admin"]}>
                      <ViewUsers />
                    </PrivateRoute>
                  } 
                />
                <Route 
                  path="reports" 
                  element={
                    <PrivateRoute allowedRoles={["Admin"]}>
                      <ViewReports />
                    </PrivateRoute>
                  } 
                />
                <Route 
                  path="auditTrails" 
                  element={
                    <PrivateRoute allowedRoles={["Admin"]}>
                      <AuditTrails />
                    </PrivateRoute>
                  } 
                />
              </Route>
            </Routes>
          </AuthProvider>
        </Router>
      </LanguageProvider>
    </PostProvider>
  );
}


export default App;