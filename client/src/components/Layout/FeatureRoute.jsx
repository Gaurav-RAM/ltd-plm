import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

// Tiny wrapper for public (non-auth) routes that depend on a feature
// flag, e.g. the Phase 4 SharedTechPack page. When the flag is off the
// route redirects to /login so the URL yields a 404-like experience.
export default function FeatureRoute({ children, feature, redirectTo = '/login' }) {
  const { hasFeature, featuresReady } = useAuth();
  if (!featuresReady) return null;
  if (!hasFeature(feature)) return <Navigate to={redirectTo} replace />;
  return children;
}
