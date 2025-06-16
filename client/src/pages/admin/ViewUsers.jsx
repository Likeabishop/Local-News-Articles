import React, { useState, useEffect } from 'react';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import {Label} from "../../components/ui/label";
import axios from 'axios';
import { baseURL } from '../../lib/useApi';
import swal from 'sweetalert2';
import { jwtDecode } from 'jwt-decode';

const ViewUsers = () => {
  useDocumentTitle('View Users');
  const [decodedUser, setDecodedUser] = useState();
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const tokenString = localStorage.getItem('authTokens');

  // Form state
  const [formData, setFormData] = useState({
    email: '',
    first_name: '',
    last_name: '',
    role: 'Journalist',
    password: '',
    confirmPassword: ''
  });

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    filterUsers();
  }, [users, searchTerm, roleFilter]);

  const fetchUsers = async () => {
    try {
      if (tokenString) {
              const tokens = JSON.parse(tokenString);
              if (tokens.access) {
                const decoded = jwtDecode(tokens.access);
                setDecodedUser(decoded);
      const response = await axios.get(`${baseURL}/api/users/`, {
        headers: {
          'Authorization': `Bearer ${tokens.access}`
        }
      });
      setUsers(response.data);
      setIsLoading(false);
      }
    }
    } catch (error) {
      console.error('Error fetching users:', error);
      swal.fire({
        title: 'Error loading users',
        text: 'Failed to fetch users from the server',
        icon: 'error',
      toast: true,
      timer: 4000,
      position: "top-right",
      timerProgressBar: true,
      showConfirmButton: false,
    });
      setIsLoading(false);
    }
  };

  const filterUsers = () => {
    let result = users;

    // Apply search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(user => 
        user.email.toLowerCase().includes(term) ||
        user.first_name.toLowerCase().includes(term) ||
        user.last_name.toLowerCase().includes(term)
      );
    }

    // Apply role filter
    if (roleFilter !== 'all') {
      result = result.filter(user => user.role === roleFilter);
    }

    setFilteredUsers(result);
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const handleRoleFilterChange = (value) => {
    setRoleFilter(value);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleEditClick = (user) => {
    setCurrentUser(user);
    setFormData({
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
      password: '',
      confirmPassword: '',
      created_date: null
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (userId) => {
    try {
      const result = await swal.fire({
        title: 'Are you sure?',
        text: "You won't be able to revert this!",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#3085d6',
        cancelButtonColor: '#d33',
        confirmButtonText: 'Yes, delete it!'
      });

      if (result.isConfirmed) {
        if (tokenString) {
              const tokens = JSON.parse(tokenString);
              if (tokens.access) {
        await axios.delete(`${baseURL}/api/users/${userId}/`, {
        headers: {
          'Authorization': `Bearer ${tokens.access}`
        }
      });
        swal.fire({
          title: 'Deleted!',
          text: 'The user has been deleted.',
          icon: 'success',
      toast: true,
      timer: 4000,
      position: "top-right",
      timerProgressBar: true,
      showConfirmButton: false,
    });
      }
    }
        fetchUsers();
      }
    } catch (error) {
      console.error('Error deleting user:', error);
      swal.fire({
        title: 'Error',
        text: 'Failed to delete user',
        icon: 'error',
      toast: true,
      timer: 4000,
      position: "top-right",
      timerProgressBar: true,
      showConfirmButton: false,
    });
    }
  };

  const handleSubmit = async (e) => {
  e.preventDefault();
  
  // Validate passwords match if creating new user or changing password
  if (!currentUser) {
    // Creating a new user
    if (!formData.password || !formData.confirmPassword) {
      swal.fire({
        icon: "error",
        text: "Password and confirmation are required",
        toast: true,
        timer: 3000,
        position: 'top-right'
      });
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      swal.fire({
        icon: "error",
        text: "Passwords do not match",
        toast: true,
        timer: 3000,
        position: 'top-right'
      });
      return;
    }
  }

  try {
    let response;
    if (currentUser) {
      // Update existing user
      const updateData = {
        email: formData.email,
        first_name: formData.first_name,
        last_name: formData.last_name,
        role: formData.role,
        // Include password only if it was provided
        ...(formData.password && { password: formData.password })
      };
      
      if (tokenString) {
        const tokens = JSON.parse(tokenString);
        if (tokens.access) {
          response = await axios.put(
            `${baseURL}/api/users/${currentUser.user_id}/`, 
            updateData, 
            {
              headers: {
                'Authorization': `Bearer ${tokens.access}`
              }
            }
          );
        }
      }
    } else {
      // Create new user
      response = await axios.post(`${baseURL}/api/users/`, {
        email: formData.email,
        first_name: formData.first_name,
        last_name: formData.last_name,
        role: formData.role,
        password: formData.password
      });
    }

    if (response.status === 200 || response.status === 201) {
      swal.fire({
        title: currentUser ? 'User updated!' : 'User created!',
        icon: 'success',
      toast: true,
      timer: 4000,
      position: "top-right",
      timerProgressBar: true,
      showConfirmButton: false,
    });
      setIsDialogOpen(false);
      fetchUsers();
    }
  } catch (error) {
    console.error('Error saving user:', error);
    let errorMessage = 'Failed to save user';
    
    if (error.response?.data) {
      // Handle password validation error specifically
      if (error.response.data.password) {
        errorMessage = error.response.data.password[0];
      } else if (error.response.data.message) {
        errorMessage = error.response.data.message;
      }
    }
    
    swal.fire({
      title: 'Error',
      text: errorMessage,
      icon: 'error',
      toast: true,
      timer: 4000,
      position: "top-right",
      timerProgressBar: true,
      showConfirmButton: false,
    });
  }
};

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">User Management</h1>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gray-500" onClick={() => { setCurrentUser(null); setIsDialogOpen(true); }}>
              Add New User
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{currentUser ? 'Edit User' : 'Create New User'}</DialogTitle>
              <DialogDescription>
                Fill in the form below to register a new admin or journalist.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label>Email</Label>
                <Input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div>
                <Label>First Name</Label>
                <Input
                  type="text"
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div>
                <Label>Last Name</Label>
                <Input
                  type="text"
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div>
                <Label>Role</Label>
                <Select
                  name="role"
                  value={formData.role}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, role: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select role" />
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
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  placeholder={currentUser ? "Leave blank to keep current" : ""}
                />
              </div>
              {formData.password && (
                <div>
                  <Label>Confirm Password</Label>
                  <Input
                    type="password"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                  />
                </div>
              )}
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button className="bg-gray-600 hover:bg-sky-800" type="submit">
                  {currentUser ? 'Update' : 'Create'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex space-x-4">
        <Input
          placeholder="Search by email, first name, or last name"
          value={searchTerm}
          onChange={handleSearchChange}
          className="max-w-md"
        />
        <Select value={roleFilter} onValueChange={handleRoleFilterChange}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="Admin">Admin</SelectItem>
            <SelectItem value="Journalist">Journalist</SelectItem>
            <SelectItem value="Neighbour">Neighbour</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center h-64">
          <p>Loading users...</p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>First Name</TableHead>
              <TableHead>Last Name</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUsers.length > 0 ? (
              filteredUsers.map((user) => (
                <TableRow key={user.user_id}>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>{user.first_name}</TableCell>
                  <TableCell>{user.last_name}</TableCell>
                  <TableCell>{user.role}</TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditClick(user)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDelete(user.user_id)}
                      >
                        Delete
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="text-center">
                  No users found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      )}
    </div>
  );
};

export default ViewUsers;