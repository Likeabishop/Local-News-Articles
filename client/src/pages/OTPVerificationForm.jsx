import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import swal from 'sweetalert2';
import { baseURL } from '../lib/useApi';

const OTPVerificationForm = () => {
    const { uidb64, token } = useParams();
console.log('Params:', useParams()); // 👈 add this

    const [otp, setOtp] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
    e.preventDefault();

    if (otp.length !== 6) {
        swal.fire({
            text: 'Please enter a valid 6-digit OTP',
            icon: 'error',
            toast: true,
            timer: 4000,
            position: 'top-right',
            showConfirmButton: false,
        });
        return;
    }

    setIsLoading(true);

    try {
        const response = await fetch(`${baseURL}/api/validate-otp/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ uidb64, token, otp }),
        });

        // First read the response data
        const responseData = await response.json();

        if (!response.ok) {
            throw new Error(responseData.error || 'OTP validation failed');
        }

        swal.fire({
            icon: 'success',
            text: 'OTP validated! Please set your new password.',
            timer: 3000,
            toast: true,
            position: 'top-right',
            showConfirmButton: false,
        });
        navigate(`/reset-password/${uidb64}/${token}`);
    } catch (error) {
        console.error('OTP Validation Error:', error);
        swal.fire({
            icon: 'error',
            text: error.message,
            position: 'top-right',
            toast: true,
            showConfirmButton: false,
            timer: 4000,
        });
    } finally {
        setIsLoading(false);
    }
};

    return (
        <div className="flex min-h-screen items-center justify-center bg-gradient-to-r from-blue-900 to-blue-500 p-5">
            <div className="w-full max-w-md bg-white bg-opacity-10 backdrop-blur-md rounded-2xl p-10 shadow-lg border border-white border-opacity-20">
                <h2 className="text-center text-2xl font-bold mb-6 text-blue-200">Verify OTP</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <input
                        type="text"
                        maxLength={6}
                        placeholder="Enter OTP"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                        required
                        className="w-full px-4 py-3 rounded border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-400 text-blue-600"
                    />
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full py-3 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 transition"
                    >
                        {isLoading ? 'Validating...' : 'Validate OTP'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default OTPVerificationForm;
