
import { useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../features/auth/AuthContext";

function ProtectedRoute() {
  const { admin, isAuthenticated, loading, ensureSession } = useAuth();
  const location = useLocation();
  const firstLoginPasswordPath = "/admin/force-change-password";

  useEffect(() => {
    void ensureSession();
  }, [ensureSession]);

  if (loading) {
    return (
      <div className="auth-loading">
        Checking authentication...
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  if (
    admin?.must_change_password === true &&
    location.pathname !== firstLoginPasswordPath
  ) {
    return (
      <Navigate
        to={firstLoginPasswordPath}
        replace
        state={{ from: location }}
      />
    );
  }

  return <Outlet />;
}

export default ProtectedRoute;
