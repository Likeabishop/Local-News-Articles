import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';

const MainLayout = () => {
  
  return (
    <div className="flex h-screen bg-blue-900 text-md">
      {/* Sidebar on the left */}
      <div className="w-56">
        <Sidebar />
        
      </div>

      {/* Main content area */}
      <div
          className="flex-1 p-6 text-black bg-gray-300" style={{
          borderTopLeftRadius: '50px',
          borderBottomLeftRadius: '50px',
          boxShadow: '0px 0px 5px 5px rgba(0, 0, 255, 0.5)', // Blue glow effect for light mode
          border: '2px solid rgba(255, 255, 255, 0.1)',
          background: "linear-gradient(to right, #555555, #D0D0D0, #555555)"
        }}
      >
        <Outlet/>
      </div>
    </div>
  );
};

export default MainLayout;
