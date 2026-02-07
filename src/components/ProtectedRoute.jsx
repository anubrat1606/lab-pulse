import { Navigate } from 'react-router-dom';

const ProtectedRoute = ({ children, user, requiredType }) => {
  // If no user is logged in, redirect to home/login
  if (!user) {
    return <Navigate to="/" replace />;
  }

  // If user type doesn't match required type, redirect to home
  if (requiredType && user.type !== requiredType) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default ProtectedRoute;
