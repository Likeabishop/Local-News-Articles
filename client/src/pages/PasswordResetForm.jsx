import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import swal from 'sweetalert2';
import { baseURL } from '../lib/useApi';
import { Progress } from '@/components/ui/progress';

const PasswordResetForm = () => {
    const { uidb64, token } = useParams();
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    const getPasswordStrength = (pwd) => {
        let strength = 0;
        if (pwd.length > 5) strength += 1;
        if (pwd.length > 8) strength += 1;
        if (/[A-Z]/.test(pwd)) strength += 1;
        if (/[0-9]/.test(pwd)) strength += 1;
        if (/[^A-Za-z0-9]/.test(pwd)) strength += 1;
        return (strength / 5) * 100;
    };

    const strengthPercent = getPasswordStrength(newPassword);

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (newPassword !== confirmPassword) {
            swal.fire({
                text: 'Passwords do not match',
                icon: 'error',
                toast: true,
                timer: 6000,
                position: 'top-right',
                timerProgressBar: true,
                showConfirmButton: false,
            });
            return;
        }

        if (strengthPercent < 40) {
            swal.fire({
                text: 'Password is too weak',
                icon: 'warning',
                toast: true,
                timer: 6000,
                position: 'top-right',
                timerProgressBar: true,
                showConfirmButton: false,
            });
            return;
        }

        setIsLoading(true);

        try {
            const response = await fetch(`${baseURL}/api/reset-password/${uidb64}/${token}/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ new_password: newPassword }),
            });

            if (response.ok) {
                swal.fire({
                    title: 'Password Reset Successful',
                    text: 'You can now login with your new password',
                    icon: 'success',
                    confirmButtonColor: '#2563EB',
                });
                navigate('/');
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Password reset failed');
            }
        } catch (error) {
            swal.fire({
                title: 'Error',
                text: error.message,
                icon: 'error',
                confirmButtonColor: '#2563EB',
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-gradient-to-r from-blue-900 to-blue-500 p-5">
            <div className="w-full max-w-md">
                <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-2xl p-10 shadow-lg border border-white border-opacity-20">
                    <h1 className="text-2xl font-bold uppercase text-center tracking-widest relative mb-8">
                        Set New Password
                        <span className="block w-12 h-1 bg-blue-300 mx-auto mt-2"></span>
                    </h1>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="mb-5 relative">
                            <input
                                type={showPassword ? "text" : "password"}
                                placeholder="New Password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                required
                                className="w-full px-4 py-3 bg-white bg-opacity-10 border-2 rounded-lg focus:outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-300/30 text-blue-600"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-4 top-1/2 transform -translate-y-1/2 text-blue-500"
                            >
                                {showPassword ? (
                                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                                        <line x1="1" y1="1" x2="23" y2="23"></line>
                                    </svg>
                                ) : (
                                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                                        <circle cx="12" cy="12" r="3"></circle>
                                    </svg>
                                )}
                            </button>
                        </div>
                        
                        {/* Password Strength Meter */}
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

                        <div className="mb-5 relative">
                            <input
                                type={showPassword ? "text" : "password"}
                                placeholder="Confirm New Password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                required
                                className="w-full px-4 py-3 bg-white bg-opacity-10 border-2 rounded-lg focus:outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-300/30 text-blue-600"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full p-3 text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition duration-300 disabled:opacity-50"
                        >
                            {isLoading ? 'Resetting...' : 'Reset Password'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default PasswordResetForm;