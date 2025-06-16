// src/pages/LoginPage.tsx
import React, { useState, useContext } from "react";
import {
  Box,
  TextField,
  Button,
  Typography,
  CircularProgress,
  Paper,
  Tabs,
  Tab,
  IconButton,
  InputAdornment,
  FormControl,
  InputLabel,
  OutlinedInput,
  FormHelperText,
  Link,
  Container
} from "@mui/material";
import { useParams } from "react-router-dom";
import {
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  Person as PersonIcon,
  Lock as LockIcon,
  Email as EmailIcon,
  Check as CheckIcon
} from "@mui/icons-material";
import useDocumentTitle from '../../hooks/useDocumentTitle';
import swal from 'sweetalert2';
import AuthContext from '../../context/AuthContext';
import AdminRegistration from '../../components/AdminRegistration'
import {
  // Add these to your existing MUI imports
  Dialog,
  DialogTitle,
  DialogContent,
  Alert,
} from "@mui/material";
import { baseURL } from '../../lib/useApi'
import { useNavigate } from 'react-router-dom';
import { Link as RouterLink } from 'react-router-dom';

// SciGlassCard Component
const SciGlassCard = ({ children, sx }) => {
  
  return (
    <Paper
      sx={{
        background: "rgba(255, 255, 255, 0.88)",
        backdropFilter: "blur(12px)",
        border: "1px solid rgba(255,255,255,0.3)",
        boxShadow: '0 8px 32px 20',
        borderRadius: "24px",
        overflow: "hidden",
        position: "relative",
        "&::before": {
          content: '""',
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: "4px"
        },
        ...sx,
      }}
    >
      {children}
    </Paper>
  );
};

// Add these components to your Admin_Login component

const ForgotPasswordDialog = ({ open, onClose }) => {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true); 
    
    try {
      const response = await fetch(`${baseURL}/request-password-reset/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();
      
      if (response.ok) {
        setSuccess(true);
        navigate(`/verify-otp/${data.uidb64}/${data.token}`);
      } else {
        const data = await response.json();
        swal.fire({
          icon: 'error',
          title: 'Error',
          text: data.error || 'Failed to send reset email',
          confirmButtonColor: '#2563EB',
          toast: true,
          timer: 6000,
          position: 'top-right',
          timerProgressBar: true,
          showConfirmButton: false,
        });
      }
    } catch (error) {
      swal.fire({
        icon: 'error',
        title: 'Network Error',
        text: 'Failed to connect to server',
        confirmButtonColor: '#2563EB',
        toast: true,
        timer: 6000,
        position: 'top-right',
        timerProgressBar: true,
        showConfirmButton: false,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose}>
      <DialogTitle>Reset Password</DialogTitle>
      <DialogContent>
        {success ? (
          <Box sx={{ p: 2 }}>
            <Typography variant="body1" sx={{ mb: 2 }}>
              Password reset email sent! Please check your inbox.
            </Typography>
            <Button 
              variant="contained" 
              fullWidth 
              onClick={onClose}
            >
              Close
            </Button>
          </Box>
        ) : (
          <form onSubmit={handleSubmit}>
            <TextField
              fullWidth
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              margin="normal"
              required
            />
            <Button
              type="submit"
              fullWidth
              variant="contained"
              disabled={isSubmitting}
              sx={{ mt: 2 }}
            >
              {isSubmitting ? <CircularProgress size={24} /> : 'Send Reset Link'}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};

const ResetPasswordPage = () => {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const { uidb64, token } = useParams();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }
    
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    
    setIsSubmitting(true);
    setError('');
    
    try {
      const response = await fetch(`${baseURL}/api/reset_password/${uidb64}/${token}/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ new_password: newPassword }),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setSuccess(true);
        setTimeout(() => navigate('/login'), 3000);
      } else {
        setError(data.error || data.message || 'Failed to reset password');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (success) {
    return (
      <Container component="main" maxWidth="sm">
        <Box
          sx={{
            marginTop: 8,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center'
          }}
        >
          <CheckIcon sx={{ fontSize: 60, color: 'green', mb: 2 }} />
          <Typography variant="h5" gutterBottom>
            Password reset successfully!
          </Typography>
          <Typography variant="body1">
            You will be redirected to the login page shortly.
          </Typography>
        </Box>
      </Container>
    );
  }

  return (
    <Container component="main" maxWidth="xs">
      <CssBaseline />
      <Box
        sx={{
          marginTop: 8,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <Paper elevation={3} sx={{ p: 4, width: '100%' }}>
          <Typography component="h1" variant="h5" sx={{ mb: 3, textAlign: 'center' }}>
            Reset Your Password
          </Typography>
          
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          
          <Box component="form" onSubmit={handleSubmit} noValidate>
            <FormControl fullWidth sx={{ mb: 2 }} variant="outlined">
              <InputLabel htmlFor="new-password">New Password</InputLabel>
              <OutlinedInput
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                label="New Password"
                required
                autoComplete="new-password"
              />
            </FormControl>
            
            <FormControl fullWidth sx={{ mb: 3 }} variant="outlined">
              <InputLabel htmlFor="confirm-password">Confirm Password</InputLabel>
              <OutlinedInput
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                label="Confirm Password"
                required
                autoComplete="new-password"
              />
            </FormControl>
            
            <Button
              type="submit"
              fullWidth
              variant="contained"
              disabled={isSubmitting}
              sx={{ mt: 2 }}
            >
              {isSubmitting ? <CircularProgress size={24} /> : 'Reset Password'}
            </Button>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
};


const Admin_Login = () => {
  useDocumentTitle('Admin Login');
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);
  
  const role = "Admin";
  const [tabValue, setTabValue] = useState(0);

  const { loginUser, registerUser } = useContext(AuthContext);

const validateEmail = (email) => {
    // Basic email pattern
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

// Validation Schemas
const handleLogin = async (e) => {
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
      await loginUser(email, password, role);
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

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #1976d2 30%, #2196f3 90%)",
        p: 3,
        position: "relative",
        overflow: "hidden",
        "&::before": {
          content: '""',
          position: "absolute",
          top: "-50%",
          left: "-50%",
          width: "200%",
          height: "200%",
          background: "radial-gradient(circle at center, rgba(255,255,255,0.1) 0%, transparent 70%)",
          transform: "rotate(25deg)",
          animation: "rotate 20s linear infinite",
          zIndex: 0,
        },
        "@keyframes rotate": {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
      }}
    >
      <Box
        sx={{
          width: "100%",
          maxWidth: 500,
          position: "relative",
          zIndex: 1,
        }}
      >
        <SciGlassCard
          sx={{
            p: 4,
            borderRadius: 4,
            boxShadow: "0 12px 24px rgba(0,0,0,0.15)",
          }}
        >
          {/* Logo/Title */}
          <Box sx={{ textAlign: "center", mb: 3 }}>
            <Typography variant="h4" fontWeight="bold" gutterBottom>
              Local News Articles
            </Typography>
            <Typography className='text-blue-900 to-blue-500' variant="h5" fontWeight="bold" gutterBottom>
              Admin
            </Typography>
            <Typography color="text.secondary">
              {tabValue === 0 ? "Welcome back! Please log in" : "Create your account"}
            </Typography>
          </Box>

          {/* Tabs */}
          <Box sx={{ borderBottom: 1, borderColor: "divider", mb: 3 }}>
            <Tabs 
              value={tabValue} 
              onChange={handleTabChange} 
              centered
              sx={{
                "& .MuiTab-root": {
                  textTransform: "none",
                  fontWeight: 500,
                }
              }}
            >
              <Tab icon={<PersonIcon />} label="Login" />
              <Tab icon={<LockIcon />} label="Register" />
            </Tabs>
          </Box>

          {/* Login Form */}
          {tabValue === 0 && (
            <form onSubmit={handleLogin}>
              <TextField
                fullWidth
                id="email"
                name="email"
                label="Email"
                margin="normal"
                variant="outlined"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <EmailIcon color="action" />
                    </InputAdornment>
                  ),
                }}
              />
              <FormControl fullWidth margin="normal" variant="outlined">
                <InputLabel htmlFor="password">Password</InputLabel>
                <OutlinedInput
                  id="password"
                  name="password"
                  label="Password"
                  type={showPassword ? "text" : "password"}
                  endAdornment={
                    <InputAdornment position="end">
                      <IconButton
                        aria-label="toggle password visibility"
                        onClick={() => setShowPassword(!showPassword)}
                        edge="end"
                      >
                        {showPassword ? <VisibilityIcon /> : <VisibilityOffIcon />}
                      </IconButton>
                    </InputAdornment>
                  }
                />
              </FormControl>

              <Button
                type="submit"
                fullWidth
                variant="contained"
                disabled={isSubmitting}
                sx={{ mt: 3, py: 1.5 }}
              >
                {isSubmitting ? <CircularProgress size={24} /> : "Authenticate"}
              </Button>
              <Typography variant="body2" sx={{ mt: 2, textAlign: 'center' }}>
                <RouterLink 
                  to="/request-password-reset" 
                  style={{ 
                    color: 'text.secondary', 
                    textDecoration: 'none',
                    '&:hover': {
                      textDecoration: 'underline'
                    }
                  }}
                >
                  Forgot password?
                </RouterLink>
              </Typography>
            </form>
          )}

          <AdminRegistration
            TextField={TextField}
            Button={Button}
            CircularProgress={CircularProgress}
            IconButton={IconButton}
            InputAdornment={InputAdornment}
            FormControl={FormControl}
            InputLabel={InputLabel}
            OutlinedInput={OutlinedInput}
            registerUser={registerUser}
            tabValue={tabValue}
            PersonIcon={PersonIcon}
            VisibilityIcon={VisibilityIcon}
            VisibilityOffIcon={VisibilityOffIcon}
            EmailIcon={EmailIcon}
            role={role}
          />

        </SciGlassCard>

        {/* Footer Text */}
        <Box sx={{ textAlign: "center", mt: 2, color: "white" }}>
          <Typography variant="body2">
            {tabValue === 0 
              ? "Don't have an account? " 
              : "Already have an account? "}
            <Link
              component="button"
              type="button"
              onClick={() => setTabValue(tabValue === 0 ? 1 : 0)}
              sx={{ 
                color: "inherit", 
                textDecoration: "underline",
                fontWeight: 500,
                ml: 0.5
              }}
            >
              {tabValue === 0 ? "Register here" : "Sign in"}
            </Link>
          </Typography>
        </Box>
      </Box>
    </Box>
  );
};

export default Admin_Login;
