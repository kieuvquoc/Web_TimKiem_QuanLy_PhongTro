import { Navigate, Outlet, useLocation } from 'react-router-dom';

export default function ProtectedRoute({ allowedRoles }) {
  const location = useLocation();
  const token = localStorage.getItem('token');
  const userRole = localStorage.getItem('role'); // Expected: 'ADMIN', 'CHU_TRO', 'KHACH_HANG'

  // If not logged in, redirect to login page
  if (!token) {
    return (
      <Navigate
        to="/dang-nhap"
        replace
        state={{ redirectTo: `${location.pathname}${location.search}` }}
      />
    );
  }

  // If logged in but does not have the required role, redirect to Home page
  if (allowedRoles && !allowedRoles.includes(userRole)) {
    return <Navigate to="/" replace />;
  }

  // Render children routes
  return <Outlet />;
}
