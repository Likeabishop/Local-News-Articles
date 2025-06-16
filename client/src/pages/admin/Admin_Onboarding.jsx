import React, { useState, useEffect, useContext } from 'react';
import { jwtDecode } from 'jwt-decode';
import axios from 'axios';
import swal from 'sweetalert2';
import { useNavigate } from "react-router-dom";
import AuthContext from '../../context/AuthContext';
import {baseURL} from "../../lib/useApi"
import useDocumentTitle from '../../hooks/useDocumentTitle';

axios.defaults.withCredentials = true;

const Admin_Onboarding = () => {
  useDocumentTitle('Admin Onboarding');

  const [userName, setUserName] = useState('');
  const [userSurname, setUserSurname] = useState('');
  const [error, setError] = useState('');
  const [decodedUser, setDecodedUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [csrf, setCSRF] = useState();
  const navigate = useNavigate();
  const { refreshToken } = useContext(AuthContext);
  const tokenString = localStorage.getItem('authTokens');

  useEffect(() => {
    if (tokenString) {
      const tokens = JSON.parse(tokenString);
      if (tokens.access) {
        const decoded = jwtDecode(tokens.access);

        setUserName(decoded.first_name);
        setUserSurname(decoded.last_name);
        setDecodedUser(decoded);

        if (decoded.role !== 'Admin') {
          setError('You do not have permission to onboard an admin.');
        }
      }
    }
    setLoading(false);
  }, [tokenString]);
  

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!decodedUser || decodedUser.role !== 'Admin') {
      setError('Only Admins can complete this process.');
      return;
    }

    let tokens = JSON.parse(tokenString);

    if (!tokens || !tokens.access) {
      setError('You need to be logged in to onboard an admin.');
      return;
    }

    const decodedToken = jwtDecode(tokens.access);
    const currentTime = Date.now() / 1000;

    if (decodedToken.exp < currentTime) {
      try {
        await refreshToken();
        tokens = JSON.parse(tokenString);
      } catch (error) {
        setError('Unable to refresh token. Please log in again.');
        return;
      }
    }
    try {
      const response = await axios.post(
        `${baseURL}/api/admins/`,
        {
          user: decodedUser.user_id,
        },
        {
          headers: {
            Authorization: `Bearer ${tokens.access}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.status === 201) {
        swal.fire({
          title: "Admin onboarded successfully!",
          icon: "success",
          toast: true,
          timer: 6000,
          position: 'top-right',
          timerProgressBar: true,
          showConfirmButton: false,
        });
        navigate('/admin/login');

      } else {
        setError('There was an error onboarding the admin. Please try again.');
      }
    } catch (error) {
      console.error('Error onboarding admin:', error);
      swal.fire({
          title: 'There was an error onboarding the admin. Please try again.',
          icon: "error",
          toast: true,
          timer: 6000,
          position: 'top-right',
          timerProgressBar: true,
          showConfirmButton: false,
        });
    }
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-r from-blue-900 to-blue-500 p-5">
      <div className="w-full max-w-md">
        <h2 className="text-2xl font-bold text-white uppercase text-center tracking-widest relative mb-8">
          Admin Onboarding for {userName} {userSurname}
          <span className="block w-12 h-1 bg-blue-300 mx-auto mt-2"></span>
        </h2>

        {/* Display onboarding content */}
        <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-2xl p-10 shadow-lg border border-white border-opacity-20">
          <p className="text-center text-gray-400 mb-4">
            Welcome, {userName} {userSurname}! Please click the button below to complete the admin onboarding.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <p className="text-red-500 text-center">{error}</p>}

            <button
              type="submit"
              className="w-full p-3 text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition duration-300"
              disabled={loading || !decodedUser}
            >
              Complete Onboarding
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Admin_Onboarding;
