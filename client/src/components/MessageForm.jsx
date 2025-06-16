import React, { useState, useEffect } from "react";
import axios from "axios";
import VoiceRecorder from "./VoiceRecorder";
import { jwtDecode } from 'jwt-decode'
import swal from 'sweetalert2';
import MicButtonRecorder from "./MicButtonRecorder";
import {baseURL} from "../lib/useApi"

const MessageForm = ({ status, isComment = false, commentingOn, onClose }) => {
  const [textInput, setTextInput] = useState("");
  const [audioInput, setAudioInput] = useState(null);
  const [longitude, setLongitude] = useState(null);
  const [latitude, setLatitude] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [neighbour, setNeighbour] = useState(null);
  const [decodedUser, setDecodedUser] = useState();
  const tokenString = localStorage.getItem("authTokens");

  useEffect(() => {
  if (status !== 'Verified' && isComment) {
    swal.fire({
      title: "You can only comment on posts that are verified",
      icon: 'error',
      toast: true,
      timer: 6000,
      position: 'top-right',
      timerProgressBar: true,
      showConfirmButton: false,
    });

    setLoading(false);

    if (onClose) {
      onClose(); // Close form if access is denied
    }
  }
}, [status]);

  
  useEffect(() => {
    const fetchNeighbour = async () => {
      if (!tokenString) return; // Ensure token exists
      const tokens = JSON.parse(tokenString);
  
      if (!tokens.access) return; // Ensure access token exists
  
      const decoded = jwtDecode(tokens.access);
      setDecodedUser(decoded); // Set decoded user first
  
      try {
        const neighbourResponse = await axios.get(
          `${baseURL}/api/neighbours/`,
          {
            headers: {
              Authorization: `Bearer ${tokens.access}`,
            },
          }
        );
  
        if (Array.isArray(neighbourResponse.data) && neighbourResponse.data.length > 0) {
          // Find neighbour matching the decoded user
          const foundNeighbour = neighbourResponse.data.find(n => n.user === decoded.user_id);
          
          if (foundNeighbour) {
            setNeighbour(foundNeighbour);
          } else {
            console.warn("No matching neighbour found for user_id:", decoded.user_id);
          }
        } else {
          console.warn("No neighbour data found.");
        }
      } catch (error) {
        console.error("Error fetching neighbour:", error);
      }
  
      setLoading(false);
    };
  
    if (!decodedUser) {
      fetchNeighbour(); // Run fetch only when decodedUser is not set
    }
  }, [tokenString]); // Run only when token changes
  
  const handleAudioRecorded = async (blob) => {
  setAudioInput(blob);

  if (!tokenString) return;

  const tokens = JSON.parse(tokenString);
  const audioFormData = new FormData();
  audioFormData.append("audio", blob);

  try {
    const transcriptionResponse = await axios.post(
      `${baseURL}/api/speech-to-text/`,
      audioFormData,
      {
        headers: {
          Authorization: `Bearer ${tokens.access}`,
          "Content-Type": "multipart/form-data",
        },
      }
    );

    if (transcriptionResponse.data.text) {
      setTextInput(transcriptionResponse.data.text); // Populate text box
      setSuccess("Transcription complete. You can edit before posting.");
    }
  } catch (err) {
    console.error("Transcription error:", err.response?.data || err);
    setError("Failed to transcribe audio.");
  }
};


  // Get user location
  const getLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLongitude(position.coords.longitude);
          setLatitude(position.coords.latitude);
        },
        (error) => {
          console.error("Error getting location:", error);
        }
      );
    } else {
      alert("Geolocation is not supported by this browser.");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");
  
    const tokens = JSON.parse(tokenString);
  
    if (!tokens) {
      swal.fire({
        title: "You must be logged in to post.",
        icon: 'error',
        toast: true,
        timer: 6000,
        position: 'top-right',
        timerProgressBar: true,
        showConfirmButton: false,
      });
      setLoading(false);
      return;
    }

    // Prevent submission if both text and audio are missing
    if (!textInput.trim() && !audioInput) {
      swal.fire({
        title: "Missing Message",
        text: "Please enter a text message or record an audio.",
        icon: 'error',
        toast: true,
        timer: 6000,
        position: 'top-right',
        timerProgressBar: true,
        showConfirmButton: false,
      });
      setLoading(false);
      return;
    }

    // Prevent submission if no location data
if (!longitude || !latitude) {
  swal.fire({
    title: "Location Required",
    text: "Please click 'Get Location' before submitting.",
    icon: 'error',
    toast: true,
    timer: 6000,
    position: 'top-right',
    timerProgressBar: true,
    showConfirmButton: false,
  });
  setLoading(false);
  return;
}

    // Validate special characters in text input
    const messageRegex = /^[a-zA-Z0-9\s.,?!']*$/;
    if (textInput && !messageRegex.test(textInput)) {
      swal.fire({
        title: "Invalid Characters",
        text: "Message contains invalid characters. Only letters, numbers, spaces, and . , ? ! are allowed.",
        icon: 'error',
        toast: true,
        timer: 6000,
        position: 'top-right',
        timerProgressBar: true,
        showConfirmButton: false,
      });
      setLoading(false);
      return;
    }
  
    const formData = new FormData();
    formData.append("longitude", longitude ?? 0);
    formData.append("latitude", latitude ?? 0);
    formData.append("status", "Unverified");
    formData.append("neighbour", neighbour.neighbour_id);
    formData.append("language", neighbour.language);
  
    if (isComment) {
      formData.append("message", commentingOn);
    }

    formData.append("content", textInput); // TextInput now holds editable transcription

  
    try {

      const response = await axios.post(
        isComment
          ? `${baseURL}/api/userresponses/`
          : `${baseURL}/api/messages/`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${tokens.access}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );
  
      if (response.status === 201) {
        swal.fire({
          title: isComment
            ? "Commented successfully!"
            : "Posted successfully!",
          icon: "success",
          toast: true,
          timer: 6000,
          position: "top-right",
          timerProgressBar: true,
          showConfirmButton: false,
        });
      } else {
        swal.fire({
        title: "There was an error adding the post. Please try again.",
        icon: 'error',
        toast: true,
        timer: 6000,
        position: 'top-right',
        timerProgressBar: true,
        showConfirmButton: false,
      });
      return;
      }
  
      setSuccess(
        isComment ? "Commented successfully!" : "Posted successfully!"
      );
      setTextInput("");
      setAudioInput(null);
      setLongitude("");
      setLatitude("");
    } catch (error) {
      swal.fire({
        title: "Failed to post. Try again.",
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

  return (
    <div className="flex justify-center items-center bg-white text-black rounded-3xl">
      <div className="w-[700px] bg-white/20 backdrop-blur-lg rounded-3xl pt-5 pb-5 pr-5 pl-5 shadow-2xl border border-white/30">
        <button 
  onClick={onClose} 
  className="absolute top-4 left-4 text-gray-500 hover:text-sky-500 transition-colors duration-200 cursor-pointer"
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
        <h2 className="text-3xl font-bold text-center mb-4">{isComment ? "Comment" : "Post"}</h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-lg mb-1">Content</label>
            <textarea
              className="w-full p-3 border rounded-lg bg-white/30 placeholder-gray-500"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder={isComment ? "Write your comment..." : "Type your post here..."}
            />
          </div>
          <div>
            <label className="block text-lg mb-1">Audio Message:</label>
            <MicButtonRecorder onAudioRecorded={handleAudioRecorded} />
          </div>
          <div>
            <label className="block text-lg mb-1">Location:</label>
            <button type="button" className="px-4 py-2 bg-gradient-to-r from-[#0047ab] to-[#1e90ff] text-white rounded-xl shadow-md hover:scale-105 transition-transform"
              onClick={getLocation}>
              Get Location
            </button>
            <p className="mt-2">Longitude: {longitude}</p>
            <p>Latitude: {latitude}</p>
          </div>
          <button type="submit" className="w-full cursor-pointer flex items-center justify-center space-x-2 bg-blue-500 px-4 py-2 rounded hover:bg-blue-600 w-60 text-white background: linear-gradient(to right, #001f3f, #007bff, #001f3f)" disabled={loading}>
            {loading ? "Sending..." : isComment ? "Comment" : "Post"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default MessageForm;
