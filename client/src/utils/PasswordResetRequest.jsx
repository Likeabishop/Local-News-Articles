import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import swal from 'sweetalert2';
import { baseURL } from '../lib/useApi';

const PasswordResetRequest = () => {
    const [email, setEmail] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            const response = await fetch(`${baseURL}/api/request-password-reset/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email }),
            });

            const data = await response.json();

            if (response.ok) {
                swal.fire({
                    title: 'Reset Link Sent',
                    text: 'Check your email for the password reset link',
                    icon: 'success',
                    confirmButtonColor: '#2563EB',
                });
                navigate(`/verify-otp/${data.uidb64}/${data.token}`);
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to send reset link');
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
                        Reset Password
                        <span className="block w-12 h-1 bg-blue-300 mx-auto mt-2"></span>
                    </h1>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="mb-5 relative">
                            <input
                                type="email"
                                placeholder="Email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                className="w-full px-4 py-3 bg-white bg-opacity-10 border-2 rounded-lg focus:outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-300/30 text-blue-600"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full p-3 text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition duration-300 disabled:opacity-50"
                        >
                            {isLoading ? 'Sending...' : 'Send Reset Link'}
                        </button>
                    </form>
                    <p className="mt-4 text-center text-gray-600">
                        Remember your password? <a href="/" className="text-blue-600 hover:underline">Login</a>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default PasswordResetRequest;