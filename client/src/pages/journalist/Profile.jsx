import React, { useState, useEffect } from "react";
import { jwtDecode } from 'jwt-decode';
import axios from 'axios';
import swal from 'sweetalert2';
import {baseURL} from "../../lib/useApi"
import useDocumentTitle from '../../hooks/useDocumentTitle';

const Profile = () => {
  useDocumentTitle('Profile');
  const [journoData, setJournoData] = useState();

  const [formData, setFormData] = useState({
    firstname: "",
    lastname: "",
    email: "",
    role: "",
  });
  

  const tokenString = localStorage.getItem('authTokens');
    let tokens = tokenString ? JSON.parse(tokenString) : null;
    let decodedUser = tokens?.access ? jwtDecode(tokens.access) : null;

  useEffect(() => {
    const fetchJournoData = async () => {
      try {
        const Useresponse = await axios.get(`${baseURL}/api/users/${decodedUser.user_id}`, {
          headers: { Authorization: `Bearer ${tokens.access}` },
        });

        const data = Useresponse.data;
        
        const journResponse = await axios.get(`${baseURL}/api/journalists`, {
          headers: { Authorization: `Bearer ${tokens.access}` },
        });
        const allJournalists = await journResponse.data;
        const journalist = allJournalists.find(j => j.user === decodedUser.user_id);

        setFormData({
          first_name: data.first_name || "",
          last_name: data.last_name || "",
          email: data.email || "",
          role: data.role || "",
        });
        setJournoData(journalist  || null)

        // Show alert when the page loads
        swal.fire({
          title: "Contact Admin to Update Fields",
          text: "If you need to update fields like first name, last name, or email, please contact the admin.",
          icon: "info",
          toast: true,
          timer: 7000,
          position: 'top-right',
          timerProgressBar: true,
          showConfirmButton: false,
        });
      } catch (error) {
        console.error("Error fetching admin data:", error);
        alert("Failed to fetch user data. Please try again later.");
      }
    };

    fetchJournoData();
  }, [decodedUser.user_id]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
  
    if (name === "phone_number") {
      setJournoData((prevData) => ({
        ...prevData,
        [name]: value,
      }));
    } else {
      setFormData((prevData) => ({
        ...prevData,
        [name]: value,
      }));
    }
  };
  
  const validatePhoneNumber = (phoneNumber) => {
    const phoneRegex = /^0\d{9}$/; // South African phone numbers (10 digits, starting with 0)
    return phoneRegex.test(phoneNumber);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validatePhoneNumber(journoData.phone_number)) {
      swal.fire({
        title: "Invalid Phone Number",
        text: "Please enter a valid South African phone number (10 digits starting with 0).",
        icon: "error",
        toast: true,
        timer: 5000,
        position: 'top-right',
        timerProgressBar: true,
        showConfirmButton: false,
      });
      return;
    }

    try {
      const response = await fetch(`${baseURL}/api/journalists/${journoData.journalist_id}/`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tokens.access}`
        },
        body: JSON.stringify({
          phone_number: journoData.phone_number
        }),
      });
      

      if (response.ok) {
        swal.fire({
          title: "Profile updated successfully!",
          icon: "success",
          toast: true,
          timer: 5000,
          position: 'top-right',
          timerProgressBar: true,
          showConfirmButton: false,
        });
      } else {
        swal.fire({
          title: "Error updating profile",
          text: "Please try again.",
          icon: "error",
          toast: true,
          timer: 5000,
          position: 'top-right',
          timerProgressBar: true,
          showConfirmButton: false,
        });
      }
      
    } catch (error) {
      console.error("Error:", error);
      swal.fire({
        title: "Unexpected Error",
        text: "Please try again later.",
        icon: "error",
        toast: true,
        timer: 5000,
        position: 'top-right',
        timerProgressBar: true,
        showConfirmButton: false,
      });
    }
  };

  if (!journoData) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-100 dark:bg-gray-800">
        <p className="text-white">Loading profile...</p>
      </div>
    );
  }
  

  return (
    <div className="flex justify-center items-center w-[1oo%] h-full bg-gray-100">
      <form
        onSubmit={handleSubmit}
        className="bg-white shadow-md rounded-lg p-6 w-full max-w-md"
      >
        <h2 className="text-xl font-bold mb-4">Edit Personal Information</h2>

        {/* First Name */}
        <div className="mb-4">
          <label
            htmlFor="first_name"
            className="block font-medium text-gray-700"
          >
            First Name
          </label>
          <input
            type="text"
            id="first_name"
            name="first_name"
            value={formData.first_name}
            onChange={handleInputChange}
            disabled
            className="w-full px-4 py-2 border rounded-lg bg-gray-100"
          />
        </div>

        {/* Last Name */}
        <div className="mb-4">
          <label htmlFor="last_name" className="block font-medium text-gray-700">
            Last Name
          </label>
          <input
            type="text"
            id="last_name"
            name="last_name"
            value={formData.last_name}
            onChange={handleInputChange}
            disabled
            className="w-full px-4 py-2 border rounded-lg bg-gray-100"
          />
        </div>

        {/* Email */}
        <div className="mb-4">
          <label htmlFor="email" className="block font-medium text-gray-700">
            Email
          </label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleInputChange}
            disabled
            className="w-full px-4 py-2 border rounded-lg bg-gray-100"
          />
        </div>

        {/* Phone Number */}
        <div className="mb-4">
          <label htmlFor="phone_number" className="block font-medium text-gray-700">
            Phone Number
          </label>
          <input
            type="text"
            id="phone_number"
            name="phone_number"
            value={journoData?.phone_number ?? ""}
            onChange={handleInputChange}
            className="w-full px-4 py-2 border rounded-lg dark:bg-black dark:text-white"
          />
        </div>
        {/* Submit Button */}
        <div className="mt-6">
          <button
            type="submit"
            className="w-full bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600"
          >
            Update Information
          </button>
        </div>
      </form>
    </div>
  );
};

export default Profile;
