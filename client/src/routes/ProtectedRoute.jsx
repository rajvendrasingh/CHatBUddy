import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Spinner from '../components/ui/Spinner.jsx';

export const ProtectedRoute = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-bg flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 bg-brand-primary rounded-2xl flex items-center justify-center">
            <svg viewBox="0 0 48 48" className="w-7 h-7 fill-white">
              <path d="M24 4C12.954 4 4 12.954 4 24c0 3.405.86 6.608 2.37 9.408L4 44l10.76-2.317A19.9 19.9 0 0024 44c11.046 0 20-8.954 20-20S35.046 4 24 4z"/>
            </svg>
          </div>
          <Spinner size="sm" />
        </div>
      </div>
    );
  }

  return user ? <Outlet /> : <Navigate to="/login" replace />;
};

export const GuestRoute = () => {
  const { user, loading } = useAuth();
  if (loading) return null;
  return !user ? <Outlet /> : <Navigate to="/chat" replace />;
};

export const AdminRoute = () => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/chat" replace />;
  return <Outlet />;
};
