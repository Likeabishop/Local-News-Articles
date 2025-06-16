import React, { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import PropTypes from 'prop-types';
import { jwtDecode } from 'jwt-decode';

const PrivateRoute = ({ children, allowedRoles }) => {
  const { authTokens, logoutUser } = useContext(AuthContext);

  // Redirect immediately to login if no authTokens
  if (!authTokens) {
    return <Navigate to="/" replace />;
  }

  let decoded = null;
  try {
    decoded = jwtDecode(authTokens.access);
  } catch (err) {
    // Token is invalid, logout and redirect to login
    logoutUser();
    return <Navigate to="/" replace />;
  }

  // Check if role is allowed
  if (!allowedRoles.includes(decoded.role)) {
    logoutUser();
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
};

PrivateRoute.propTypes = {
  children: PropTypes.node.isRequired,
  allowedRoles: PropTypes.arrayOf(PropTypes.string).isRequired,
};

export default PrivateRoute;
