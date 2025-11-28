import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ParkingProvider, useParking } from './context/ParkingContext';
import UserDashboard from './pages/UserDashboard';
import AdminDashboard from './pages/AdminDashboard';
import AdminLogin from './pages/AdminLogin';
import Navbar from './components/Navbar';
import Toaster from './components/Toaster';
import Logo from './components/Logo';
import { User, Shield } from 'lucide-react';

const AppContent: React.FC = () => {
  const { userRole, setUserRole, isAdminLoggedIn } = useParking();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulate Splash Screen
    const timer = setTimeout(() => setLoading(false), 2500);
    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-slate-50 overflow-hidden relative">
        <div className="absolute top-1/3 mb-12 animate-fadeIn">
          <Logo size="lg" />
        </div>
        
        {/* Car Animation Container */}
        <div className="absolute bottom-1/3 w-full animate-drive">
          <div className="relative w-32 h-20 mx-auto">
            {/* Wind/Motion Lines */}
            <div className="absolute top-2 -right-12 space-y-2 opacity-0 animate-wind">
              <div className="w-8 h-1 bg-blue-200 rounded-full"></div>
              <div className="w-12 h-1 bg-blue-200 rounded-full ml-4"></div>
            </div>
            
            {/* Car SVG */}
            <svg viewBox="0 0 200 120" className="w-32 h-20 drop-shadow-md">
              <g className="animate-bounce">
                {/* Car Body */}
                <path d="M20,60 L180,60 L170,90 L30,90 Z" fill="#3b82f6" /> {/* Chassis */}
                <path d="M35,60 L60,25 L140,25 L165,60 Z" fill="#60a5fa" /> {/* Cabin */}
                <path d="M40,60 L160,60 L160,50 Q160,25 135,25 L65,25 Q40,25 40,50 Z" fill="#eff6ff" opacity="0.5" /> {/* Window Reflection */}
                <rect x="25" y="65" width="10" height="5" fill="#fcd34d" rx="2" /> {/* Headlight */}
                <rect x="165" y="65" width="5" height="5" fill="#ef4444" rx="1" /> {/* Taillight */}
                
                {/* Wheels */}
                <g className="animate-spin-wheel" style={{ transformBox: 'fill-box' }}>
                  <circle cx="50" cy="90" r="16" fill="#1e293b" />
                  <circle cx="50" cy="90" r="8" fill="#94a3b8" />
                  <rect x="48" y="78" width="4" height="24" fill="#cbd5e1" rx="1" />
                  <rect x="38" y="88" width="24" height="4" fill="#cbd5e1" rx="1" />
                </g>
                <g className="animate-spin-wheel" style={{ transformBox: 'fill-box' }}>
                  <circle cx="150" cy="90" r="16" fill="#1e293b" />
                  <circle cx="150" cy="90" r="8" fill="#94a3b8" />
                  <rect x="148" y="78" width="4" height="24" fill="#cbd5e1" rx="1" />
                  <rect x="138" y="88" width="24" height="4" fill="#cbd5e1" rx="1" />
                </g>
              </g>
            </svg>
            
            {/* Shadow */}
            <div className="absolute -bottom-2 left-4 w-24 h-3 bg-black rounded-[100%] blur-sm animate-shadow"></div>
          </div>
        </div>
        
        <div className="absolute bottom-8 text-slate-400 text-sm font-medium tracking-widest animate-pulse">
          STARTING ENGINE...
        </div>
      </div>
    );
  }

  // Role Selection Screen
  if (!userRole) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="mb-12 animate-slideDown">
          <Logo size="lg" />
        </div>
        
        <h2 className="text-2xl font-bold text-slate-800 mb-8">Who are you?</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-2xl animate-scaleUp">
          <button
            onClick={() => setUserRole('admin')}
            className="group flex flex-col items-center p-8 bg-white rounded-2xl shadow-lg border border-slate-100 hover:border-blue-500 hover:shadow-xl transition-all duration-300"
          >
            <div className="p-4 bg-blue-50 rounded-full mb-4 group-hover:scale-110 transition-transform">
              <Shield className="w-10 h-10 text-blue-600" />
            </div>
            <h3 className="text-xl font-bold text-slate-800">Admin</h3>
            <p className="text-slate-500 mt-2 text-center">Manage slots, view reports, and monitor security.</p>
          </button>

          <button
            onClick={() => setUserRole('customer')}
            className="group flex flex-col items-center p-8 bg-white rounded-2xl shadow-lg border border-slate-100 hover:border-green-500 hover:shadow-xl transition-all duration-300"
          >
            <div className="p-4 bg-green-50 rounded-full mb-4 group-hover:scale-110 transition-transform">
              <User className="w-10 h-10 text-green-600" />
            </div>
            <h3 className="text-xl font-bold text-slate-800">Customer</h3>
            <p className="text-slate-500 mt-2 text-center">Find parking, book slots, and report issues.</p>
          </button>
        </div>
      </div>
    );
  }

  return (
    <HashRouter>
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <main className="flex-grow container mx-auto px-4 py-6 max-w-5xl">
          <Routes>
            <Route path="/" element={
              userRole === 'admin' ? <Navigate to="/login" /> : <UserDashboard />
            } />
            <Route path="/login" element={
              userRole === 'admin' ? (isAdminLoggedIn ? <Navigate to="/admin" /> : <AdminLogin />) : <Navigate to="/" />
            } />
            <Route path="/admin" element={
              userRole === 'admin' && isAdminLoggedIn ? <AdminDashboard /> : <Navigate to="/login" />
            } />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <Toaster />
      </div>
    </HashRouter>
  );
};

const App: React.FC = () => {
  return (
    <ParkingProvider>
      <AppContent />
    </ParkingProvider>
  );
};

export default App;