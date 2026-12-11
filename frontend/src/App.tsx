import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate, Link } from 'react-router-dom';
import { User, UserRole } from './types';
import { storage } from './utils/storage';
import { LogIn, UserPlus, ShieldCheck, HeartPulse, Building2 } from 'lucide-react';
import SupermarketPortal from './portals/SupermarketPortal';
import NGOPortal from './portals/NGOPortal';
import AdminPortal from './portals/AdminPortal';
import LandingPage from './pages/LandingPage';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(storage.getCurrentUser());

  useEffect(() => {
    // Initial data load/sync
    storage.getUsers();
    storage.getInventory();
  }, []);

  return (
    <Routes>
      <Route path="/login" element={<LoginPage onLogin={setCurrentUser} />} />
      <Route path="/register" element={<RegisterPage />} />
      
      {/* Protected Routes placeholder - I will implement the portals later */}
      <Route 
        path="/supermarket/*" 
        element={
          currentUser?.role === 'supermarket' 
            ? <SupermarketPortal user={currentUser} onLogout={() => setCurrentUser(null)} /> 
            : <Navigate to="/login" />
        } 
      />
      
      <Route 
        path="/ngo/*" 
        element={
          currentUser?.role === 'ngo' 
            ? <NGOPortal user={currentUser} onLogout={() => setCurrentUser(null)} /> 
            : <Navigate to="/login" />
        } 
      />
      
      <Route 
        path="/admin/*" 
        element={
          currentUser?.role === 'admin' 
            ? <AdminPortal user={currentUser} onLogout={() => setCurrentUser(null)} /> 
            : <Navigate to="/login" />
        } 
      />

      <Route path="/" element={currentUser ? <Navigate to={`/${currentUser.role}`} /> : <LandingPage />} />
    </Routes>
  );
}

// Separate components for better organization (to be filled further)

function LoginPage({ onLogin }: { onLogin: (user: User) => void }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [role, setRole] = useState<UserRole>('supermarket');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const users = storage.getUsers();
    const user = users.find(u => u.email === email && u.password === password && u.role === role);
    
    if (user) {
      storage.setCurrentUser(user);
      onLogin(user);
      navigate(`/${user.role}`);
    } else {
      setError('Invalid credentials or role selection');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F9FAFB] px-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-100">
        <div className="bg-[#10B981] p-8 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-2xl mb-4 shadow-lg">
            <HeartPulse className="w-10 h-10 text-[#10B981]" />
          </div>
          <h1 className="text-3xl font-bold text-white">FoodBridge</h1>
          <p className="text-emerald-50 mt-1 opacity-90">Reducing waste, feeding hope</p>
        </div>

        <div className="p-8">
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="flex bg-slate-100 p-1 rounded-xl">
              {(['supermarket', 'ngo', 'admin'] as UserRole[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${
                    role === r ? 'bg-white text-[#10B981] shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {r.charAt(0).toUpperCase() + r.slice(1)}
                </button>
              ))}
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-100 text-red-600 text-sm rounded-lg">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#10B981] focus:border-transparent outline-none transition-all"
                placeholder="name@organization.com"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#10B981] focus:border-transparent outline-none transition-all"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              className="w-full py-4 bg-[#10B981] hover:bg-emerald-600 text-white font-bold rounded-xl shadow-lg shadow-emerald-200 transition-all flex items-center justify-center gap-2"
            >
              <LogIn className="w-5 h-5" />
              Sign In
            </button>
          </form>

          <p className="mt-8 text-center text-slate-500 text-sm">
            Don't have an account?{' '}
            <Link to="/register" className="text-[#10B981] font-bold hover:underline">
              Create one now
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

function RegisterPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    org_name: '',
    role: 'supermarket' as UserRole,
    address: '',
    contact: ''
  });
  const [error, setError] = useState('');

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    const users = storage.getUsers();
    
    if (users.find(u => u.email === formData.email)) {
      setError('Email already registered');
      return;
    }

    const newUser: User = {
      id: Date.now(),
      ...formData,
      is_verified: formData.role === 'admin' ? true : false,
      latitude: 21.1466, // Default Nagpur coords
      longitude: 79.0810,
      is_active: true
    };

    const updatedUsers = [...users, newUser];
    storage.saveUsers(updatedUsers);
    
    // Add admin notification
    storage.addNotification({
      user_id: 7, // Admin ID
      message: `New ${formData.role} registration: ${formData.org_name}`,
      type: 'info'
    });

    navigate('/login');
  };

  return (
    <div className="min-h-screen py-12 flex items-center justify-center bg-[#F9FAFB] px-4">
      <div className="max-w-2xl w-full bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-100">
        <div className="bg-[#10B981] p-8 text-center">
          <h1 className="text-3xl font-bold text-white">Join FoodBridge</h1>
          <p className="text-emerald-50 mt-1 opacity-90">Start saving food and making an impact</p>
        </div>

        <div className="p-8">
          <form onSubmit={handleRegister} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="col-span-full flex bg-slate-100 p-1 rounded-xl">
              {(['supermarket', 'ngo'] as UserRole[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setFormData({ ...formData, role: r })}
                  className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${
                    formData.role === r ? 'bg-white text-[#10B981] shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {r.charAt(0).toUpperCase() + r.slice(1)} Builder
                </button>
              ))}
            </div>

            {error && (
              <div className="col-span-full p-3 bg-red-50 border border-red-100 text-red-600 text-sm rounded-lg">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Organization Name</label>
              <input
                required
                value={formData.org_name}
                onChange={(e) => setFormData({ ...formData, org_name: e.target.value })}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#10B981] outline-none"
                placeholder="e.g. Nagpur Bakers"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Email Address</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#10B981] outline-none"
                placeholder="email@org.com"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Contact Number</label>
              <input
                required
                value={formData.contact}
                onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#10B981] outline-none"
                placeholder="10 digit mobile"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Password</label>
              <input
                type="password"
                required
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#10B981] outline-none"
                placeholder="••••••••"
              />
            </div>

            <div className="col-span-full space-y-2">
              <label className="text-sm font-semibold text-slate-700">Full Address</label>
              <textarea
                required
                rows={3}
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#10B981] outline-none resize-none"
                placeholder="Street address, City, Pincode"
              />
            </div>

            <button
              type="submit"
              className="col-span-full py-4 bg-[#10B981] hover:bg-emerald-600 text-white font-bold rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
            >
              <UserPlus className="w-5 h-5" />
              Create Account
            </button>
          </form>

          <p className="mt-8 text-center text-slate-500 text-sm">
            Already have an account?{' '}
            <Link to="/login" className="text-[#10B981] font-bold hover:underline">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
