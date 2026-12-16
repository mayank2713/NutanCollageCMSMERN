
import {
  createContext,
  useContext,
  useEffect,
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
  const [loading, setLoading] = useState(true);

  // Check existing session when application starts
  useEffect(() => {
    const verifySession = async () => {
      try {
        const response = await getCurrentAdmin();
        setAdmin(response.data.admin);
      } catch (error) {
        setAdmin(null);
      } finally {
        setLoading(false);
      }
    };

    verifySession();
  }, []);

  // Login
  const login = async (username, password, captcha) => {
  const response = await loginAdmin({
    username,
    password,
    captcha,
  });

  setAdmin(response.data.admin);
  return response;
};

  // Logout
  const logout = async () => {
    try {
      await logoutAdmin();
    } finally {
      setAdmin(null);
    }
  };

  const value = {
    admin,
    loading,
    isAuthenticated: Boolean(admin),
    login,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}
