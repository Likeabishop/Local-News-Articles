import React, { useState, useContext } from "react";
import AuthContext from "../context/AuthContext";
import { Eye, EyeOff } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import swal from 'sweetalert2';
import useDocumentTitle from '../hooks/useDocumentTitle';

const Register = () => {
    useDocumentTitle('Register');

    const { registerUser } = useContext(AuthContext);
    
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [confirmPassword, setConfirmPassword] = useState("");
    const [first_name, setFirstName] = useState("");
    const [last_name, setLastName] = useState("");
    const role = "Neighbour";

    swal.fire({
        icon: "info",
        title: "Hey Neighbour!",
        text: "Only A neighbour may register",
        confirmButtonColor: "#2563EB",
                    toast: true,
                    timer: 6000,
                    position: 'top-right',
                    timerProgressBar: true,
                    showConfirmButton: false,
                });

    const handleSubmit = (e) => {
        e.preventDefault();

        // Basic validation
        if (first_name.length > 100 || last_name.length > 100) {
            swal.fire({
                icon: "error",
                title: "First name and last name must not exceed 100 characters.",
                toast: true,
                timer: 6000,
                position: 'top-right',
                timerProgressBar: true,
                showConfirmButton: false,
            });
            return;
        }

        const nameRegex = /^[a-zA-Z]+(?:[ \s'-][a-zA-Z]+)*$/;

if (!nameRegex.test(first_name) || !nameRegex.test(last_name)) {
    swal.fire({
        icon: "error",
        title: "Names must start and end with a letter and can only include letters, spaces, hyphens, or apostrophes (no consecutive punctuation).",
        toast: true,
        timer: 6000,
        position: 'top-right',
        timerProgressBar: true,
        showConfirmButton: false,
    });
    return;
}

const emailRegex = /^[a-zA-Z0-9](?!.*[-']{2})[a-zA-Z0-9._'+-]*[a-zA-Z0-9]@[a-zA-Z0-9-]+\.[a-zA-Z]{3,}$/;

        if (!emailRegex.test(email)) {
            swal.fire({
                icon: "error",
                title: "Please enter a valid email address.",
                toast: true,
                timer: 6000,
                position: 'top-right',
                timerProgressBar: true,
                showConfirmButton: false,
            });
            return;
        }

        if (password !== confirmPassword) {
            swal.fire({
                icon: "error",
                text: "Your passwords do not match. Please try again.",
                toast: true,
                timer: 6000,
                position: 'top-right',
                timerProgressBar: true,
                showConfirmButton: false,
            });
            return;
        }

        if (getPasswordStrength(password) < 40) {
            swal.fire({
                icon: "warning",
                text: "Your password is too weak. Please choose a stronger one.",
                toast: true,
                timer: 6000,
                position: 'top-right',
                timerProgressBar: true,
                showConfirmButton: false,
            });
            return;
        }
        registerUser(email, password, first_name, last_name, role);
    };

    const getPasswordStrength = (pwd) => {
        let strength = 0;
        if (pwd.length > 5) strength += 1;
        if (pwd.length > 8) strength += 1;
        if (/[A-Z]/.test(pwd)) strength += 1;
        if (/[0-9]/.test(pwd)) strength += 1;
        if (/[^A-Za-z0-9]/.test(pwd)) strength += 1;
        return (strength / 5) * 100;
    };

    const strengthPercent = getPasswordStrength(password);

    return (
        <div className="flex min-h-screen items-center justify-center bg-gradient-to-r from-blue-900 to-blue-500 p-5">
            <div className="w-full max-w-md">
                <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-2xl p-10 shadow-lg border border-white border-opacity-20">
                    <h1 className="text-2xl font-bold uppercase text-center tracking-widest relative mb-8">
                        Sign Up
                        <span className="block w-12 h-1 bg-blue-300 mx-auto mt-2"></span>
                    </h1>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="mb-5 relative">
                            <input 
                                type="text" 
                                placeholder="First Name" 
                                value={first_name} 
                                onChange={(e) => {
                                    const value = e.target.value;
                                    if (/^[a-zA-Z\s'-]*$/.test(value)) {
                                        setFirstName(value);
                                    }
                                }}
                                maxLength={100}
                                required 
                                className="w-full px-4 py-3 bg-white bg-opacity-10 border-2 rounded-lg focus:outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-300/30 text-blue-600"
                            />
                        
                        </div>
                    
                        <div className="mb-5 relative">
                            <input 
                                type="text" 
                                placeholder="Last Name" 
                                value={last_name} 
                                onChange={(e) => {
                                    const value = e.target.value;
                                    if (/^[a-zA-Z\s'-]*$/.test(value)) {
                                        setLastName(value);
                                    }
                                }}
                                maxLength={100}
                                required 
                                className="w-full px-4 py-3 bg-white bg-opacity-10 border-2 rounded-lg focus:outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-300/30 text-blue-600"
                            />
                        </div>
                        <div className="mb-5 relative">
                            <input 
                                type="email" 
                                placeholder="Email" 
                                value={email} 
                                onChange={(e) => setEmail(e.target.value)} 
                                maxLength={100}
                                required 
                                className="w-full px-4 py-3 bg-white bg-opacity-10 border-2 rounded-lg focus:outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-300/30 text-blue-600"
                            />
                        </div>
                        <div className="mb-5 relative">
                            <input 
                                type={showPassword ? "text" : "password"} 
                                placeholder="Password" 
                                value={password} 
                                onChange={(e) => setPassword(e.target.value)} 
                                maxLength={100}
                                required 
                                className="w-full px-4 py-3 bg-white bg-opacity-10 border-2 rounded-lg focus:outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-300/30 text-blue-600"
                            />
                            <button 
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-4 top-1/2 transform -translate-y-1/2 text-blue-500"
                            >
                                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                            </button>
                        </div>
                        {/* Password Strength Bar */}
                        <div>
                        <Progress
                            value={strengthPercent}
                            className="w-full h-2 bg-gray-200 rounded-full"
                            indicatorClassName={
                                strengthPercent < 40
                                    ? "bg-red-500"
                                    : strengthPercent < 80
                                    ? "bg-yellow-500"
                                    : "bg-green-500"
                            }
                        />

                            <p className={
                                `text-sm mt-1 font-semibold ${
                                    strengthPercent < 40
                                        ? "text-red-500"
                                        : strengthPercent < 80
                                        ? "text-yellow-500"
                                        : "text-green-500"
                                }`
                            }>
                                {strengthPercent < 40 ? "Weak" : strengthPercent < 80 ? "Moderate" : "Strong"}
                            </p>

                        </div>

                        {/* Confirm Password */}
                        <input 
                            type={showPassword ? "text" : "password"} 
                            placeholder="Confirm Password" 
                            value={confirmPassword} 
                            onChange={(e) => setConfirmPassword(e.target.value)} 
                            required 
                            className="w-full px-4 py-3 bg-white bg-opacity-10 border-2 rounded-lg focus:outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-300/30 text-blue-600"
                        />
                        

                        <button 
                            type="submit" 
                            className="w-full p-3 text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition duration-300"
                        >
                            Register
                        </button>
                    </form>

                    <p className="mt-4 text-center text-gray-600">
                        Already have an account? <a href="/" className="text-blue-600 hover:underline">Login</a>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Register;
