import React, { useState, useEffect, useContext } from 'react';
import { jwtDecode } from 'jwt-decode';
import axios from 'axios';
import swal from 'sweetalert2';
import { useNavigate } from "react-router-dom";
import AuthContext from '../../context/AuthContext';
import {baseURL} from "../../lib/useApi"
import useDocumentTitle from '../../hooks/useDocumentTitle';

axios.defaults.withCredentials = true;

const Journalist_Onboarding = () => {
  useDocumentTitle('Journalist Onboarding');

  const [phoneNumber, setPhoneNumber] = useState('');
  const [error, setError] = useState('');
  const [decodedUser, setDecodedUser] = useState(null);
  const [journalist, setJournalist] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { refreshToken } = useContext(AuthContext);
  const tokenString = localStorage.getItem('authTokens');

  useEffect(() => {
    if (tokenString) {
      const tokens = JSON.parse(tokenString);
      if (tokens.access) {
        const decoded = jwtDecode(tokens.access);
        console.log("Decoded JWT Token:", decoded);
        setDecodedUser(decoded);

        if (decoded.role !== 'Journalist') {
          setError('Only journalists can complete this process.');
        }
      }
    }
    setLoading(false);
  }, [tokenString]);

  useEffect(() => {
    const fetchJournalistId = async () => {
      try {
        if (!tokenString) throw new Error("Missing token");

        const tokens = JSON.parse(tokenString);
        const decoded = jwtDecode(tokens.access);
        setDecodedUser(decoded);

        if (decoded.role !== 'Journalist') {
          swal.fire({
            title: 'Only journalists can complete this process.',
            icon: 'error',
            toast: true,
            timer: 6000,
            position: 'top-right',
            timerProgressBar: true,
            showConfirmButton: false,
      });
      return;
        }

        const response = await axios.get(`${baseURL}/api/journalists/`, {
          headers: { Authorization: `Bearer ${tokens.access}` },
        });

        const journalistData = response.data.find(j => j.user === decoded.user_id);
        if (journalistData) {
          setJournalist(prev => ({ ...prev, journalist_id: journalistData.journalist_id }));
        } else {
          swal.fire({
            title: "Journalist profile not found for this user.",
            icon: 'error',
            toast: true,
            timer: 6000,
            position: 'top-right',
            timerProgressBar: true,
            showConfirmButton: false,
      });
      return;
        }
      } catch (err) {
        console.error('Failed to fetch journalist list:', err);
        swal.fire({
            title: err.message,
            icon: 'error',
            toast: true,
            timer: 6000,
            position: 'top-right',
            timerProgressBar: true,
            showConfirmButton: false,
      });
      return;
      } finally {
        setLoading(false);
      }
    };

    fetchJournalistId();
  }, [tokenString]);


  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (!decodedUser || decodedUser.role !== 'Journalist') {
        swal.fire({
          title: 'Only journalists can complete this process.',
            icon: 'error',
            toast: true,
            timer: 6000,
            position: 'top-right',
            timerProgressBar: true,
            showConfirmButton: false,
          });
          return;
      }

      let tokens = JSON.parse(localStorage.getItem('authTokens'));
      if (!tokens || !tokens.access) {
        swal.fire({
            title: 'You need to be logged in to onboard as a journalist.',
            icon: 'error',
            toast: true,
            timer: 6000,
            position: 'top-right',
            timerProgressBar: true,
            showConfirmButton: false,
          });
          return;
      }

      if (!validatePhoneNumber()) {
            swal.fire({
              title: 'Please enter a valid phone number starting with 0 and 10 digits long.',
              icon: 'error',
              toast: true,
              timer: 6000,
              position: 'top-right',
              timerProgressBar: true,
              showConfirmButton: false,
            });
            return;
          }

      const response = await axios.patch(
        `${baseURL}/api/journalists/${journalist.journalist_id}/`,
        { phone_number: phoneNumber },
        {
          headers: {
            Authorization: `Bearer ${tokens.access}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.status === 200) {
        swal.fire({
          title: "Journalist onboarded successfully!",
          icon: "success",
          toast: true,
          timer: 6000,
          position: 'top-right',
          timerProgressBar: true,
          showConfirmButton: false,
        });
        navigate("/");
      } else {
        swal.fire({
          title: "There was an error onboarding the journalist.",
            icon: 'error',
            toast: true,
            timer: 6000,
            position: 'top-right',
            timerProgressBar: true,
            showConfirmButton: false,
          });
          return;
      }
    } catch (error) {
      console.error('Error onboarding journalist:', error);
      swal.fire({
          title: error.message || "An unexpected error occurred.",
            icon: 'error',
            toast: true,
            timer: 6000,
            position: 'top-right',
            timerProgressBar: true,
            showConfirmButton: false,
          });
          return;
    }
  };

  // Phone number validation (starts with '0' and has exactly 10 digits)
  const handlePhoneNumberChange = (e) => {
    const value = e.target.value;
    // Allow only digits and ensure it starts with '0' and is exactly 10 digits long
    if (/^\d*$/.test(value) && value.length <= 10) {
      setPhoneNumber(value);
      setError(''); // Clear any existing errors
    }
  };

  // Phone number validation function
  const validatePhoneNumber = () => {
    const phoneRegex = /^0\d{9}$/; // Must start with '0' and be followed by 9 digits
    if (!phoneRegex.test(phoneNumber)) {
      setError('Please enter a valid phone number starting with 0 and 10 digits long.');
      return false;
    }
    return true;
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-r from-blue-900 to-blue-500 p-5">
      <div className="w-full max-w-md">
        <h2 className="text-2xl font-bold text-white uppercase text-center tracking-widest relative mb-8">
          Journalist Onboarding
          <span className="block w-12 h-1 bg-blue-300 mx-auto mt-2"></span>
        </h2>
        <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-2xl p-10 shadow-lg border border-white border-opacity-20">
          <p className="text-center text-gray-400 mb-4">
            Welcome, {decodedUser?.first_name} {decodedUser?.last_name}! Please enter your phone number to complete the onboarding process.
          </p>
          <form onSubmit={handleSubmit} className="space-y-4">
            <input 
              type="text" 
              placeholder="Phone Number" 
              value={phoneNumber} 
              onChange={handlePhoneNumberChange} 
              required 
              className="w-full px-4 py-3 bg-gray-200 border rounded-lg focus:outline-none focus:border-blue-500"
            />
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

export default Journalist_Onboarding;
