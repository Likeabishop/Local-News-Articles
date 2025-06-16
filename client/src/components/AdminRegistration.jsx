import React, { useState, useContext } from "react";
import swal from 'sweetalert2';
import { Progress } from "@/components/ui/progress";

const AdminRegistration = ({
  TextField,
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  FormControl,
  InputLabel,
  OutlinedInput,
  registerUser,
  tabValue,
  PersonIcon,
  VisibilityIcon,
  VisibilityOffIcon,
  EmailIcon,
  role
    }) => {
    const [confirmPassword, setConfirmPassword] = useState("");
    const [first_name, setFirstName] = useState("");
    const [last_name, setLastName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    
    const handleRegister = (e) => {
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
    <div>
        {/* Registration Form */}
          {tabValue === 1 && (
            <form onSubmit={handleRegister}>
              <TextField
                fullWidth
                label="First Name"
                margin="normal"
                variant="outlined"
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
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <PersonIcon color="action" />
                    </InputAdornment>
                  ),
                }}
                
              />
              <TextField
                fullWidth
                label="Last Name"
                margin="normal"
                variant="outlined"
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
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <PersonIcon color="action" />
                    </InputAdornment>
                  ),
                }}
                
              />
              <TextField
                type="email" 
                placeholder="Email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                maxLength={100}
                required
                fullWidth
                label="Email Address"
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
                  label="Password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Password" 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                  maxLength={100}
                  required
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

              <FormControl fullWidth margin="normal" variant="outlined">
                <InputLabel htmlFor="confirmPassword">Confirm Password</InputLabel>
                <OutlinedInput
                  id="confirmPassword"
                  name="confirmPassword"
                  label="Confirm Password"
                  type={showPassword ? "text" : "password"}
                  onChange={(e) => setConfirmPassword(e.target.value)} 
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
                sx={{ mt: 2, py: 1.5 }}
              >
                {isSubmitting ? <CircularProgress size={24} /> : "Create Account"}
              </Button>
            </form>
          )}
    </div>
  )
}

export default AdminRegistration