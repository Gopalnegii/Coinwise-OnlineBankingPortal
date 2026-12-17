import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { getDashboardPath, useAuth } from '../context/AuthContext';
import type { RoleType } from '../types/api';

export const ProtectedRoute: React.FC<{ roles?: RoleType[] }> = ({ roles }) => {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && roles.length > 0 && !roles.includes(user.role)) {
    return <Navigate to={getDashboardPath(user.role)} replace />;
  }

  return <Outlet />;
};

export const GuestRoute: React.FC = () => {
  const { isAuthenticated, user } = useAuth();

  if (isAuthenticated && user) {
    return <Navigate to={getDashboardPath(user.role)} replace />;
  }

  return <Outlet />;
};
