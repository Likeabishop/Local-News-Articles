import { createContext, useState, useEffect } from "react";
import { jwtDecode } from "jwt-decode";
import { useNavigate } from "react-router-dom";
import swal from 'sweetalert2';
import PropTypes from "prop-types"; // Adjust path as needed
import {baseURL} from "../lib/useApi.js"

const AuthContext = createContext();

export default AuthContext;


export const AuthProvider = ({ children }) => {

    const [authTokens, setAuthTokens] = useState(() =>
        localStorage.getItem("authTokens")
            ? JSON.parse(localStorage.getItem("authTokens"))
            : null
    );
    const [user, setUser] = useState(() =>
        localStorage.getItem("authTokens")
            ? jwtDecode(localStorage.getItem("authTokens"))
            : null
    );
    const navigate = useNavigate();

    const loginUser = async (email, password, expectedRole) => {
        const response = await fetch(`${baseURL}/api/token/`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });
        const data = await response.json();

        if (response.status === 200) {
            setAuthTokens(data);
            const decoded = jwtDecode(data.access);
            setUser(jwtDecode(data.access));
            localStorage.setItem("authTokens", JSON.stringify(data));

            let finalRedirect = getRoleBasedRedirect(decoded?.role);

            if (expectedRole && decoded.role.toLowerCase() !== expectedRole.toLowerCase()) {
                swal.fire({
                    title: `You cannot login as ${expectedRole} with a ${decoded.role} account.`,
                    icon: "error",
                    toast: true,
                    timer: 6000,
                    position: 'top-right',
                    timerProgressBar: true,
                    showConfirmButton: false,
                });
                return;
            }
            

            if (decoded.role === 'Neighbour') {
                try {
                    const neighbourRes = await fetch(`${baseURL}/api/neighbours/`, {
                        headers: {
                            Authorization: `Bearer ${data.access}`,
                            "Content-Type": "application/json"
                        }
                    });
            
                    if (neighbourRes.ok) {
                        const neighbours = await neighbourRes.json();
                        const currentNeighbour = neighbours.find(n => n.user === decoded.user_id);

                        // If missing required fields, go to onboarding
                        if (!currentNeighbour || !currentNeighbour.identification_number || !currentNeighbour.address) {
                            finalRedirect = '/neighbour_onboarding';
                        } else {
                            finalRedirect = '/dashboard'; // ✅ Set this explicitly
                        }
                        
                    }
                } catch (err) {
                    console.error("Failed to fetch neighbour profile:", err);
                }
            }            

            // Check for missing phone_number if user is Journalist
            if (decoded.role === 'Journalist') {
                try {
                    const journalistRes = await fetch(`${baseURL}/api/journalists/`, {
                        headers: {
                            Authorization: `Bearer ${data.access}`,
                            "Content-Type": "application/json"
                        }
                    });

                    if (journalistRes.ok) {
                        const journalists = await journalistRes.json();
                        const currentJournalist = journalists.find(j => j.user === decoded.user_id);

                        if (!currentJournalist?.phone_number) {
                            finalRedirect = '/journalist_onboarding';
                        } else {
                            finalRedirect = '/journalist/dashboard'; // ✅ Set this explicitly
                        }
                    }
                } catch (err) {
                    console.error("Failed to fetch journalist profile:", err);
                }
            }

            if (decoded.role === 'Admin') {
                try {
                    const adminRes = await fetch(`${baseURL}/api/admins/`, {
                        headers: {
                            Authorization: `Bearer ${data.access}`,
                            "Content-Type": "application/json"
                        }
                    });

                    if (adminRes.ok) {
                        const admins = await adminRes.json();
                        const currentAdmin = admins.find(j => j.user === decoded.user_id);

                        if (!currentAdmin) {
                            finalRedirect = '/admin_onboarding';
                        } else {
                            finalRedirect = '/admin/dashboard'; // ✅ Set this explicitly
                        }
                    }
                } catch (err) {
                    console.error("Failed to fetch journalist profile:", err);
                }
            }

            // Navigate based on finalRedirect
            navigate(finalRedirect);


            swal.fire({
                title: "Login Successful",
                icon: "success",
                toast: true,
                timer: 6000,
                position: 'top-right',
                timerProgressBar: true,
                showConfirmButton: false,
            });
        } else {
            swal.fire({
                title: "Please enter the correct credentials",
                icon: "error",
                toast: true,
                timer: 6000,
                position: 'top-right',
                timerProgressBar: true,
                showConfirmButton: false,
            });
        }
    };

    const getRoleBasedRedirect = (role) => {
        switch (role) {
          case 'Admin':
            return '/admin_onboarding'; // Or whatever admin path
          case 'Journalist':
            return '/journalist_onboarding'; // Will be overridden if profile is complete
          case 'Neighbour':
            return '/neighbour_onboarding'; // Same
          default:
            return '/unauthorized';
        }
      };
      

    const registerUser = async (email, password, first_name, last_name, role) => {
        try {
            // Check if admin already exists in the DB
            const adminCheckRes = await fetch(`${baseURL}/api/check-admin-exists/`, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json"
                }
            });
    
            const adminCheckData = await adminCheckRes.json();
            console.log("verdict:", adminCheckData.admin_exists);
    
            // ❌ Reject admin registration if one already exists
            if (adminCheckData.admin_exists === true && role === "Admin") {
                swal.fire({
                    title: "Admin already exists",
                    text: "Please contact the system administrator to create a new admin account.",
                    icon: "error",
                    toast: true,
                    timer: 6000,
                    position: 'top-right',
                    timerProgressBar: true,
                    showConfirmButton: false,
                });
                return; // Stop execution
            }
    
            // ✅ Allow only first admin or any other role
            const response = await fetch(`${baseURL}/api/register/`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email,
                    password,
                    first_name,
                    last_name,
                    role
                })
            });
    
            const data = await response.json();
    
            if (response.status === 201) {
                swal.fire({
                    title: (role === "Admin") ? "First Admin Created Successfully!" : "Registration Successful, Go to onboarding",
                    icon: "success",
                    toast: true,
                    timer: 6000,
                    position: 'top-right',
                    timerProgressBar: true,
                    showConfirmButton: false,
                });
    
                loginUser(email, password, role);
            } else {
                swal.fire({
                    title: "An Error Occurred " + response.status,
                    icon: "error",
                    toast: true,
                    timer: 6000,
                    position: 'top-right',
                    timerProgressBar: true,
                    showConfirmButton: false,
                });
            }
    
            return data;
    
        } catch (error) {
            swal.fire({
                title: "An Error Occurred",
                icon: "error",
                toast: true,
                timer: 6000,
                position: 'top-right',
                timerProgressBar: true,
                showConfirmButton: false,
            });
        }
    };

    const adminRegister = async (email, password, first_name, last_name, role) => {
        try {
            // ✅ Allow only first admin or any other role
            const response = await fetch(`${baseURL}/api/register/`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email,
                    password,
                    first_name,
                    last_name,
                    role
                })
            });
    
            const data = await response.json();
    
            if (response.status === 201) {
                swal.fire({
                    title: (role === "Admin") ? "Admin Created Successfully!" : "Journalist Created Successfully!",
                    icon: "success",
                    toast: true,
                    timer: 6000,
                    position: 'top-right',
                    timerProgressBar: true,
                    showConfirmButton: false,
                });
            } else {
                swal.fire({
                    title: "An Error Occurred " + response.status,
                    icon: "error",
                    toast: true,
                    timer: 6000,
                    position: 'top-right',
                    timerProgressBar: true,
                    showConfirmButton: false,
                });
            }
    
            return data;
    
        } catch (error) {
            swal.fire({
                title: "An Error Occurred",
                icon: "error",
                toast: true,
                timer: 6000,
                position: 'top-right',
                timerProgressBar: true,
                showConfirmButton: false,
            });
        }
    };
    

    const logoutUser = () => {
        setAuthTokens(null);
        setUser(null);
        localStorage.removeItem("authTokens");
        navigate("/"); // Default redirect after logout
        swal.fire({
            title: "You have been logged out...",
            icon: "success",
            toast: true,
            timer: 6000,
            position: 'top-right',
            timerProgressBar: true,
            showConfirmButton: false,
        });
    };

    const refreshToken = async () => {
        const refresh = authTokens?.refresh;
        
        if (!refresh) {
            logoutUser(); // If no refresh token, logout
            return;
        }

        try {
            const response = await fetch(`${baseURL}/api/token/refresh/`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ refresh })
            });
            const data = await response.json();

            if (response.status === 200) {
                setAuthTokens(data);
                setUser(jwtDecode(data.access));
                localStorage.setItem("authTokens", JSON.stringify(data)); // Update local storage
            } else {
                logoutUser(); // If refresh fails, logout
            }
        } catch (error) {
            console.error("Error refreshing token:", error);
            logoutUser(); // If refresh fails, logout
        }
    };

    const contextData = {
        user,
        setUser,
        authTokens,
        setAuthTokens,
        registerUser,
        refreshToken,
        loginUser,
        logoutUser,
        adminRegister,
    };

    useEffect(() => {
        if (authTokens) {
            setUser(jwtDecode(authTokens.access));
        }
    }, [authTokens]);

    return (
        <AuthContext.Provider value={contextData}>
            {children}
        </AuthContext.Provider>
    );
};

AuthProvider.propTypes = {
    children: PropTypes.node.isRequired,
};
