
import {
  createContext,
  useContext,
  useCallback,
  useRef,
  useState,
} from "react";

import {
  loginAdmin,
  getCurrentAdmin,
  logoutAdmin,
} from "../../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [roleName, setRoleName] = useState("");
  const [sessionChecked, setSessionChecked] = useState(false);
  const sessionCheckPromise = useRef(null);

  const setRoleFromPrivilege = useCallback((name) => {
    setRoleName(String(name ?? "").trim());
  }, []);

  const completePasswordChange = useCallback(() => {
    setAdmin((currentAdmin) =>
      currentAdmin
        ? { ...currentAdmin, must_change_password: false }
        : currentAdmin
    );
  }, []);

  const ensureSession = useCallback(() => {
    if (sessionChecked) return Promise.resolve();
    if (!sessionCheckPromise.current) {
      sessionCheckPromise.current = getCurrentAdmin()
        .then((response) => {
          const currentAdmin = response?.data?.admin ?? null;
          setAdmin(currentAdmin);
          if (!currentAdmin) setRoleName("");
        })
        .catch(() => {
          setAdmin(null);
          setRoleName("");
        })
        .finally(() => setSessionChecked(true));
    }
    return sessionCheckPromise.current;
  }, [sessionChecked]);

  // Login
  const login = async (username, password, captcha) => {
    const response = await loginAdmin({
      username,
      password,
      captcha,
    });

    setAdmin(response.data.admin);
    setRoleName("");
    setSessionChecked(true);
    return response;
  };

  // Logout
  const logout = async () => {
    try {
      await logoutAdmin();
    } finally {
      setAdmin(null);
      setRoleName("");
      setSessionChecked(true);
    }
  };

  const value = {
    admin,
    roleName,
    setRoleFromPrivilege,
    completePasswordChange,
    loading: !sessionChecked,
    isAuthenticated: Boolean(admin),
    ensureSession,
    login,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// The provider and its hook share this context module intentionally.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}
