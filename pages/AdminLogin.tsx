import React, { useState } from 'react';
import { useParking } from '../context/ParkingContext';
import { useNavigate } from 'react-router-dom';
import Logo from '../components/Logo';
import { Lock, User } from 'lucide-react';

const AdminLogin: React.FC = () => {
  const { loginAdmin, addNotification } = useParking();
  const navigate = useNavigate();
  
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleCredentialsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (username === 'iyyanar' && password === 'beta@2004') {
      loginAdmin();
      addNotification('success', 'Login Successful');
      navigate('/admin');
    } else {
      addNotification('error', 'Invalid Credentials');
    }
  };

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md border border-slate-100">
        <div className="mb-8 flex justify-center">
          <Logo size="lg" />
        </div>

        <form onSubmit={handleCredentialsSubmit} className="space-y-6">
          <h2 className="text-xl font-bold text-center text-slate-800">Admin Login</h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Admin ID</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  placeholder="Enter ID"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  placeholder="Enter Password"
                  required
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-blue-600/20"
          >
            Login
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdminLogin;