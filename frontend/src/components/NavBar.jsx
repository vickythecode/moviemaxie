import {
  AppBar,
  Box,
  Button,
  Toolbar,
  Typography,
  IconButton,
  Menu,
  MenuItem,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useState } from 'react';
import { FaSearch } from 'react-icons/fa';

export default function NavBar() {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState(null);

  const onLogout = () => {
    logout();
    navigate('/');
  };

  const handleMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  return (
    <AppBar position="sticky">
      <Toolbar>
        {/* Logo */}
        <Typography
          variant="h6"
          component={RouterLink}
          to="/"
          sx={{ color: 'inherit', textDecoration: 'none', flexGrow: { xs: 1, md: 0 } }}
        >
          MovieMaxie
        </Typography>

        {/* Desktop Menu */}
        <Box
          sx={{
            flexGrow: 1,
            display: { xs: 'none', md: 'flex' },
            gap: 1,
            ml: 2,
          }}
        >
          <Button color="inherit" component={RouterLink} to="/">
            Home
          </Button>
          <Button color="inherit" component={RouterLink} to="/search">
            Search  <FaSearch size={18} style={{marginLeft:"10px"}} />
          </Button>
          {isAdmin && (
            <Button color="inherit" component={RouterLink} to="/admin">
              Admin
            </Button>
          )}
        </Box>

        {/* Desktop Auth */}
        <Box sx={{ display: { xs: 'none', md: 'flex' }, gap: 1 }}>
          {isAuthenticated ? (
            <>
              <Typography variant="body2" sx={{ alignSelf: 'center', mr: 1 }}>
                {user?.email} ({user?.role})
              </Typography>
              <Button color="inherit" onClick={onLogout}>
                Logout
              </Button>
            </>
          ) : (
            <>
              <Button color="inherit" component={RouterLink} to="/login">
                Login
              </Button>
              <Button color="inherit" component={RouterLink} to="/register">
                Register
              </Button>
            </>
          )}
        </Box>

        {/* Mobile Hamburger */}
        <Box sx={{ display: { xs: 'flex', md: 'none' } }}>
          <IconButton color="inherit" onClick={handleMenuOpen}>
            <MenuIcon />
          </IconButton>

          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleMenuClose}
            keepMounted
          >
            <MenuItem component={RouterLink} to="/" onClick={handleMenuClose}>
              Home
            </MenuItem>
            <MenuItem component={RouterLink} to="/search" onClick={handleMenuClose}>
              Search
            </MenuItem>

            {isAdmin && (
              <MenuItem component={RouterLink} to="/admin" onClick={handleMenuClose}>
                Admin
              </MenuItem>
            )}

            {isAuthenticated ? (
              <>
                <MenuItem disabled>
                  {user?.email} ({user?.role})
                </MenuItem>
                <MenuItem
                  onClick={() => {
                    handleMenuClose();
                    onLogout();
                  }}
                >
                  Logout
                </MenuItem>
              </>
            ) : (
              <>
                <MenuItem component={RouterLink} to="/login" onClick={handleMenuClose}>
                  Login
                </MenuItem>
                <MenuItem component={RouterLink} to="/register" onClick={handleMenuClose}>
                  Register
                </MenuItem>
              </>
            )}
          </Menu>
        </Box>
      </Toolbar>
    </AppBar>
  );
}
