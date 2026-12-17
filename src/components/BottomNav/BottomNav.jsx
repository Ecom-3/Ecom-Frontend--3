import { useContext } from 'react';
import { Box, Typography } from '@mui/material';
import { useNavigate, useLocation } from 'react-router-dom';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import GridViewOutlinedIcon from '@mui/icons-material/GridViewOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import { AppContext } from '../../context/AppContext';
import { useHomeNavigation } from '../../hooks/useHomeNavigation';
import './BottomNav.css';

const BottomNav = () => {
  const navigate = useNavigate();
  const goHome = useHomeNavigation();
  const location = useLocation();
  const { isLoggedIn, t } = useContext(AppContext);

  const isActive = (path) => location.pathname === path ? 'active' : '';

  return (
    <Box component="nav" aria-label="Main" className="bottom-nav-container">
      <Box component="button" type="button" aria-current={isActive('/home') ? 'page' : undefined} className={`nav-item ${isActive('/home')}`} onClick={goHome}>
        <HomeOutlinedIcon className="nav-icon" aria-hidden="true" />
        <Typography className="nav-text">{t('home')}</Typography>
      </Box>
      <Box component="button" type="button" aria-current={isActive('/categories') ? 'page' : undefined} className={`nav-item ${isActive('/categories')}`} onClick={() => navigate('/categories')}>
        <GridViewOutlinedIcon className="nav-icon" aria-hidden="true" />
        <Typography className="nav-text">{t('categories')}</Typography>
      </Box>
      {isLoggedIn && (
        <Box component="button" type="button" aria-current={isActive('/profile') ? 'page' : undefined} className={`nav-item ${isActive('/profile')}`} onClick={() => navigate('/profile')}>
          <PersonOutlineOutlinedIcon className="nav-icon" aria-hidden="true" />
          <Typography className="nav-text">{t('profile')}</Typography>
        </Box>
      )}
    </Box>
  );
};

export default BottomNav;
