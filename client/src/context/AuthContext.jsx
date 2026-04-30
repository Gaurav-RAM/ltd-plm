import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI, featuresAPI } from '../api/services';
import { hydrateFeatures, isFeatureOn } from '../utils/featureFlags';

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);
  const [featuresReady, setFeaturesReady] = useState(false);

  useEffect(() => {
    // Feature flags are public (no auth required) so we fetch them
    // regardless of whether we have a token. Defaults keep Phase 1
    // surfaces visible even if the call fails.
    featuresAPI.get()
      .then(res => hydrateFeatures(res.data))
      .catch(() => { /* keep defaults */ })
      .finally(() => setFeaturesReady(true));

    const token = localStorage.getItem('token');
    if (token) {
      authAPI.getMe()
        .then(res => {
          setUser(res.data);
          localStorage.setItem('user', JSON.stringify(res.data));
        })
        .catch(() => {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setUser(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    const { data } = await authAPI.login({ email, password });
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    setUser(data.user);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  const hasRole = (...roles) => user && roles.includes(user.role);
  const canEdit = () => hasRole('admin', 'designer');
  const canApprove = () => hasRole('admin', 'designer', 'merchandiser', 'production');
  const hasFeature = (key) => isFeatureOn(key, user);

  return (
    <AuthContext.Provider
      value={{ user, loading, featuresReady, login, logout, hasRole, canEdit, canApprove, hasFeature }}
    >
      {children}
    </AuthContext.Provider>
  );
}
