import React, { useState } from 'react';
import { Card, CardContent } from './ui/card';
import { FiSearch } from 'react-icons/fi'; // Importing a search icon from react-icons
import { useLanguage } from '../context/LanguageContext';

const SearchBar = ({ className, searchQuery, setSearchQuery, handleSearchChange, placeholder }) => {
  const {translations} = useLanguage();
  
  return (
    <div className="flex-col">
      {/* New Card Above Profile */}
      <Card
        className="w-[290px] h-[100px] text-white"
        style={{
          background: 'linear-gradient(to right, #001f3f, #007bff, #001f3f)'
        }}
      >
        <CardContent className="flex flex-col justify-center h-full px-4">
          <h3 className="text-2xl font-semibold text-center mb-2">{translations.postList}</h3>
          
          {/* Search Bar */}
          <div className="flex items-center bg-white rounded-md px-2 py-1 text-gray-300">
            <FiSearch className="mr-2 text-gray-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder={placeholder}
              className="bg-transparent outline-none placeholder-gray-500 text-gray-500 w-full"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default SearchBar;