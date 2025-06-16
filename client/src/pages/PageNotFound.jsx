import React from 'react';
import { useNavigate } from 'react-router-dom';
import useDocumentTitle from '../hooks/useDocumentTitle';

const PageNotFound = () => {
  useDocumentTitle('Page Not Found');
  const navigate = useNavigate();

  const handleGoHome = () => {
    navigate('/');
  };

  return (
    <div className="flex flex-col items-center justify-center h-screen bg-gray-100 text-center">
      <h1 className="text-4xl font-bold text-red-600">404 Page Not Found</h1>
      <p className="text-lg text-gray-600 mt-4">Your requested page was not found.</p>
      <div className="mt-6 flex gap-4">
        <button
          onClick={handleGoHome}
          className="px-6 py-2 text-white bg-blue-500 rounded-md hover:bg-blue-600 transition duration-300"
        >
          Go To Login Page
        </button>
      </div>
    </div>
  );
};

export default PageNotFound;
