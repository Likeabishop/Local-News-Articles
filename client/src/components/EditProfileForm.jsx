import React, { useEffect, useState, useContext } from 'react';
import { useLanguage } from "../context/LanguageContext";
import AuthContext from "../context/AuthContext";
import imageCompression from 'browser-image-compression';
import { FaUpload } from 'react-icons/fa';
import axios from 'axios';
import swal from 'sweetalert2';
import { jwtDecode } from 'jwt-decode';
import { Card, CardContent, CardFooter, CardHeader } from './ui/card';
import PropTypes from 'prop-types';
import {baseURL} from "../lib/useApi"

const EditProfileForm = ({
  onClose,
  neighbour,
  setNeighbour,
  }) => {
  const [userProfile, setUserProfile] = useState(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');
  const [profilePic, setProfilePic] = useState();
const tokenString = localStorage.getItem('authTokens');
  const token = JSON.parse(tokenString);
  const { refreshToken } = useContext(AuthContext);
  let tokens = tokenString ? JSON.parse(tokenString) : null;
  let decodedUser = tokens?.access ? jwtDecode(tokens.access) : null;
  const { translations } = useLanguage();

  useEffect(() => {
    const fetchProfile = async () => {
      if (!decodedUser) {
        setError('User not found. Please login again.');
        return;
      }

      const currentTime = Date.now() / 1000;
      if (tokens?.access && decodedUser.exp < currentTime) {
        await refreshToken();
        tokens = JSON.parse(localStorage.getItem('authTokens'));
        decodedUser = jwtDecode(tokens.access);
      }

      try {
        const userRes = await axios.get(`${baseURL}/api/users/${decodedUser.user_id}`, {
          headers: { Authorization: `Bearer ${tokens.access}` },
        });

        const neighbourRes = await axios.get(`${baseURL}/api/neighbours`, {
          headers: { Authorization: `Bearer ${tokens.access}` },
        });

        const userData = userRes.data;
        const allNeighbours = neighbourRes.data;
        const neighbour = allNeighbours.find(n => n.user === decodedUser.user_id);

        setUserProfile(userData);
        setFirstName(userData.first_name || '');
        setLastName(userData.last_name || '');
        setEmail(userData.email || '');
        setRole(userData.role || '');
        setAddress(neighbour.address || '');
        setNeighbour(neighbour)
      } catch (err) {
        console.error('Error fetching user profile:', err);
        setError('Failed to load profile.');
      }
    };

    fetchProfile();
  }, []);

  const compressImage = async (file) => {
    const options = {
      maxSizeMB: 1, // Target size in MB
      maxWidthOrHeight: 1920, // Max dimensions
      useWebWorker: true,
    };
  
    try {
      const compressedFile = await imageCompression(file, options);
      return compressedFile;
    } catch (error) {
      console.error('Error compressing the image:', error);
      return undefined;
    }
  };

  const handleUpload = async (profilePic) => {

    if (!profilePic) {
      swal.fire({
                title: "No file selected.",
                icon: "error",
                toast: true,
                timer: 4000,
                position: "top-right",
                timerProgressBar: true,
                showConfirmButton: false,
              });
      return;
    }
  
    const compressedFile = await compressImage(profilePic);
  
    if (!compressedFile) {
      swal.fire({
        title: "Error compressing the image",
        icon: "error",
        toast: true,
        timer: 4000,
        position: "top-right",
        timerProgressBar: true,
        showConfirmButton: false,
      });
      return;
    }
    
      const formData = new FormData()
      formData.append(
        'profilePictureUpload',
        compressedFile,
        profilePic.name // This ensures the original filename (and extension) is preserved
      );
      

    try {
      const data = await axios.patch(`${baseURL}/api/neighbours/${neighbour.neighbour_id}/`, formData, {
        headers: {
          'Authorization': `Bearer ${tokens.access}`,
          'Content-Type': 'multipart/form-data',
        },
      });
      if (data) {
        swal.fire({
          title: "Profile picture updated successfully",
          icon: "success",
          toast: true,
          timer: 4000,
          position: "top-right",
          timerProgressBar: true,
          showConfirmButton: false,
        });
        try {
                const res = await axios.get(`${baseURL}/api/neighbours/`, {
                  headers: {
                    'Authorization': `Bearer ${token.access}`
                  }
                });
      
                const allNeighbours = res.data;
    
                const myNeighbour = allNeighbours.find(n => n.user === decodedUser.user_id);
                setNeighbour(myNeighbour || null); // <-- Save your own neighbour separately
                
              } catch (error) {
                console.error("Failed to fetch neighbours:", error);
              }
      } else {
        swal.fire({
          title: "Error updating profile picture",
          icon: "error",
          toast: true,
          timer: 4000,
          position: "top-right",
          timerProgressBar: true,
          showConfirmButton: false,
        });
      }
    } catch (error) {
      swal.fire({
        title: "Error uploading profile picture",
        icon: "error",
        toast: true,
        timer: 4000,
        position: "top-right",
        timerProgressBar: true,
        showConfirmButton: false,
      });
      console.error('Error uploading profile picture:', error);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      setProfilePic(e.target.files[0]); // Store the File object itself for uploading
    }
  };
  return (
    <div className="flex justify-center items-center text-black">
      <div className="px-4">
        <Card className="scrollable h-full overflow-y-auto flex flex-col p-4">
          <button 
            onClick={onClose} 
            className="text-gray-500 text-sm text-left hover:text-sky-500 cursor-pointer transition-colors duration-200"
            aria-label="Close form"
          >
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              className="h-6 w-6" 
              viewBox="0 0 20 20" 
              fill="currentColor"
            >
              <path 
                fillRule="evenodd" 
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" 
                clipRule="evenodd" 
              />
            </svg>
          </button>
            <CardContent className="flex flex-col h-full">
          <div className="text-center mb-4">
            <h2 className="text-2xl font-bold">{translations.editProfile}</h2>
          </div>

              {error && <p className="text-red-500 text-center mb-2">{error}</p>}
              <form className="flex flex-col space-y-4 text-gray-800">
                <input
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  type="text"
                  placeholder="First Name"
                  className="border p-2 w-full bg-gray-200 text-gray-500 cursor-not-allowed"
                  disabled
                />
                <input
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  type="text"
                  placeholder="Last Name"
                  className="border p-2 w-full bg-gray-200 text-gray-500 cursor-not-allowed"
                  disabled
                />
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  type="email"
                  placeholder="Email"
                  className="border p-2 w-full bg-gray-200 text-gray-500 cursor-not-allowed"
                  disabled
                />
                <textarea
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  type="text"
                  placeholder="Address"
                  className="border p-2 w-full bg-white dark:bg-gray-900"
                  rows={3} // Makes it roughly twice as tall as a single-line input
                  maxLength={255}
                />

                {/* Profile Picture File Input */}
                <input 
                  type="file" 
                  onChange={handleFileChange} 
                  className="cursor-pointer p-2 w-3/5 bg-gray-100" 
                />

                <div className="flex justify-center space-x-4">
                  <button 
                    type="button" 
                    className="cursor-pointer flex items-center justify-center space-x-2 bg-blue-500 px-4 py-2 rounded hover:bg-blue-600 w-60 text-white background: linear-gradient(to right, #001f3f, #007bff, #001f3f)"
                    onClick={() => handleUpload(profilePic)} 
                  >
                    <FaUpload />
                    <span>Upload Profile Picture</span>
                  </button>
                  <button
                    type="submit"
                    className="cursor-pointer bg-green-500 px-4 py-2 rounded hover:bg-green-600 w-60 text-white"
                  >
                    {translations.updateInformation}
                  </button>
                </div>
              </form>
            </CardContent>
          </Card>
      </div>
    </div>
  )
}

export default EditProfileForm;

EditProfileForm.propTypes = {
  onClose: PropTypes.func.isRequired,
  setNeighbour: PropTypes.func,
  neighbour: PropTypes.object,
};