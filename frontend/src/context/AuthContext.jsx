import { createContext, useContext, useEffect, useState } from "react";
import { getMe, loginUser, logoutUser, checkCsrf } from "../services/auth";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState("checking"); // checking | authed | unauthed

  useEffect(() => {
    async function initAuth() {
      try {
        await checkCsrf(); // Asegurar cookie CSRF
        const me = await getMe();
        setUser(me);
        setStatus("authed");
      } catch {
        setUser(null);
        setStatus("unauthed");
      }
    }
    initAuth();
  }, []);

  const login = async (username, password) => {
    await loginUser(username, password);
    const me = await getMe();
    setUser(me);
    setStatus("authed");
  };

  const logout = async () => {
    await logoutUser();
    setUser(null);
    setStatus("unauthed");
  };

  return (
    <AuthContext.Provider value={{ user, status, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}