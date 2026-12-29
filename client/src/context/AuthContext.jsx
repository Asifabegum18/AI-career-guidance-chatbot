import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI, profileAPI } from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchUser = async () => {
    try {
      const token = localStorage.getItem('token');
      if (token) {
        const { data } = await authAPI.getMe();
        setUser(data.user);
        setProfile(data.profile);
      }
    } catch (error) {
      console.error('Error fetching current user:', error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUser();
  }, []);

  const login = async (email, password) => {
    const { data } = await authAPI.login({ email, password });
    localStorage.setItem('token', data.token);
    setUser(data.user);
    await fetchUser();
    return data;
  };

  const register = async (name, email, password, confirmPassword) => {
    const { data } = await authAPI.register({ name, email, password, confirmPassword });
    localStorage.setItem('token', data.token);
    setUser(data.user);
    await fetchUser();
    return data;
  };

  const saveProfile = async (profileData) => {
    const { data } = await authAPI.saveProfile(profileData);
    setProfile(data.profile);
    if (user) {
      setUser({
        ...user,
        isOnboarded: true,
        profileCompleteness: data.completeness?.overallScore ?? user.profileCompleteness,
      });
    }
    return data;
  };

  const saveCareerDna = async (dnaData) => {
    const { data } = await profileAPI.saveDna(dnaData);
    setProfile(data.profile);
    if (user) {
      setUser({
        ...user,
        isOnboarded: true,
        profileCompleteness: data.completeness?.overallScore ?? user.profileCompleteness,
      });
    }
    return data;
  };

  const patchCareerDna = async (partialData) => {
    const { data } = await profileAPI.patchDna(partialData);
    setProfile(data.profile);
    if (user) {
      setUser({
        ...user,
        profileCompleteness: data.completeness?.overallScore ?? user.profileCompleteness,
      });
    }
    return data;
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        login,
        register,
        logout,
        saveProfile,
        saveCareerDna,
        patchCareerDna,
        fetchUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
