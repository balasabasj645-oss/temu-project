import React, { createContext, useState, useContext, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { login as loginApi, getProfile } from "../api/client";
import { Alert } from "react-native";

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      const storedUser = await AsyncStorage.getItem("user");

      console.log("Checking auth - token exists:", !!token);

      if (token && storedUser) {
        const parsedUser = JSON.parse(storedUser);
        setUser(parsedUser);

        // Verify token is still valid and check mobile access
        try {
          const response = await getProfile();
          console.log("Profile verified:", response.data);

          if (!response.data.has_mobile_access) {
            console.warn("User does not have mobile access");
            await logout();
            Alert.alert(
              "Access Denied",
              "This account does not have mobile access. Please use the web app.",
            );
          }
        } catch (error) {
          console.error("Profile verification failed:", error);
          await logout();
        }
      }
    } catch (error) {
      console.error("Auth check error:", error);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      console.log("Attempting login with:", email);
      const response = await loginApi(email, password);
      const { token, user } = response.data;

      console.log("Login response user:", user);

      // Check if user has mobile access
      if (!user.has_mobile_access) {
        return {
          success: false,
          error:
            "This account does not have mobile access. Please use the web app.",
        };
      }

      await AsyncStorage.setItem("token", token);
      await AsyncStorage.setItem("user", JSON.stringify(user));
      setUser(user);

      return { success: true };
    } catch (error) {
      console.error("Login error:", error.response?.data);
      return {
        success: false,
        error:
          error.response?.data?.message ||
          "Login failed. Check your connection.",
      };
    }
  };

  const logout = async () => {
    try {
      await AsyncStorage.multiRemove(["token", "user"]);
      setUser(null);
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
