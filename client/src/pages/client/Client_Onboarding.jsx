import React, { useState, useEffect, useContext } from 'react';
import { jwtDecode } from 'jwt-decode';
import axios from 'axios';
import swal from 'sweetalert2';
import { useNavigate } from "react-router-dom";
import AuthContext from '../../context/AuthContext';
import {baseURL} from "../../lib/useApi"
import useDocumentTitle from '../../hooks/useDocumentTitle';

const Client_Onboarding = () => {
  useDocumentTitle('Neighbour Onboarding');
  
  const [userName, setUserName] = useState('');
  const [userSurname, setUserSurname] = useState('');
  const [address, setAddress] = useState('');
  const [identificationNumber, setIdentificationNumber] = useState('');
  const [error, setError] = useState('');
  const [decodedUser, setDecodedUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [language, setLanguage] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const navigate = useNavigate();
  const { refreshToken } = useContext(AuthContext);
  const tokenString = localStorage.getItem('authTokens');

  useEffect(() => {
  const tokens = JSON.parse(localStorage.getItem('authTokens'));

  if (tokens?.access) {
    const decoded = jwtDecode(tokens.access);
    setUserName(decoded.first_name);
    setUserSurname(decoded.last_name);
    setDecodedUser(decoded);
  }

  setLoading(false);
}, []);


  const isValidSouthAfricanID = (id) => {
    if (!/^\d{13}$/.test(id)) return false;

    let sum = 0;
    for (let i = 0; i < 13; i++) {
        let digit = parseInt(id.charAt(i));
        if ((i + 1) % 2 === 0) {
            digit *= 2;
            if (digit > 9) digit -= 9;
        }
        sum += digit;
    }

    return sum % 10 === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      if (!decodedUser) {
          swal.fire({
            title: "User data is missing.",
            icon: 'error',
            toast: true,
            timer: 6000,
            position: 'top-right',
            timerProgressBar: true,
            showConfirmButton: false,
          });
          return;
      }
  
      const trimmedAddress = address.trim();
  
      // Address validation
      if (!trimmedAddress) {
          swal.fire({
            title: "Please enter your address.",
            icon: 'error',
            toast: true,
            timer: 6000,
            position: 'top-right',
            timerProgressBar: true,
            showConfirmButton: false,
          });
          return;
      }
  
      if (trimmedAddress.length > 255) {
          swal.fire({
            title: "Address must not exceed 255 characters.",
            icon: 'error',
            toast: true,
            timer: 6000,
            position: 'top-right',
            timerProgressBar: true,
            showConfirmButton: false,
          });
          return;
      }
  
      // Regex to prevent repeating hyphens and apostrophes, and to allow only valid characters
      const addressRegex = /^(?!.*[-']{2})(?![-'])([a-zA-Z0-9\s,.'-]{1,253})(?<![-'])$/;
      if (!addressRegex.test(trimmedAddress)) {
          swal.fire({
            title: "Address contains invalid or repeated characters.",
            icon: 'error',
            toast: true,
            timer: 6000,
            position: 'top-right',
            timerProgressBar: true,
            showConfirmButton: false,
          });
          return;
      }
  
      if (!identificationNumber || !language) {
          swal.fire({
            title: "Please fill in all fields.",
            icon: 'error',
            toast: true,
            timer: 6000,
            position: 'top-right',
            timerProgressBar: true,
            showConfirmButton: false,
          });
          return;
      }
  
      if (!/^\d{13}$/.test(identificationNumber)) {
          swal.fire({
            title: "Identification number must be exactly 13 digits.",
            icon: 'error',
            toast: true,
            timer: 6000,
            position: 'top-right',
            timerProgressBar: true,
            showConfirmButton: false,
          });
          return;
      }
  
      if (!isValidSouthAfricanID(identificationNumber)) {
          swal.fire({
            title: "Invalid South African ID number.",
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
  
      let tokens = JSON.parse(localStorage.getItem('authTokens'));
      if (!tokens || !tokens.access) {
          swal.fire({
            title: "You need to be logged in to add a neighbour.",
            icon: 'error',
            toast: true,
            timer: 6000,
            position: 'top-right',
            timerProgressBar: true,
            showConfirmButton: false,
          });
          return;
      }
  
      const decodedToken = jwtDecode(tokens.access);
      const currentTime = Date.now() / 1000;
  
      if (decodedToken.exp < currentTime) {
          try {
              await refreshToken();
              tokens = JSON.parse(localStorage.getItem('authTokens'));
          } catch (error) {
            swal.fire({
              title: "Unable to refresh token. Please log in again.",
              icon: 'error',
              toast: true,
              timer: 6000,
              position: 'top-right',
              timerProgressBar: true,
              showConfirmButton: false,
            });
            return;
          }
      }
  
      const response = await axios.post(
          `${baseURL}/api/neighbours/`,
          {
              user: decodedUser.user_id,
              address: trimmedAddress,  // Use the validated address
              identification_number: identificationNumber,
              language: language,
              phone_number: phoneNumber,
          },
          {
              headers: {
                  Authorization: `Bearer ${tokens.access}`,
              },
          }
      );
  
      if (response.status === 201) {
          swal.fire({
              title: "Neighbour added successfully!",
              icon: "success",
              toast: true,
              timer: 6000,
              position: 'top-right',
              timerProgressBar: true,
              showConfirmButton: false,
          });
          navigate("/");
          setAddress('');
          setIdentificationNumber('');
          setLanguage('');
      } else {
          swal.fire({
              title: "There was an error adding the neighbour.",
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
        console.error('Error:', error);
  
        let errorMessage = "An unexpected error occurred. Please try again.";
        if (error.response && error.response.data) {
            const data = error.response.data;
            const firstKey = Object.keys(data)[0];
            errorMessage = Array.isArray(data[firstKey]) ? data[firstKey][0] : data[firstKey];
        } else if (error.message) {
            errorMessage = error.message;
        }
  
        swal.fire({
            title: errorMessage,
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

  if (loading) {
    return <div className="text-center text-white">Loading...</div>;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-r from-blue-900 to-blue-500 p-5">
      <div className="w-full max-w-md">
        <h2 className="text-2xl font-bold text-white uppercase text-center tracking-widest relative mb-8">
          Onboarding for {userName} {userSurname}
          <span className="block w-12 h-1 bg-blue-300 mx-auto mt-2"></span>
        </h2>

        <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-2xl p-10 shadow-lg border border-white border-opacity-20">
          <p className="text-center text-gray-400 mb-4">
            Welcome aboard, {userName} {userSurname}! Please fill in the details to finalize your application.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <p className="text-red-500 text-center">{error}</p>}

            <textarea
              placeholder="Address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
              rows={3}
              maxLength={255}
              className="w-full px-4 py-3 bg-white bg-opacity-10 border-2 rounded-lg focus:outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-300/30 text-blue-600 resize-none"
            />

            <input 
              type="text" 
              placeholder="Identification Number" 
              value={identificationNumber} 
              onChange={(e) => {
                const value = e.target.value;
                if (/^\d*$/.test(value)) {
                  setIdentificationNumber(value);
                }
              }}
              required 
              maxLength={13}
              className="w-full px-4 py-3 bg-white bg-opacity-10 border-2 rounded-lg focus:outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-300/30 text-blue-600"
            />

            <input 
              type="text" 
              placeholder="Phone Number" 
              value={phoneNumber} 
              onChange={handlePhoneNumberChange} 
              required 
              className="w-full px-4 py-3 bg-gray-200 border rounded-lg focus:outline-none focus:border-blue-500"
            />

            <select 
              value={language} 
              onChange={(e) => setLanguage(e.target.value)} 
              required
              className="w-full px-4 py-3 bg-white bg-opacity-10 border-2 rounded-lg focus:outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-300/30 text-blue-600"
            >
              <option value="">Select Language</option>
              <option value="zu">Zulu</option>
              <option value="xh">Xhosa</option>
              <option value="en">English</option>
              <option value="af">Afrikaans</option>
            </select>

            <button
              type="submit"
              className="w-full p-3 text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition duration-300"
              disabled={loading || !decodedUser}
            >
              Add Neighbour
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Client_Onboarding;
