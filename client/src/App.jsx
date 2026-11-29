import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute, GuestRoute, AdminRoute } from './routes/ProtectedRoute.jsx';

// Pages
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import ChatDashboard from './pages/ChatDashboard.jsx';
import NewChat from './pages/NewChat.jsx';
import NewGroup from './pages/NewGroup.jsx';
import Profile from './pages/Profile.jsx';
import Settings from './pages/Settings.jsx';
import StarredMessages from './pages/StarredMessages.jsx';
import Notifications from './pages/Notifications.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import NotFound from './pages/NotFound.jsx';

const App = () => {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<Landing />} />

      {/* Guest only (redirect to /chat if logged in) */}
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
      </Route>

      {/* Protected */}
      <Route element={<ProtectedRoute />}>
        <Route path="/chat" element={<ChatDashboard />} />
        <Route path="/chat/:id" element={<ChatDashboard />} />
        <Route path="/new-chat" element={<NewChat />} />
        <Route path="/new-group" element={<NewGroup />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/settings/security" element={<Settings />} />
        <Route path="/starred" element={<StarredMessages />} />
        <Route path="/notifications" element={<Notifications />} />
      </Route>

      {/* Admin only */}
      <Route element={<AdminRoute />}>
        <Route path="/admin" element={<AdminDashboard />} />
      </Route>

      {/* 404 */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default App;
