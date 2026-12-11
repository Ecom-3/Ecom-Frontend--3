import { useContext } from 'react';
import { Box, Button, Typography } from '@mui/material';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AppContext } from '../../context/AppContext';

const ProtectedRoute = ({ children, roles }) => {
  const { isLoggedIn, user, authReady, authError, logout } = useContext(AppContext);
  const location = useLocation();
  const navigate = useNavigate();
  const staffPortal = /^\/(admin|team-login|delivery|store-manager)(\/|$)/.test(location.pathname);

  if (!isLoggedIn) {
    return <Navigate to={staffPortal ? '/team-login' : '/login'} replace state={{ ...location.state, from: location.pathname }} />;
  }
  if (!authReady || !user) {
    return <Box role="status" sx={{ minHeight: '40vh', display: 'grid', placeContent: 'center', gap: 1, textAlign: 'center', p: 3 }}>
      <Typography variant="h6">{authError ? 'Could not verify your session' : 'Restoring your session…'}</Typography>
      <Typography color="text.secondary">{authError || 'Checking your account and permissions.'}</Typography>
      {authError && <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1 }}>
        <Button onClick={() => window.location.reload()}>Retry</Button>
        <Button variant="contained" onClick={() => {
          logout();
          navigate(staffPortal ? '/team-login' : '/login', { replace: true, state: { from: location.pathname } });
        }}>Sign in</Button>
      </Box>}
    </Box>;
  }
  if (roles?.length && !roles.includes(user?.role)) {
    return <Navigate to="/unauthorized" replace />;
  }
  return children;
};

export default ProtectedRoute;
