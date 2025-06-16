import React, { useState, useEffect, useContext } from 'react';
import { Outlet, Link } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import axios from "axios";
import {baseURL} from "../lib/useApi";
import AuthContext from "../context/AuthContext"

const AdminLayout = () => {
  const [decodedUser, setDecodedUser] = useState();
  const [admins, setAdmins] = useState([]);
  const [admin, setAdmin] = useState();
  const {user, logoutUser} = useContext(AuthContext)

  const tokenString = localStorage.getItem('authTokens');

  useEffect(() => {
      const fetchAdmins = async () => {
        if (tokenString) {
          const tokens = JSON.parse(tokenString);
          if (tokens.access) {
            const decoded = jwtDecode(tokens.access);
            setDecodedUser(decoded);
    
            try {
              const res = await axios.get(`${baseURL}/api/admins/`, {
                headers: {
                  'Authorization': `Bearer ${tokens.access}`
                }
              });
    
              const allAdmins = res.data;
              setAdmins(allAdmins); 
  
              const myAdmin = allAdmins.find(a => a.user === decoded.user_id);
              setAdmin(myAdmin || null); 
            } catch (error) {
              console.error("Failed to fetch admins:", error);
            }
          }
        }
      };
    
      fetchAdmins();
    }, [tokenString]);

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-sky-800 text-white flex flex-col">
        <div className="p-4 text-2xl font-bold border-b border-gray-700">
          <Link to="/admin/dashboard">
            Local News Articles
          </Link>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <Link to="/admin/dashboard" className="block px-3 py-2 rounded hover:bg-gray-700">Dashboard</Link>
          <Link to="/admin/users" className="block px-3 py-2 rounded hover:bg-gray-700">Users</Link>
          <Link to="/admin/reports" className="block px-3 py-2 rounded hover:bg-gray-700">Reports</Link>
          <Link to="/admin/auditTrails" className="block px-3 py-2 rounded hover:bg-gray-700">Audit Trails</Link>
        </nav>
      </aside>

      {/* Main Area */}
      <div className="flex-1 flex flex-col">
        {/* Top Navbar */}
        <header className="bg-white shadow p-4 flex justify-between items-center">
          <h1 className="text-xl font-semibold text-blue-600">Admin</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">Welcome, {decodedUser?.first_name + ' ' + decodedUser?.last_name}</span>
            <button 
              onClick={logoutUser} 
              className="px-3 py-1 bg-sky-800 hover:bg-sky-600 text-white rounded text-sm"
            >
              Logout
            </button>
          </div>
        </header>


        {/* Content Area */}
        <main className="flex-1 p-6 bg-white overflow-auto">
          {<Outlet /> || <p className="text-gray-700">Select an item from the sidebar.</p>}
        </main>
      </div>
    </div>
  )
}

export default AdminLayout
