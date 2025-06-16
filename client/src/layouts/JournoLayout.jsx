import React, {useState} from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import JournoSidebar from '../components/JournoSidebar';
import { useLocation } from "react-router-dom";

const JournoLayout = () => {

  const allowedSearchPaths = [
  "/journalist/viewArticles",
  "/journalist/manage-posts",
  "/journalist/edit_message"
];

const location = useLocation();
const isSearchActive = allowedSearchPaths.includes(location.pathname);
const [searchTerm, setSearchTerm] = useState("");

const handleSearch = (e) => {
  if (!isSearchActive) return; // Don't do anything if path isn't allowed
  setSearchTerm(e.target.value);
};
  
  return (
    <div className="flex h-screen text-md">
      {/* Navbar overlaid on top */}
      <div className="w-full fixed top-0 left-0 z-20">
        <Navbar 
          searchTerm={searchTerm}
           handleSearch={handleSearch}
           isSearchActive={isSearchActive}
        />
      </div>
      {/* Sidebar on the left */}
      <div className="w-64 pt-16"> {/* Adjusted padding for the Navbar */}
        <JournoSidebar />
      </div>

      {/* Main content area */}
      <div className='flex-grow pt-16 flex flex-col relative'>
        <Outlet 
        context={{
           searchTerm,
           handleSearch,
           setSearchTerm,
           isSearchActive
        }} />

        <div className="mt-auto pl-1 pb-1"> {/* Add margin-right to the footer container */}
          <Footer />
        </div>
      </div>
    </div>
  );
};

export default JournoLayout;
