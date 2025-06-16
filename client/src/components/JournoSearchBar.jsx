import React from 'react'
import { FaSearch } from "react-icons/fa";
import PropTypes from 'prop-types';

const JournoSearchBar = ({ handleSearch, searchTerm, isSearchActive }) => {

  return (
    <div className="relative">
    
            {" "}
            {/* Wrap input and icon in a relative div */}
            <input
              type="text"
              value={searchTerm}
              onChange={handleSearch}
              placeholder="Search by keyword"
              className="px-3 py-2 rounded-md text-white pl-8"
              style={{
                width: "400px",
                backgroundColor: isSearchActive ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.05)",
                cursor: isSearchActive ? "text" : "not-allowed"
              }}
              disabled={!isSearchActive}
            />
            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm">
              <FaSearch size={14} />
            </span>
          </div>
  )
}

JournoSearchBar.propTypes = {
  searchTerm: PropTypes.string.isRequired,
  handleSearch: PropTypes.func.isRequired,
  isSearchActive: PropTypes.bool.isRequired
};

export default JournoSearchBar