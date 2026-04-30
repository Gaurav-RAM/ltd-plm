import { Navigate } from 'react-router-dom';
import { Spin } from 'antd';
import { useAuth } from '../../context/AuthContext';

// `roles`   — optional list; user.role must be in it.
// `feature` — optional feature-flag key; user is redirected to / when off.
export default function ProtectedRoute({ children, roles, feature }) {
  const { user, loading, hasFeature } = useAuth();

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 100 }}><Spin size="large" /></div>;
  }
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  if (feature && !hasFeature(feature)) return <Navigate to="/" replace />;
  return children;
}
