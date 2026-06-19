import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Container, Card, CardContent, TextField, Button, Box, Typography, Alert } from '@mui/material';

const SignupView = () => {
  const auth = useContext(AuthContext);
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      if (auth?.register) {
        await auth.register(username, password);
        navigate('/');
      } else {
        setError('Registration not available');
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="xs" sx={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Card className="glass-panel" sx={{ width: '100%', p: 3, borderRadius: '16px', boxShadow: '0 20px 40px rgba(0,0,0,0.5)' }}>
        <CardContent sx={{ textAlign: 'center' }}>
          <Typography variant="h5" sx={{ fontFamily: 'Outfit', fontWeight: 700, mb: 1 }} className="text-glow">
            Sign Up
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
            Create a new account to access the FaceVision AI dashboard
          </Typography>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          <form onSubmit={handleSubmit}>
            <TextField
              margin="normal"
              required
              fullWidth
              label="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              sx={{ mb: 2 }}
            />
            <TextField
              margin="normal"
              required
              fullWidth
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              sx={{ mb: 2 }}
            />
            <TextField
              margin="normal"
              required
              fullWidth
              label="Confirm Password"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              sx={{ mb: 3 }}
            />
            <Button
              type="submit"
              fullWidth
              variant="contained"
              disabled={loading}
              sx={{ py: 1.5, borderRadius: '8px', fontWeight: 600, boxShadow: '0 4px 15px rgba(144,202,249,0.3)' }}
            >
              {loading ? 'Signing Up...' : 'Sign Up'}
            </Button>
          </form>
          <Box sx={{ mt: 2 }}>
            <Link to="/login" style={{ textDecoration: 'none', color: '#90caf9' }}>
              Already have an account? Sign In
            </Link>
          </Box>
        </CardContent>
      </Card>
    </Container>
  );
};

export default SignupView;
