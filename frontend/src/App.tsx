import React, { useContext, useState, useEffect, useRef, useCallback } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  Link,
  useNavigate,
  useLocation,
} from 'react-router-dom';
import { AnimatedButton } from './components/AnimatedButton';
import {
  ThemeProvider,
  CssBaseline,
  Box,
  Drawer,
  AppBar,
  Toolbar,
  List,
  Typography,
  Divider,
  IconButton,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Container,
  Grid,
  Paper,
  TextField,
  Button,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Avatar,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  LinearProgress,
  Badge,
  Alert,
  Snackbar,
  Tooltip,
  CircularProgress,
} from '@mui/material';
import {
  Menu as MenuIcon,
  People as PeopleIcon,
  CameraAlt as CameraIcon,
  History as HistoryIcon,
  Search as SearchIcon,
  ExitToApp as LogoutIcon,
  LockOutlined as LockIcon,
  PersonAdd as PersonAddIcon,
  PhotoCamera as PhotoCameraIcon,
  Delete as DeleteIcon,
  Dashboard as DashboardIcon,
  CheckCircleOutline as CheckCircleIcon,
  ErrorOutline as ErrorIcon,
  CloudUpload as UploadIcon,
  Face as FaceIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import axios from 'axios';

import { theme } from './theme';
import { AuthProvider, AuthContext } from './context/AuthContext';
import SignupView from './pages/Signup';

// ── Axios global config ────────────────────────────────────────────────────
axios.defaults.baseURL = window.location.origin;
const _storedToken = sessionStorage.getItem('authToken');
if (_storedToken) {
  axios.defaults.headers.common['Authorization'] = `Bearer ${_storedToken}`;
}
// Always attach the latest token from sessionStorage
axios.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('authToken');
  if (token) {
    config.headers = config.headers || {};
    config.headers['Authorization'] = `Bearer ${token}`;
  }
  return config;
});

const drawerWidth = 240;

// ── Snackbar helper ────────────────────────────────────────────────────────
interface SnackState { open: boolean; message: string; severity: 'success' | 'error' | 'info' | 'warning'; }
const useSnack = () => {
  const [snack, setSnack] = useState<SnackState>({ open: false, message: '', severity: 'info' });
  const show = (message: string, severity: SnackState['severity'] = 'info') =>
    setSnack({ open: true, message, severity });
  const close = () => setSnack((s) => ({ ...s, open: false }));
  return { snack, show, close };
};

// ── Protected route ────────────────────────────────────────────────────────
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const auth = useContext(AuthContext);
  if (!auth?.isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

// ── Sidebar / layout ───────────────────────────────────────────────────────
const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
  const auth = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const menuItems = [
    { text: 'Dashboard', icon: <DashboardIcon />, path: '/' },
    { text: 'People Enrollment', icon: <PeopleIcon />, path: '/people' },
    { text: 'Face Search', icon: <SearchIcon />, path: '/search' },
    { text: 'Live Camera', icon: <CameraIcon />, path: '/live' },
  ];

  const drawerContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Toolbar sx={{ justifyContent: 'center', py: 2 }}>
        <Typography variant="h6" className="text-glow" sx={{ fontFamily: 'Outfit', fontWeight: 800, color: '#90caf9' }}>
          FaceVision AI
        </Typography>
      </Toolbar>
      <Divider sx={{ borderColor: 'rgba(255,255,255,0.08)' }} />
      <List sx={{ px: 1, py: 2, flexGrow: 1 }}>
        {menuItems.map((item) => {
          const active = location.pathname === item.path;
          return (
            <ListItem key={item.text} disablePadding sx={{ mb: 1 }}>
              <ListItemButton
                component={Link}
                to={item.path}
                sx={{
                  borderRadius: '8px',
                  backgroundColor: active ? 'rgba(144,202,249,0.08)' : 'transparent',
                  color: active ? '#90caf9' : '#9ca3af',
                  '&:hover': { backgroundColor: 'rgba(255,255,255,0.03)', color: '#fff' },
                }}
              >
                <ListItemIcon sx={{ color: 'inherit', minWidth: '40px' }}>{item.icon}</ListItemIcon>
                <ListItemText
                  primary={item.text}
                  primaryTypographyProps={{ fontSize: '0.95rem', fontWeight: active ? 600 : 500 }}
                />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>
      <Divider sx={{ borderColor: 'rgba(255,255,255,0.08)' }} />
      <List sx={{ p: 1 }}>
        <ListItem disablePadding>
          <ListItemButton
            onClick={() => { auth?.logout(); navigate('/login'); }}
            sx={{ borderRadius: '8px', color: '#f48fb1', '&:hover': { backgroundColor: 'rgba(244,143,177,0.08)' } }}
          >
            <ListItemIcon sx={{ color: 'inherit', minWidth: '40px' }}><LogoutIcon /></ListItemIcon>
            <ListItemText primary="Log Out" primaryTypographyProps={{ fontSize: '0.95rem', fontWeight: 500 }} />
          </ListItemButton>
        </ListItem>
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppBar
        position="fixed"
        className="glass-panel"
        sx={{ zIndex: (t) => t.zIndex.drawer + 1, boxShadow: 'none', borderBottom: '1px solid rgba(255,255,255,0.08)' }}
      >
        <Toolbar>
          <IconButton color="inherit" edge="start" onClick={() => setMobileOpen(!mobileOpen)} sx={{ mr: 2, display: { sm: 'none' } }}>
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1, fontFamily: 'Outfit', fontWeight: 600 }}>
            Face Recognition Control Panel
          </Typography>
          <Chip
            label="Server Active"
            size="small"
            icon={<CheckCircleIcon style={{ color: '#81c784' }} />}
            sx={{ backgroundColor: 'rgba(129,199,132,0.1)', color: '#81c784', fontWeight: 600, border: '1px solid rgba(129,199,132,0.2)' }}
          />
        </Toolbar>
      </AppBar>

      <Box component="nav" sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}>
        <Drawer variant="temporary" open={mobileOpen} onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{ display: { xs: 'block', sm: 'none' }, '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth, backgroundColor: '#12141c', borderRight: '1px solid rgba(255,255,255,0.08)' } }}
        >{drawerContent}</Drawer>
        <Drawer variant="permanent"
          sx={{ display: { xs: 'none', sm: 'block' }, '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth, backgroundColor: '#0d0f14', borderRight: '1px solid rgba(255,255,255,0.08)' } }}
          open
        >{drawerContent}</Drawer>
      </Box>

      <Box component="main" className="fade-in" sx={{ flexGrow: 1, p: 3, width: { sm: `calc(100% - ${drawerWidth}px)` }, mt: '64px' }}>
        {children}
      </Box>
    </Box>
  );
};

// ── Login ──────────────────────────────────────────────────────────────────
const LoginView = () => {
  const auth = useContext(AuthContext);
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (auth?.isAuthenticated) navigate('/'); }, [auth, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await auth?.login(username, password);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Invalid username or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="xs" sx={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Card className="glass-panel" sx={{ width: '100%', p: 3, borderRadius: '16px', boxShadow: '0 20px 40px rgba(0,0,0,0.5)' }}>
        <CardContent sx={{ textAlign: 'center' }}>
          <Avatar sx={{ m: 'auto', bgcolor: 'primary.main', mb: 2, width: 56, height: 56 }}>
            <LockIcon fontSize="large" />
          </Avatar>
          <Typography variant="h5" sx={{ fontFamily: 'Outfit', fontWeight: 700, mb: 1 }} className="text-glow">
            Welcome Back
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
            Sign in to access FaceVision AI control panel
          </Typography>
          {error && <Chip label={error} color="error" icon={<ErrorIcon />} sx={{ width: '100%', mb: 2, py: 1.5, borderRadius: '8px', '& .MuiChip-label': { whiteSpace: 'normal' } }} />}
          <form onSubmit={handleSubmit}>
            <TextField margin="normal" required fullWidth label="Username" value={username} onChange={(e) => setUsername(e.target.value)} sx={{ mb: 2 }} />
            <TextField margin="normal" required fullWidth label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} sx={{ mb: 3 }} />
            <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
              <AnimatedButton type="submit" fullWidth variant="contained" size="large" disabled={loading}
                sx={{ py: 1.5, borderRadius: '8px', fontWeight: 600, boxShadow: '0 4px 15px rgba(144,202,249,0.3)' }}>
                {loading ? 'Authenticating…' : 'Sign In'}
              </AnimatedButton>
              <AnimatedButton fullWidth variant="outlined" size="large" onClick={() => navigate('/signup')}
                sx={{ py: 1.5, borderRadius: '8px', fontWeight: 600 }}>
                Sign Up
              </AnimatedButton>
            </Box>
          </form>
        </CardContent>
      </Card>
    </Container>
  );
};

// ── Dashboard ──────────────────────────────────────────────────────────────
const DashboardView = () => {
  const [stats, setStats] = useState({ peopleCount: 0, eventsCount: 0 });
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [pRes, eRes] = await Promise.all([axios.get('/api/people/'), axios.get('/api/history/')]);
        setStats({ peopleCount: pRes.data.length, eventsCount: eRes.data.length });
        setEvents(eRes.data.slice(0, 10));
      } catch (err) {
        console.error('Dashboard fetch failed', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <LinearProgress color="primary" sx={{ mt: 4 }} />;

  return (
    <Grid container spacing={3}>
      {[
        { label: 'Enrolled People', value: stats.peopleCount, icon: <PeopleIcon color="primary" sx={{ fontSize: 40 }} />, color: 'rgba(144,202,249,0.1)' },
        { label: 'Recognition Events', value: stats.eventsCount, icon: <HistoryIcon color="secondary" sx={{ fontSize: 40 }} />, color: 'rgba(244,143,177,0.1)' },
      ].map((s) => (
        <Grid item xs={12} md={6} key={s.label}>
          <Paper className="glass-card" sx={{ p: 3, display: 'flex', alignItems: 'center' }}>
            <Box sx={{ mr: 3, p: 2, bgcolor: s.color, borderRadius: '12px' }}>{s.icon}</Box>
            <Box>
              <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 500 }}>{s.label}</Typography>
              <Typography variant="h4" sx={{ fontFamily: 'Outfit', fontWeight: 700, mt: 0.5 }}>{s.value}</Typography>
            </Box>
          </Paper>
        </Grid>
      ))}
      <Grid item xs={12}>
        <Paper className="glass-panel" sx={{ p: 3, borderRadius: '16px' }}>
          <Typography variant="h6" sx={{ fontFamily: 'Outfit', fontWeight: 600, mb: 3 }} className="text-glow">
            Recent Recognition Activity
          </Typography>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ borderBottom: '2px solid rgba(255,255,255,0.08)' }}>
                  {['Timestamp', 'Person', 'Source', 'Confidence', 'Status'].map((h) => (
                    <TableCell key={h} sx={{ fontWeight: 600, color: 'text.secondary' }}>{h}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {events.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                      No recognition events recorded yet.
                    </TableCell>
                  </TableRow>
                ) : events.map((ev) => (
                  <TableRow key={ev.id} sx={{ '&:last-child td': { border: 0 }, borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <TableCell>{new Date(ev.timestamp).toLocaleString()}</TableCell>
                    <TableCell><Typography sx={{ fontWeight: 500 }}>{ev.person_id ? `Person #${ev.person_id}` : 'Unknown'}</Typography></TableCell>
                    <TableCell><Chip label={ev.source_type} size="small" variant="outlined" /></TableCell>
                    <TableCell>{((ev.confidence || 0) * 100).toFixed(1)}%</TableCell>
                    <TableCell>
                      <Chip label={ev.person_id ? 'Matched' : 'Unmatched'} size="small" color={ev.person_id ? 'success' : 'warning'} sx={{ fontWeight: 500 }} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      </Grid>
    </Grid>
  );
};

// ── People Enrollment ──────────────────────────────────────────────────────
const PeopleView = () => {
  const [people, setPeople] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  // Enroll dialog
  const [openEnroll, setOpenEnroll] = useState(false);
  const [enrollName, setEnrollName] = useState('');
  const [enrollError, setEnrollError] = useState('');

  // Active person (for upload / camera dialogs)
  const [activePerson, setActivePerson] = useState<{ id: number; name: string } | null>(null);

  // File upload dialog
  const [openUploadDialog, setOpenUploadDialog] = useState(false);
  const [uploadFiles, setUploadFiles] = useState<FileList | null>(null);

  // Camera dialog
  const [openCameraDialog, setOpenCameraDialog] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const { snack, show, close } = useSnack();

  // ── fetch ──
  const fetchPeople = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/people/');
      setPeople(res.data);
    } catch {
      show('Failed to load people list.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchPeople(); }, [fetchPeople]);

  // ── enroll ──
  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnrollError('');
    if (!enrollName.trim()) return;
    try {
      const res = await axios.post('/api/people/', { name: enrollName.trim() });
      setPeople((prev) => [...prev, { ...res.data, image_count: 0, embedding_count: 0 }]);
      setEnrollName('');
      setOpenEnroll(false);
      show(`"${res.data.name}" enrolled successfully!`, 'success');
    } catch (err: any) {
      const msg = err.response?.data?.detail || 'Failed to enroll person.';
      setEnrollError(msg.toLowerCase().includes('already exists') ? 'A person with this name already exists.' : msg);
    }
  };

  // ── delete ──
  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Delete "${name}" and all their photos? This cannot be undone.`)) return;
    try {
      await axios.delete(`/api/people/${id}/`);
      fetchPeople();
      show(`"${name}" deleted.`, 'info');
    } catch {
      show('Failed to delete person.', 'error');
    }
  };

  // ── file upload ──
  const handleFileUpload = async () => {
    if (!activePerson || !uploadFiles || uploadFiles.length === 0) return;
    setUploading(true);
    const formData = new FormData();
    for (let i = 0; i < uploadFiles.length; i++) formData.append('files', uploadFiles[i]);
    try {
      await axios.post(`/api/people/${activePerson.id}/photos`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setOpenUploadDialog(false);
      setUploadFiles(null);
      fetchPeople();
      show(`Photo(s) uploaded for "${activePerson.name}".`, 'success');
    } catch (err: any) {
      const detail = err.response?.data?.detail || err.message || 'Upload failed.';
      show(`Upload failed: ${detail}`, 'error');
    } finally {
      setUploading(false);
    }
  };

  // ── camera helpers ──
  const startCamera = async () => {
    setCameraReady(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraReady(true);
      }
    } catch {
      show('Camera access denied or unavailable.', 'error');
      setOpenCameraDialog(false);
    }
  };

  const stopCamera = () => {
    setCameraReady(false);
    if (videoRef.current?.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach((t) => t.stop());
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    if (openCameraDialog) startCamera();
    else stopCamera();
    return stopCamera;
  }, [openCameraDialog]);

  const captureAndUpload = () => {
    if (!activePerson) { show('No person selected.', 'error'); return; }
    if (!cameraReady || !videoRef.current || !canvasRef.current) {
      show('Camera is not ready yet.', 'warning');
      return;
    }
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(async (blob) => {
      if (!blob) { show('Failed to capture image from camera.', 'error'); return; }
      const person = activePerson; // snapshot to avoid stale closure
      setUploading(true);
      const formData = new FormData();
      formData.append('files', blob, 'capture.jpg');
      try {
        await axios.post(`/api/people/${person.id}/photos`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        stopCamera();
        setOpenCameraDialog(false);
        fetchPeople();
        show(`Photo captured & uploaded for "${person.name}".`, 'success');
      } catch (err: any) {
        const detail = err.response?.data?.detail || err.message || 'Upload failed.';
        show(`Failed to upload photo: ${detail}`, 'error');
      } finally {
        setUploading(false);
      }
    }, 'image/jpeg', 0.92);
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Typography variant="h5" sx={{ fontFamily: 'Outfit', fontWeight: 700 }} className="text-glow">
          Person Catalog & Enrollment
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Tooltip title="Refresh list">
            <IconButton onClick={fetchPeople} sx={{ color: 'text.secondary' }}><RefreshIcon /></IconButton>
          </Tooltip>
          <Button variant="contained" startIcon={<PersonAddIcon />} onClick={() => { setEnrollError(''); setOpenEnroll(true); }}
            sx={{ borderRadius: '8px', fontWeight: 600 }}>
            Enroll New Person
          </Button>
        </Box>
      </Box>

      {loading && people.length === 0 ? (
        <LinearProgress color="primary" />
      ) : people.length === 0 ? (
        <Paper className="glass-panel" sx={{ p: 6, textAlign: 'center', color: 'text.secondary' }}>
          <FaceIcon sx={{ fontSize: 64, mb: 2, opacity: 0.3 }} />
          <Typography variant="h6" sx={{ mb: 1, color: '#fff' }}>No Registered People</Typography>
          <Typography variant="body2">Click "Enroll New Person" to get started, then upload face photos.</Typography>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          {people.map((person) => (
            <Grid item xs={12} sm={6} md={4} key={person.id}>
              <Card className="glass-card" sx={{ height: '100%', display: 'flex', flexDirection: 'column', borderRadius: '12px' }}>
                <CardContent sx={{ flexGrow: 1, position: 'relative' }}>
                  <Tooltip title="Delete person">
                    <IconButton onClick={() => handleDelete(person.id, person.name)}
                      sx={{ position: 'absolute', top: 8, right: 8, color: '#f48fb1' }}>
                      <DeleteIcon />
                    </IconButton>
                  </Tooltip>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1, pr: 4 }}>
                    <Avatar sx={{ bgcolor: 'primary.main', mr: 1.5, width: 36, height: 36, fontSize: '0.9rem', fontWeight: 700 }}>
                      {person.name[0].toUpperCase()}
                    </Avatar>
                    <Typography variant="h6" sx={{ fontFamily: 'Outfit', fontWeight: 600 }}>{person.name}</Typography>
                  </Box>
                  <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                    Registered: {person.created_at ? new Date(person.created_at).toLocaleDateString() : 'N/A'}
                  </Typography>
                  <Grid container spacing={1}>
                    <Grid item xs={6}>
                      <Chip label={`${person.image_count ?? 0} Photos`} size="small" color="primary" variant="outlined"
                        sx={{ width: '100%', justifyContent: 'center' }} />
                    </Grid>
                    <Grid item xs={6}>
                      <Chip
                        label={`${person.embedding_count ?? 0} Faces`}
                        size="small"
                        color={person.embedding_count > 0 ? 'success' : 'warning'}
                        variant="outlined"
                        sx={{ width: '100%', justifyContent: 'center' }}
                      />
                    </Grid>
                  </Grid>
                  {person.embedding_count === 0 && person.image_count > 0 && (
                    <Alert severity="warning" sx={{ mt: 2, py: 0.5, borderRadius: '8px', fontSize: '0.75rem' }}>
                      No face detected in uploaded photos.
                    </Alert>
                  )}
                </CardContent>
                <Divider sx={{ borderColor: 'rgba(255,255,255,0.08)' }} />
                <Box sx={{ p: 2, display: 'flex', gap: 1 }}>
                  <Tooltip title="Upload photo from file">
                    <Button
                      variant="outlined"
                      fullWidth
                      startIcon={<UploadIcon />}
                      onClick={() => { setActivePerson({ id: person.id, name: person.name }); setUploadFiles(null); setOpenUploadDialog(true); }}
                      sx={{ borderRadius: '8px', fontSize: '0.78rem' }}
                    >
                      Upload
                    </Button>
                  </Tooltip>
                  <Tooltip title="Capture photo with webcam">
                    <Button
                      variant="outlined"
                      fullWidth
                      startIcon={<PhotoCameraIcon />}
                      onClick={() => { setActivePerson({ id: person.id, name: person.name }); setOpenCameraDialog(true); }}
                      sx={{ borderRadius: '8px', fontSize: '0.78rem' }}
                    >
                      Camera
                    </Button>
                  </Tooltip>
                </Box>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* ── Enroll Dialog ── */}
      <Dialog open={openEnroll} onClose={() => setOpenEnroll(false)} PaperProps={{ className: 'glass-panel', sx: { borderRadius: '16px', minWidth: 360 } }}>
        <form onSubmit={handleEnroll}>
          <DialogTitle sx={{ fontFamily: 'Outfit', fontWeight: 600 }}>Enroll New Person</DialogTitle>
          <DialogContent>
            {enrollError && <Alert severity="error" sx={{ mb: 2, borderRadius: '8px' }}>{enrollError}</Alert>}
            <TextField
              autoFocus margin="dense" label="Full Name" type="text" fullWidth variant="outlined"
              value={enrollName} onChange={(e) => setEnrollName(e.target.value)} required
              helperText="This name will be shown when the person is recognised."
            />
          </DialogContent>
          <DialogActions sx={{ p: 3, gap: 1 }}>
            <Button onClick={() => setOpenEnroll(false)} color="inherit">Cancel</Button>
            <Button type="submit" variant="contained" disabled={!enrollName.trim()}>Enroll</Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* ── File Upload Dialog ── */}
      <Dialog open={openUploadDialog} onClose={() => { setOpenUploadDialog(false); setUploadFiles(null); }}
        PaperProps={{ className: 'glass-panel', sx: { borderRadius: '16px', minWidth: 420 } }}>
        <DialogTitle sx={{ fontFamily: 'Outfit', fontWeight: 600 }}>
          Upload Photos — {activePerson?.name}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
            Upload one or more clear, front-facing portrait photos. The system will automatically extract face embeddings for recognition.
          </Typography>
          <Button
            variant="outlined" component="label" fullWidth startIcon={<UploadIcon />}
            sx={{ py: 3, borderStyle: 'dashed', borderRadius: '8px', mb: 2 }}
          >
            {uploadFiles && uploadFiles.length > 0 ? `${uploadFiles.length} file(s) selected` : 'Click to Choose Photos'}
            <input type="file" hidden multiple accept="image/*" onChange={(e) => setUploadFiles(e.target.files)} />
          </Button>
          {uploadFiles && (
            <Box>
              {Array.from(uploadFiles).map((f, i) => (
                <Typography key={i} variant="caption" display="block" sx={{ color: 'text.secondary' }}>
                  • {f.name} ({(f.size / 1024).toFixed(0)} KB)
                </Typography>
              ))}
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3, gap: 1 }}>
          <Button onClick={() => { setOpenUploadDialog(false); setUploadFiles(null); }} color="inherit">Cancel</Button>
          <Button onClick={handleFileUpload} variant="contained"
            disabled={!uploadFiles || uploadFiles.length === 0 || uploading}
            startIcon={uploading ? <CircularProgress size={16} color="inherit" /> : <UploadIcon />}>
            {uploading ? 'Uploading…' : 'Upload'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Camera Dialog ── */}
      <Dialog open={openCameraDialog} onClose={() => { setOpenCameraDialog(false); setActivePerson(null); }}
        PaperProps={{ className: 'glass-panel', sx: { borderRadius: '16px' } }} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontFamily: 'Outfit', fontWeight: 600 }}>
          Capture Photo — {activePerson?.name}
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            {!cameraReady && (
              <Box sx={{ py: 4, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                <CircularProgress />
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>Starting camera…</Typography>
              </Box>
            )}
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              style={{ width: '100%', maxWidth: 520, borderRadius: '8px', display: cameraReady ? 'block' : 'none' }}
            />
            <canvas ref={canvasRef} style={{ display: 'none' }} />
            {cameraReady && (
              <Typography variant="caption" sx={{ color: 'text.secondary', mt: 1 }}>
                Position your face in the centre of the frame, then click Capture.
              </Typography>
            )}
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button onClick={() => { setOpenCameraDialog(false); setActivePerson(null); }} color="inherit">Cancel</Button>
          <Button
            onClick={captureAndUpload}
            variant="contained"
            disabled={!cameraReady || uploading}
            startIcon={uploading ? <CircularProgress size={16} color="inherit" /> : <PhotoCameraIcon />}
          >
            {uploading ? 'Uploading…' : 'Capture & Upload'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Global snackbar ── */}
      <Snackbar open={snack.open} autoHideDuration={4000} onClose={close} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert onClose={close} severity={snack.severity} sx={{ width: '100%', borderRadius: '8px' }}>
          {snack.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

// ── Face Search / Recognition ──────────────────────────────────────────────
const SearchView = () => {
  const [openCameraDialog, setOpenCameraDialog] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const startCamera = async () => {
    setCameraReady(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraReady(true);
      }
    } catch {
      show('Camera access denied or unavailable.', 'error');
    }
  };

  const stopCamera = () => {
    setCameraReady(false);
    if (videoRef.current?.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach((t) => t.stop());
      videoRef.current.srcObject = null;
    }
    setOpenCameraDialog(false);
  };

  const captureAndRecognize = () => {
    if (!cameraReady || !videoRef.current || !canvasRef.current) {
      show('Camera not ready.', 'warning');
      return;
    }
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(async (blob) => {
      if (!blob) { show('Failed to capture image.', 'error'); return; }
      const formData = new FormData();
      formData.append('file', blob, 'capture.jpg');
      try {
        setLoading(true);
        const res = await axios.post('/api/recognize/image', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setResults(res.data);
        show('Capture recognized.', 'success');
      } catch (err: any) {
        const detail = err.response?.data?.detail || err.message || 'Recognition failed.';
        show(detail, 'error');
      } finally {
        setLoading(false);
        stopCamera();
      }
    }, 'image/jpeg', 0.92);
  };

  // Manage camera lifecycle
  useEffect(() => {
    if (openCameraDialog) startCamera();
    else stopCamera();
    return stopCamera;
  }, [openCameraDialog]);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any[] | null>(null);
  const [serviceUnavailable, setServiceUnavailable] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const { snack, show, close } = useSnack();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(URL.createObjectURL(file));
      setResults(null);
      setServiceUnavailable(false);
    }
  };

  const handleRecognize = async () => {
    if (!selectedFile) return;
    setLoading(true);
    setResults(null);
    const formData = new FormData();
    formData.append('file', selectedFile);
    try {
      const res = await axios.post('/api/recognize/image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResults(res.data);
    } catch (err: any) {
      const detail = err.response?.data?.detail || err.message || 'Recognition failed.';
      show(detail, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Draw bounding boxes on the preview image after results arrive
  useEffect(() => {
    if (!results || !overlayCanvasRef.current || !imgRef.current) return;
    const img = imgRef.current;
    const canvas = overlayCanvasRef.current;

    const draw = () => {
      const { naturalWidth: nw, naturalHeight: nh, width: dw, height: dh } = img;
      if (!nw || !nh) return;
      const scaleX = dw / nw;
      const scaleY = dh / nh;
      canvas.width = dw;
      canvas.height = dh;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, dw, dh);
      ctx.lineWidth = 2.5;
      ctx.font = 'bold 13px Inter, sans-serif';
      results.forEach((r) => {
        if (!r.bbox || r.bbox.length < 4) return;
        const [x1, y1, x2, y2] = r.bbox;
        const rx1 = x1 * scaleX, ry1 = y1 * scaleY, rw = (x2 - x1) * scaleX, rh = (y2 - y1) * scaleY;
        const matched = !!r.name;
        ctx.strokeStyle = matched ? '#81c784' : '#f48fb1';
        ctx.strokeRect(rx1, ry1, rw, rh);
        const label = matched ? `${r.name} (${(r.confidence * 100).toFixed(0)}%)` : `Unknown (${(r.confidence * 100).toFixed(0)}%)`;
        const tw = ctx.measureText(label).width;
        ctx.fillStyle = matched ? 'rgba(129,199,132,0.85)' : 'rgba(244,143,177,0.85)';
        ctx.fillRect(rx1, ry1 - 22, tw + 10, 22);
        ctx.fillStyle = '#000';
        ctx.fillText(label, rx1 + 5, ry1 - 5);
      });
    };

    if (img.complete) draw();
    else img.onload = draw;
  }, [results]);

  return (
    <Box>
      <Typography variant="h5" sx={{ fontFamily: 'Outfit', fontWeight: 700, mb: 4 }} className="text-glow">
        Face Identification — Static Image
      </Typography>
      <Grid container spacing={3}>
        {/* Upload panel */}
        <Grid item xs={12} md={6}>
          <Paper className="glass-panel" sx={{ p: 3, borderRadius: '16px' }}>
            <Typography variant="h6" sx={{ fontFamily: 'Outfit', fontWeight: 600, mb: 3 }} className="text-glow">
              Upload or Capture Image
            </Typography>
            <Box sx={{ position: 'relative', width: '100%', mb: 3, borderRadius: '8px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.08)', bgcolor: '#000', minHeight: 280, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {previewUrl ? (
                <>
                  <img
                    ref={imgRef}
                    src={previewUrl}
                    alt="Preview"
                    style={{ width: '100%', display: 'block', maxHeight: 400, objectFit: 'contain' }}
                  />
                  <canvas
                    ref={overlayCanvasRef}
                    style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
                  />
                </>
              ) : (
                <Box sx={{ textAlign: 'center', color: 'text.secondary' }}>
                  <SearchIcon sx={{ fontSize: 64, opacity: 0.3, mb: 1 }} />
                  <Typography variant="body2">No image selected</Typography>
                </Box>
              )}
            </Box>

            <Box sx={{ width: '100%', display: 'flex', gap: 2 }}>
              <AnimatedButton variant="outlined" component="label" fullWidth sx={{ borderRadius: '8px', py: 1.5 }}>
                <UploadIcon sx={{ mr: 1 }} /> Choose Photo
                <input type="file" hidden accept="image/*" onChange={handleFileChange} />
              </AnimatedButton>
              <AnimatedButton
                variant="outlined"
                fullWidth
                onClick={() => setOpenCameraDialog(true)}
                sx={{ borderRadius: '8px', py: 1.5 }}
              >
                <CameraIcon sx={{ mr: 1 }} /> Capture Photo
              </AnimatedButton>
              <AnimatedButton
                variant="contained" fullWidth onClick={handleRecognize}
                disabled={!selectedFile || loading}
                sx={{ borderRadius: '8px', py: 1.5 }}
              >
                {loading ? <><CircularProgress size={18} color="inherit" sx={{ mr: 1 }} />Searching…</> : 'Identify Faces'}
              </AnimatedButton>
            </Box>
          </Paper>
        </Grid>

        {/* Results panel */}
        <Grid item xs={12} md={6}>
          <Paper className="glass-panel" sx={{ p: 3, borderRadius: '16px', height: '100%' }}>
            <Typography variant="h6" sx={{ fontFamily: 'Outfit', fontWeight: 600, mb: 3 }} className="text-glow">
              Recognition Results
            </Typography>
            {!results ? (
              <Box sx={{ py: 8, textAlign: 'center', color: 'text.secondary' }}>
                <FaceIcon sx={{ fontSize: 56, opacity: 0.2, mb: 2 }} />
                <Typography variant="body2">Upload a photo and click "Identify Faces" to see results.</Typography>
              </Box>
            ) : results.length === 0 ? (
              <Alert severity="warning" sx={{ borderRadius: '8px' }}>
                No faces detected in this image, or no people are enrolled yet.
              </Alert>
            ) : (
              <Box>
                <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                  {results.length} face{results.length !== 1 ? 's' : ''} detected
                </Typography>
                {results.map((res, i) => {
                  const matched = !!res.name;
                  return (
                    <Paper key={i} className="glass-card" sx={{ p: 2, mb: 2, borderRadius: '12px', border: `1px solid ${matched ? 'rgba(129,199,132,0.3)' : 'rgba(244,143,177,0.3)'}` }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Avatar sx={{ bgcolor: matched ? 'rgba(129,199,132,0.15)' : 'rgba(244,143,177,0.15)', width: 40, height: 40 }}>
                            <FaceIcon sx={{ color: matched ? '#81c784' : '#f48fb1' }} />
                          </Avatar>
                          <Box>
                            <Typography sx={{ fontWeight: 700, color: matched ? '#81c784' : '#f48fb1' }}>
                              {res.name || 'Unknown Person'}
                            </Typography>
                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                              {res.bbox?.length >= 4 ? `Face at [${res.bbox.map((v: number) => Math.round(v)).join(', ')}]` : 'Position unavailable'}
                            </Typography>
                          </Box>
                        </Box>
                        <Chip
                          label={`${(res.confidence * 100).toFixed(1)}%`}
                          size="small"
                          color={res.confidence > 0.6 ? 'success' : res.confidence > 0.4 ? 'warning' : 'error'}
                          sx={{ fontWeight: 700, minWidth: 64 }}
                        />
                      </Box>
                    </Paper>
                  );
                })}
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* Camera Dialog - correctly placed outside the Grid */}
      <Dialog
        open={openCameraDialog}
        onClose={() => setOpenCameraDialog(false)}
        PaperProps={{ className: 'glass-panel', sx: { borderRadius: '16px' } }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ fontFamily: 'Outfit', fontWeight: 600 }}>
          Capture Photo
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            {!cameraReady && (
              <Box sx={{ py: 4, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                <CircularProgress />
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>Starting camera…</Typography>
              </Box>
            )}
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              style={{ width: '100%', maxWidth: 520, borderRadius: '8px', display: cameraReady ? 'block' : 'none' }}
            />
            <canvas ref={canvasRef} style={{ display: 'none' }} />
            {cameraReady && (
              <Typography variant="caption" sx={{ color: 'text.secondary', mt: 1 }}>
                Position your face and click Capture.
              </Typography>
            )}
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button onClick={() => setOpenCameraDialog(false)} color="inherit">Cancel</Button>
          <Button
            onClick={captureAndRecognize}
            variant="contained"
            disabled={!cameraReady || loading}
            startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <CameraIcon />}
          >
            {loading ? 'Recognizing…' : 'Capture & Recognize'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={snack.open} autoHideDuration={4000} onClose={close} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert onClose={close} severity={snack.severity} sx={{ width: '100%', borderRadius: '8px' }}>{snack.message}</Alert>
      </Snackbar>
    </Box>
  );
};

// ── Live Camera ────────────────────────────────────────────────────────────
const LiveView = () => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [active, setActive] = useState(false);
  const [detectedFaces, setDetectedFaces] = useState<any[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const animRef = useRef<number | null>(null);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play(); }
      setActive(true);
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/api/recognize/ws/live`);
      wsRef.current = ws;
      ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.results) setDetectedFaces(d.results); };
      ws.onerror = console.error;
    } catch {
      alert('Camera access denied or unavailable.');
    }
  };

  const stopCamera = () => {
    if (videoRef.current?.srcObject) { (videoRef.current.srcObject as MediaStream).getTracks().forEach((t) => t.stop()); videoRef.current.srcObject = null; }
    wsRef.current?.close();
    if (animRef.current) cancelAnimationFrame(animRef.current);
    setActive(false);
    setDetectedFaces([]);
  };

  // Frame sender
  useEffect(() => {
    if (!active) return;
    const send = () => {
      if (videoRef.current && canvasRef.current && wsRef.current?.readyState === WebSocket.OPEN) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) { ctx.drawImage(videoRef.current, 0, 0, 640, 480); wsRef.current.send(canvasRef.current.toDataURL('image/jpeg', 0.5).split(',')[1]); }
      }
      animRef.current = requestAnimationFrame(send);
    };
    animRef.current = requestAnimationFrame(send);
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, [active]);

  // Overlay drawing
  useEffect(() => {
    if (!overlayCanvasRef.current) return;
    const canvas = overlayCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 640, 480);
    ctx.lineWidth = 3;
    ctx.font = 'bold 14px Inter, sans-serif';
    detectedFaces.forEach((face) => {
      if (!face.bbox || face.bbox.length < 4) return;
      const [x1, y1, x2, y2] = face.bbox;
      const matched = !!face.name;
      ctx.strokeStyle = matched ? '#81c784' : '#f48fb1';
      ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
      const label = `${face.name || 'Unknown'} ${(face.confidence * 100).toFixed(0)}%`;
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = matched ? 'rgba(129,199,132,0.85)' : 'rgba(244,143,177,0.85)';
      ctx.fillRect(x1, y1 - 24, tw + 10, 24);
      ctx.fillStyle = '#000';
      ctx.fillText(label, x1 + 5, y1 - 6);
    });
  }, [detectedFaces]);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <Typography variant="h5" sx={{ fontFamily: 'Outfit', fontWeight: 700, mb: 4 }} className="text-glow">
        Live Stream Face Tracking
      </Typography>
      <Paper className="glass-panel" sx={{ p: 3, borderRadius: '16px', display: 'flex', flexDirection: 'column', alignItems: 'center', maxWidth: 700, width: '100%' }}>
        <Box sx={{ position: 'relative', width: 640, height: 480, bgcolor: '#000', borderRadius: '12px', overflow: 'hidden', mb: 3 }}>
          <video ref={videoRef} width={640} height={480} style={{ position: 'absolute', top: 0, left: 0 }} muted />
          <canvas ref={overlayCanvasRef} width={640} height={480} style={{ position: 'absolute', top: 0, left: 0 }} />
          <canvas ref={canvasRef} width={640} height={480} style={{ display: 'none' }} />
          {!active && (
            <Box sx={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', bgcolor: 'rgba(0,0,0,0.7)' }}>
              <CameraIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>Camera offline</Typography>
            </Box>
          )}
        </Box>

        {active && detectedFaces.length > 0 && (
          <Box sx={{ width: '100%', mb: 2 }}>
            {detectedFaces.map((face, i) => (
              <Chip key={i} icon={<FaceIcon />}
                label={face.name ? `${face.name} — ${(face.confidence * 100).toFixed(0)}%` : 'Unknown face'}
                color={face.name ? 'success' : 'warning'} sx={{ mr: 1, mb: 1, fontWeight: 600 }} />
            ))}
          </Box>
        )}

        <Box sx={{ display: 'flex', gap: 2, width: '100%' }}>
          {!active ? (
            <Button variant="contained" fullWidth startIcon={<CameraIcon />} onClick={startCamera} sx={{ borderRadius: '8px', py: 1.5 }}>
              Start Camera & Tracking
            </Button>
          ) : (
            <Button variant="contained" color="error" fullWidth onClick={stopCamera} sx={{ borderRadius: '8px', py: 1.5 }}>
              Stop Camera
            </Button>
          )}
        </Box>
      </Paper>
    </Box>
  );
};

// ── App root ───────────────────────────────────────────────────────────────
export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <div className="glass-background" style={{ minHeight: '100vh' }}>
        <CssBaseline />
        <AuthProvider>
          <Router>
            <Routes>
              <Route path="/signup" element={<SignupView />} />
              <Route path="/login" element={<LoginView />} />
              <Route path="/" element={<ProtectedRoute><DashboardLayout><DashboardView /></DashboardLayout></ProtectedRoute>} />
              <Route path="/people" element={<ProtectedRoute><DashboardLayout><PeopleView /></DashboardLayout></ProtectedRoute>} />
              <Route path="/search" element={<ProtectedRoute><DashboardLayout><SearchView /></DashboardLayout></ProtectedRoute>} />
              <Route path="/live" element={<ProtectedRoute><DashboardLayout><LiveView /></DashboardLayout></ProtectedRoute>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Router>
        </AuthProvider>
      </div>
    </ThemeProvider>
  );
}
