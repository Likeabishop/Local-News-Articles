import React, { useState, useEffect, useContext } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FaTachometerAlt, FaUserMd, FaEnvelope, FaUser, FaCog, FaSignOutAlt } from 'react-icons/fa'; // Import the icons
import AuthContext from "../context/AuthContext"
import { useLanguage } from "../context/LanguageContext";
import { usePost } from "../context/PostContext";

const Sidebar = () => {
  const {user, logoutUser} = useContext(AuthContext)
  const [activeIndex, setActiveIndex] = useState(0);
  const { showForm, setShowForm, setSelectedPost } = usePost();
  const [date, setDate] = useState(new Date());

  const location = useLocation();
  const { translations } = useLanguage();

  const menuItems = [
    { name: translations.dashboard || 'Dashboard' , path: '/dashboard', icon: <FaTachometerAlt /> },
    { name: translations.profile || 'Profile', path: '/profile', icon: <FaUser /> },
    { name: translations.settings || 'Settings', path: '/settings', icon: <FaCog /> },
  ];

  useEffect(() => {
    const index = menuItems.findIndex(item => item.path === location.pathname);
    setActiveIndex(index);
  }, [location.pathname]);
  

  return (
    <div className="bg-gradient-to-b from-blue-900 via-blue-800 to-blue-900 text-white w-56 h-full flex flex-col p-6">
      <div className="flex flex-col items-center mb-8">
        <h1 className="text-xl font-bold">Local </h1>
        <h1 className="text-xl font-bold">News</h1>
        <h1 className="text-xl font-bold">Articles</h1>
      </div>
      <nav className="flex flex-col space-y-2">
        {menuItems.map((item, index) => (
          <Link
            key={index}
            to={item.path}
            onClick={() => setActiveIndex(index)}
            className={`flex items-center space-x-2 px-4 py-3 rounded text-left text-lg ${
              activeIndex === index ? 'bg-blue-700 dark:bg-gray-700' : 'hover:bg-blue-700 dark:hover:bg-gray-700'
            }`}
          >
            {/* Render icon */}
            <span className="text-2xl">{item.icon}</span>
            <span>{item.name}</span>
          </Link>
        ))}
        <button onClick={logoutUser} className="cursor-pointer flex items-center space-x-2 px-4 py-3 rounded text-left text-lg hover:bg-blue-700 dark:hover:bg-gray-700">
        <FaSignOutAlt className="text-2xl" />
          <span>Logout</span>
      </button>
      <div className="w-full flex justify-center">
        <div className="bg-black h-[1px] w-[100%] rounded-full" />
      </div>
      {/* +Post Button */}
      <button
              onClick={() => {
                setShowForm(!showForm)
                setSelectedPost(null); // Hide expanded post
              }}
              className="cursor-pointer bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600 mb-4"
            >
              +Post
            </button>
      </nav>
    </div>
  );
};

export default Sidebar;
