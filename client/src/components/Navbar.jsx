import { Link } from "react-router-dom";
import SettingsIcon from "@mui/icons-material/Settings";
import { FaBars, FaTimes } from "react-icons/fa";
import AuthContext from "../context/AuthContext"
import React, { useContext, useState } from 'react';
import JournoSearchBar from "./JournoSearchBar";
import PropTypes from 'prop-types';

const Navbar = ({
    searchTerm,
    handleSearch,
    isSearchActive
}) => {
  //const [sidebarOpen, setSidebarOpen] = useState(false);
  const {user, logoutUser} = useContext(AuthContext)
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="relative">
      <nav
        className={`flex items-center justify-between w-[100%] p-4 text-white bg-gradient-to-r from-blue-900 to-blue-800`}
        style={{
          background:
            "linear-gradient(to right, #000080, #00008B, #000080)",
        }}
      >
        <div className="flex items-center">
          <Link to="/journalist/dashboard">
            <label htmlFor="logo">
              <b className="pl-8 text-3xl cursor-pointer">Local News Articles</b>
            </label>
          </Link>
        </div>

        <div className="hidden md:flex items-center space-x-4 ml-auto">
          <JournoSearchBar 
  searchTerm={searchTerm}
  handleSearch={handleSearch}
  isSearchActive={isSearchActive}
/>

          {/* Desktop Items */}
          <div className="hidden md:flex items-center space-x-4"></div>

          {/* Settings Icon */}
          <Link to="/journalist/settings">
            <div className="relative cursor-pointer">
              <SettingsIcon />
            </div>
          </Link>

          {/* Logout Icon */}
          <div className="flex items-center cursor-pointer" onClick={logoutUser}>
            {" "}
            {/* Change to your logout logic */}
            <div className="pr-2">Logout</div>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6 text-white"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 17h5l-1.405 1.405A2 2 0 0116 21H8a2 2 0 01-1.595-3.595L5 17h5m5-6V8a5 5 0 10-10 0v3m10 3v-3m0 3H5m14 0h-5"
              />
            </svg>
          </div>
        </div>

        {/* Hamburger Menu for Small Screens */}
        <div className="md:hidden flex items-center">
          <button onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <FaTimes size={24} /> : <FaBars size={24} />}
          </button>
        </div>
      </nav>

      {/* Mobile Menu */}
      {menuOpen && (
  <div className="md:hidden absolute top-16 right-4 bg-blue-900 p-4 rounded-lg shadow-lg w-48">
    
    {/* Search */}
    <div className="flex items-center justify-between text-white hover:bg-blue-800 px-3 py-2 rounded cursor-pointer w-full">
      <div>Search</div>
      <JournoSearchBar
        searchTerm={searchTerm}
        handleSearch={handleSearch}
        isSearchActive={isSearchActive}
      />
    </div>

    {/* Logout */}
    <div
      className="flex items-center justify-between text-white hover:bg-blue-800 px-3 py-2 rounded cursor-pointer mt-4 w-full"
      onClick={logoutUser}
    >
      <div>Logout</div>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className="h-6 w-6 text-white"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M17 16l4-4m0 0l-4-4m4 4H3"
        />
      </svg>
    </div>
  </div>
)}

    </div>
  );
};

Navbar.propTypes = {
  searchTerm: PropTypes.string.isRequired,
  handleSearch: PropTypes.func.isRequired,
  isSearchActive: PropTypes.bool
};

export default Navbar;
