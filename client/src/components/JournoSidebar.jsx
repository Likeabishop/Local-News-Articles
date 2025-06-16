import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import TimeDate from "./TimeDate";
import { jwtDecode } from 'jwt-decode';
import axios from "axios";
import {baseURL} from "../lib/useApi"

const JournoSidebar = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const location = useLocation();
  const [decodedUser, setDecodedUser] = useState();
  const [date, setDate] = useState(new Date());
  
  useEffect(() => {
      const tokenString = localStorage.getItem('authTokens');
      const tokens = JSON.parse(tokenString);
      if (tokens?.access) {
        const decoded = jwtDecode(tokens.access);
        setDecodedUser(decoded);
      }
    
  }, []); // Empty dependency array to run only once on mount

  const menuItems = [
    { name: "Home", path: "/journalist/dashboard" },
    { name: "Profile", path: "/journalist/profile" },
    { name: "Post Management", path: "/journalist/edit_message" },
  ];

  useEffect(() => {
    const fetchJournoData = async () => {
      if (!decodedUser?.user_id) {
        console.error("No user_id found in token");
        return;
      }
      const tokenString = localStorage.getItem('authTokens');
      const tokens = JSON.parse(tokenString);
  
      try {
        const response = await axios.get(
          `${baseURL}/api/users/${decodedUser.user_id}`,
          {
            headers: { Authorization: `Bearer ${tokens.access}` },
          }
        );
      } catch (error) {
        console.error("Error fetching journalist data:", error);
        if (error.response?.status === 401) {
          console.log("Unauthorized - Please log in again");
        } else {
          console.log("Failed to load name");
        }
      }
    };
  
    if (decodedUser) {
      fetchJournoData();
    }
  }, [decodedUser]);
  


  useEffect(() => {
    const index = menuItems.findIndex(
      (item) => item.path === location.pathname
    );
    setActiveIndex(index);
  }, [location.pathname, menuItems]);

  return (
    <div
      className="bg-gradient-to-b from-blue-950 via-blue-800 to-blue-900 text-white w-60 h-full flex flex-col"
    >
      <div className="flex flex-col items-center mb-4 pt-6">
        <img
          src="/"
          alt="Profile"
          className="bg-white rounded-full w-24 h-24"
        />
        <div className="flex flex-col items-center mt-1">
          <p className="text-sm dark:text-gray-200 text-center"> Journalist</p>
          <p className="text-lg font-semibold text-center">{decodedUser?.last_name + ' ' + decodedUser?.first_name}</p>
        </div>
      </div>

      <div className="w-full flex justify-center">
        <div className="bg-black h-[1px] w-[90%] rounded-full" />
      </div>

      <nav className="flex flex-col space-y-2 pl-6 pr-6 mb-4">
        {menuItems.map((item, index) => (
          <Link
            key={index}
            to={item.path}
            onClick={() => setActiveIndex(index)}
            className={`flex items-center space-x-2 px-3 py-2 rounded text-left text-lg ${
              activeIndex === index
                ? "bg-blue-500 dark:bg-gray-500"
                : "hover:bg-blue-600 dark:hover:bg-gray-700"
            }`}
          >
            <span>{item.name}</span>
          </Link>
        ))}
      </nav>
      <div className="w-full flex justify-center">
        <div className="bg-black h-[1px] w-[90%] rounded-full" />
      </div>
      {/* Calendar Section */}
      <div className="pl-6 pr-6 pt-8">
        <TimeDate />
      </div>
      <div className="p-1">
      
      </div>
    </div>
  );
};

export default JournoSidebar;
