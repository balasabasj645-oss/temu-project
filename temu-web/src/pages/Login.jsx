import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { AlertCircle, UserCog, UserCheck, Smartphone } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    const result = await login(email, password);
    
    if (result.success) {
      navigate('/');
    } else {
      setError(result.error);
    }
    setLoading(false);
  };

  const fillDemoCredentials = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  const demoAccounts = [
    {
      role: 'Admin',
      email: 'admin@temu.gov.ph',
      password: 'password123',
      icon: UserCog,
      description: 'Full access to all features',
      bgColor: 'bg-red-50',
      borderColor: 'border-red-200',
      hoverColor: 'hover:bg-red-100',
      textColor: 'text-red-700',
    },
    {
      role: 'Staff',
      email: 'staff.john@temu.gov.ph',
      password: 'password123',
      icon: UserCheck,
      description: 'View-only access',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
      hoverColor: 'hover:bg-blue-100',
      textColor: 'text-blue-700',
    },
    {
      role: 'Enforcer',
      email: 'enforcer.ricardo@temu.gov.ph',
      password: 'password123',
      icon: Smartphone,
      description: 'Mobile-only access (will be denied)',
      bgColor: 'bg-green-50',
      borderColor: 'border-green-200',
      hoverColor: 'hover:bg-green-100',
      textColor: 'text-green-700',
    },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-gray-100 p-4">
      <div className="w-full max-w-md">
        {/* Main Login Card */}
        <Card className="shadow-xl">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mb-4">
              <span className="text-2xl font-bold text-white">TEMU</span>
            </div>
            <CardTitle className="text-2xl">Traffic Violation System</CardTitle>
            <p className="text-sm text-gray-500 mt-1">Traffic Enforcement and Management Unit</p>
            <p className="text-xs text-gray-400">El Salvador City</p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-md flex items-center gap-2 text-sm border border-red-200">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              
              <div>
                <label className="text-sm font-medium mb-1 block text-gray-700">Email Address</label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@temu.gov.ph"
                  required
                  className="w-full"
                  autoComplete="email"
                />
              </div>
              
              <div>
                <label className="text-sm font-medium mb-1 block text-gray-700">Password</label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full"
                  autoComplete="current-password"
                />
              </div>
              
              <Button 
                type="submit" 
                className="w-full bg-blue-600 hover:bg-blue-700" 
                disabled={loading}
              >
                {loading ? 'Logging in...' : 'Sign In'}
              </Button>
            </form>

            {/* Divider */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">Demo Accounts</span>
              </div>
            </div>

            {/* Demo Accounts */}
            <div className="space-y-3">
              {demoAccounts.map((demo) => (
                <button
                  key={demo.role}
                  type="button"
                  onClick={() => fillDemoCredentials(demo.email, demo.password)}
                  className={`w-full p-4 rounded-lg border-2 ${demo.borderColor} ${demo.bgColor} ${demo.hoverColor} transition-all duration-200 text-left group`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg ${demo.bgColor} ${demo.textColor}`}>
                      <demo.icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <h3 className={`font-semibold ${demo.textColor}`}>{demo.role}</h3>
                        <span className="text-xs text-gray-400 group-hover:text-gray-600">Click to use →</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">{demo.description}</p>
                      <div className="mt-2 text-xs font-mono text-gray-600">
                        {demo.email}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* Info Note */}
            <div className="mt-6 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
              <p className="text-xs text-yellow-700 text-center">
                ⚠️ <strong>Note:</strong> Enforcer accounts cannot access the web system. 
                They are intended for the mobile app only.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center mt-6">
          <p className="text-xs text-gray-500">
            &copy; {new Date().getFullYear()} TEMU - Traffic Enforcement and Management Unit
          </p>
          <p className="text-xs text-gray-400 mt-1">
            El Salvador City, Philippines
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;