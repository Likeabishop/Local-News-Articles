import React, { useState, useContext, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link } from "react-router-dom";
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { AuthProvider } from "../../context/AuthContext";
import swal from 'sweetalert2';
import AuthContext from '../../context/AuthContext';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { jwtDecode } from 'jwt-decode';
import axios from 'axios';
import {baseURL} from "../../lib/useApi"

const Admin_Dashboard = () => {
  useDocumentTitle('Admin Dashboard');

  const [showForm, setShowForm] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [first_name, setFirstName] = useState("");
  const [last_name, setLastName] = useState("");
  const [role, setRole] = useState("Journalist");
  const [myAdmin, setMyAdmin] = useState("");
  const [decodedUser, setDecodedUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const { adminRegister } = useContext(AuthContext);
  const tokenString = localStorage.getItem('authTokens');

  useEffect(() => {
    const fetchData = async () => {
      if (tokenString) {
        const tokens = JSON.parse(tokenString);
        setAccessToken(tokens)
        if (tokens.access) {
          const decoded = jwtDecode(tokens.access);

          setDecodedUser(decoded);

        const response = await axios.get(`${baseURL}/api/admins/`, {
          headers: { Authorization: `Bearer ${tokens.access}` },
        });
        
        const adminData = response.data.find(a => a.user === decoded.user_id);
        
        if (adminData) {
          setMyAdmin(prev => ({ ...prev, admin_id: adminData.admin_id }));
        }

        }
      }
    }
    fetchData()
    }, [tokenString]);

  const handleRegister = async (e) => {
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
    try {
    // First register the user - make sure to await the Promise
    const registrationResult = await adminRegister(email, password, first_name, last_name, role);
    
    // Check the structure of the response based on what you showed
    if (!registrationResult || !registrationResult.user || !registrationResult.user.user_id) {
      throw new Error("User registration failed - invalid response structure");
    }

    const newUserId = registrationResult.user.user_id;
console.log('myAdmin.admin_id:', myAdmin.admin_id)
    // Only proceed with journalist creation if the role is Journalist
    if (role === "Journalist") {
      const tokens = JSON.parse(localStorage.getItem('authTokens'));
      
      if (!tokens || !tokens.access) {
        throw new Error("No authentication token found");
      }

      // Create journalist profile
      const journalistResponse = await axios.post(`${baseURL}/api/journalists/`, {
        admin: myAdmin.admin_id, // The admin who is creating this journalist
        user: newUserId,
      }, {
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${tokens.access}` 
        }
      });

      if (journalistResponse.status !== 201) {
        throw new Error("Failed to create journalist profile");
      }
    }

    swal.fire({
      icon: "success",
      title: "User created successfully!",
      toast: true,
      timer: 6000,
      position: 'top-right',
      timerProgressBar: true,
      showConfirmButton: false,
    });

    // Reset form
    setShowForm(false);
    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setFirstName("");
    setLastName("");
    setRole("Journalist");
    
  } catch (error) {
    console.error("Registration error:", error);
    swal.fire({
      icon: "error",
      title: "Registration failed",
      text: error.response?.data?.detail || error.message || "An error occurred during registration",
      toast: true,
      timer: 6000,
      position: 'top-right',
      timerProgressBar: true,
      showConfirmButton: false,
    });
  }
};

  return (
    <div className="p-6 space-y-6">
      <Card className="shadow-md">
        <CardHeader>
          <CardTitle className="text-xl">Admin Dashboard</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-4 text-muted-foreground">
            Use the tools below to manage system operations.
          </p>
          <div className="flex flex-col space-y-4">
            <Button onClick={() => setShowForm(!showForm)} className="w-full bg-gray-600 hover:bg-sky-800">
              {showForm ? 'Hide Form' : 'Add New User'}
            </Button>
            <Link to="/admin/reports">
              <Button className="w-full bg-gray-600 hover:bg-sky-800">Go to Reports Page</Button>
            </Link>
          </div>

          {showForm && (
            <form onSubmit={handleRegister} className="mt-6 space-y-4">
              <div>
                <Label>Email</Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label>First Name</Label>
                <Input
                  type="text"
                  value={first_name}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label>Last Name</Label>
                <Input
                  type="text"
                  value={last_name}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label>Role</Label>
                <Select 
                  value={role} 
                  onValueChange={(value) => setRole(value)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Admin">Admin</SelectItem>
                    <SelectItem value="Journalist">Journalist</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Password</Label>
                <Input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label>Confirm Password</Label>
                <Input
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={showPassword}
                    onChange={() => setShowPassword(!showPassword)}
                  />
                  <span>Show Password</span>
                </Label>
              </div>
              <Button type="submit" className="w-full bg-gray-600">Submit</Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Admin_Dashboard;