import React from 'react';
import { useNavigate } from 'react-router-dom';
import useDocumentTitle from '../hooks/useDocumentTitle';

const Unauthorized = () => {
  useDocumentTitle('Unauthorized');
  const navigate = useNavigate();

  const handleGoBack = () => {
    navigate(-2);
  };

  const handleGoHome = () => {
    navigate('/');
  };

  return (
    <div className="flex flex-col items-center justify-center h-screen bg-gray-100 text-center">
      <h1 className="text-4xl font-bold text-red-600">401 Unauthorized</h1>
      <p className="text-lg text-gray-600 mt-4">You do not have permission to access this page.</p>
      <div className="mt-6 flex gap-4">
        <button
          onClick={handleGoBack}
          className="px-6 py-2 text-white bg-blue-500 rounded-md hover:bg-blue-600 transition duration-300"
        >
          Go Back
        </button>
        <button
          onClick={handleGoHome}
          className="px-6 py-2 text-white bg-blue-500 rounded-md hover:bg-blue-600 transition duration-300"
        >
          Go Home
        </button>
      </div>
    </div>
  );
};

export default Unauthorized;
