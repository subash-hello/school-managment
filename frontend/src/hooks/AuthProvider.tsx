import { createContext, useState, useEffect, useContext } from "react";
import { api } from "@/lib/api";
import type { academicYear, user } from "@/types";

// 1. Create Context
const AuthContext = createContext<{
  user: user | null;
  setUser: React.Dispatch<React.SetStateAction<user | null>>;
  loading: boolean;
  year: academicYear | null;
}>({
  user: null,
  setUser: () => {},
  loading: true,
  year: null,
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<user | null>(null);
  const [loading, setLoading] = useState(true); // <--- Vital for preventing "flicker"
  const [year, setYear] = useState<academicYear | null>(null);

  useEffect(() => {
    const initialize = async () => {
      setLoading(true);
      try {
        await Promise.allSettled([
          (async () => {
            try {
              const { data } = await api.get("/users/profile");
              setUser(data.user);
            } catch (err) {
              console.log("Auth check failed:", err);
              setUser(null);
            }
          })(),
          (async () => {
            try {
              const { data } = await api.get("/academic-years/current");
              setYear(data);
            } catch (err) {
              console.log("Fetch year failed:", err);
              setYear(null);
            }
          })(),
        ]);
      } finally {
        setLoading(false);
      }
    };

    initialize();
  }, []);

  return (
    <AuthContext.Provider value={{ user, setUser, loading, year }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
