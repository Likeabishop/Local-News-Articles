import React, { useContext, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import { Eye, EyeOff } from "lucide-react";
import swal from 'sweetalert2';
import useDocumentTitle from '../hooks/useDocumentTitle';
import axios from 'axios'

axios.defaults.withCredentials = true;

const Login = () => {
  useDocumentTitle('Login');

  const { loginUser } = useContext(AuthContext);
  const [userType, setUserType] = useState("neighbour");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const validateEmail = (email) => {
    // Basic email pattern
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const email = e.target.email.value.trim();
    const password = e.target.password.value;
  
    if (!validateEmail(email)) {
      swal.fire({
        icon: "error",
        title: "Invalid Email",
        text: "Please enter a valid email address.",
        confirmButtonColor: "#2563EB",
                    toast: true,
                    timer: 6000,
                    position: 'top-right',
                    timerProgressBar: true,
                    showConfirmButton: false,
                });
      return;
    }
  
    if (password.length === 0) {
      swal.fire({
        icon: "error",
        title: "Password Required",
        text: "Please enter your password.",
        confirmButtonColor: "#2563EB",
                    toast: true,
                    timer: 6000,
                    position: 'top-right',
                    timerProgressBar: true,
                    showConfirmButton: false,
                });
      return;
    }
  
    try {
      await loginUser(email, password, userType);
    } catch (error) {
      if (error?.response) {
        const status = error.response.status;
        const data = error.response.data;
  
        if (status === 401) {
          // Unauthorized - typically wrong password
          swal.fire({
            icon: "error",
            title: "Login Not Allowed",
            text: "Something went wrong. Please check your credentials.",
            confirmButtonColor: "#2563EB",
                    toast: true,
                    timer: 6000,
                    position: 'top-right',
                    timerProgressBar: true,
                    showConfirmButton: false,
                });
        } else if (status === 404) {
          // Not found - user does not exist (if backend uses 404 for this)
          swal.fire({
            icon: "error",
            title: "Email Not Found",
            html: `No account exists for <strong>${email}</strong>. Please <a href="/register" class="text-blue-500 underline">register here</a>.`,
            confirmButtonColor: "#2563EB",
                    toast: true,
                    timer: 6000,
                    position: 'top-right',
                    timerProgressBar: true,
                    showConfirmButton: false,
                });
        } else if (status === 400 && data?.detail?.toLowerCase().includes("email")) {
          // Custom backend message for email issues
          swal.fire({
            icon: "error",
            title: "Login Error",
            text: data.detail,
            confirmButtonColor: "#2563EB",
                    toast: true,
                    timer: 6000,
                    position: 'top-right',
                    timerProgressBar: true,
                    showConfirmButton: false,
                });
        } else {
          // Generic fallback
          swal.fire({
            icon: "error",
            title: "Login Failed",
            text: data.detail || "Something went wrong. Please check your credentials.",
            confirmButtonColor: "#2563EB",
                    toast: true,
                    timer: 6000,
                    position: 'top-right',
                    timerProgressBar: true,
                    showConfirmButton: false,
                });
        }
      } else {
        // Network or unexpected error
        swal.fire({
          icon: "error",
          title: "Network Error",
          text: "Unable to connect. Please check your internet or try again later.",
                    toast: true,
                    timer: 6000,
                    position: 'top-right',
                    timerProgressBar: true,
                    showConfirmButton: false,
                });
      }
    }
  };
  
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-r from-blue-900 to-blue-500 p-6">
      <div className="mt-6 text-center text-white text-sm space-x-4">
      <h2 className="text-white text-3xl font-bold text-center mb-4 tracking-wider drop-shadow-lg">
        Local News Articles
      </h2>
        <span>Follow us:</span>
        <a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer" className="hover:underline text-pink-300">Instagram</a>
        <a href="https://twitter.com/" target="_blank" rel="noopener noreferrer" className="hover:underline text-blue-300">X</a>
        <a href="https://www.linkedin.com/" target="_blank" rel="noopener noreferrer" className="hover:underline text-blue-200">LinkedIn</a>
      </div>


      <div className="w-full max-w-md">
        <h1 className="text-white text-2xl font-bold text-center uppercase tracking-wide mb-6 relative">
          {userType === "journalist" ? "Journalist Login" : "Neighbour Login"}
          <span className="block w-12 h-1 bg-blue-300 mx-auto mt-2"></span>
        </h1>

        <div className="flex justify-center mb-4">
          <button
            className={`cursor-pointer hover:bg-blue-100 px-4 py-2 mx-2 rounded-lg ${userType === "neighbour" ? "bg-blue-400 text-white hover:bg-blue-400" : "bg-white text-blue-900"}`}
            onClick={() => setUserType("neighbour")}
          >
            Neighbour
          </button>
          <button
            className={`cursor-pointer hover:bg-blue-100 px-4 py-2 mx-2 rounded-lg ${userType === "journalist" ? "bg-blue-400 text-white hover:bg-blue-400" : "bg-white text-blue-900"}`}
            onClick={() => setUserType("journalist")}
          >
            Journalist
          </button>
        </div>

        <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-2xl p-8 shadow-lg border border-white border-opacity-20">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="mb-6 relative">
              <label className="block text-blue-300 text-sm font-medium mb-2" htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                name="email"
                required
                maxLength={100}
                className="w-full px-4 py-3 bg-white bg-opacity-10 border-2 rounded-lg focus:outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-200 text-blue-600"
              />
            </div>
            <div className="mb-6 relative">
              <label className="block text-blue-300 text-sm font-medium mb-2" htmlFor="password">Password</label>
              <input
                type={showPassword ? "text" : "password"}
                id="password"
                name="password"
                required
                maxLength={100}
                className="w-full px-4 py-3 bg-white bg-opacity-10 text-black border-2 rounded-lg focus:outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-200 text-blue-600"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 transform -translate-y-1/2 text-blue-500"
                style={{ bottom: "60%" }}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>

            <button
              type="submit"
              className="cursor-pointer w-full py-3 bg-blue-300 text-blue-900 font-semibold rounded-lg uppercase tracking-wide transition-transform transform hover:scale-105 hover:bg-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-200"
            >
              {userType === "journalist" ? "Login as Journalist" : "Login as Neighbour"}
            </button>
          </form>

          <p className="text-center text-gray-600 text-sm mt-4">
            Don't have an account? <Link to="/register" className="text-green-600 hover:underline">Sign up</Link>
          </p>

          <div className="mt-4 text-center text-gray-600">
            Forgot password? <Link to="/request-password-reset" className="text-blue-600 hover:underline">Reset it here</Link>
          </div>

          <div className='text-center text-red-500 mt-2'>
            <Link
              to='/admin/login'
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
            >
              Login as Admin
            </Link>

          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
