import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../ui/button';
import { 
  LayoutDashboard, 
  Users, 
  Car, 
  AlertTriangle, 
  Ticket, 
  LogOut,
  UserCog,
  Camera,
  FileText
} from 'lucide-react';

const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const menuItems = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/violators', label: 'Violators', icon: Users },
    { path: '/vehicles', label: 'Vehicles', icon: Car },
    { path: '/violations', label: 'Violations', icon: AlertTriangle },
    { path: '/tickets', label: 'Tickets', icon: Ticket },
    { path: '/attendance', label: 'Attendance', icon: Camera },
    { path: '/reports', label: 'Reports', icon: FileText },
  ];

  // Add Users menu only for admin
  if (user?.role === 'admin') {
    menuItems.push({ path: '/users', label: 'Users', icon: UserCog });
  }

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-white shadow-lg">
        <div className="p-6">
          <h1 className="text-xl font-bold text-blue-600">TEMU System</h1>
          <p className="text-sm text-gray-500 mt-1">El Salvador City</p>
        </div>
        
        <nav className="mt-6">
          {menuItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className="flex items-center px-6 py-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-colors"
            >
              <item.icon className="w-5 h-5 mr-3" />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
        
        <div className="absolute bottom-0 w-64 p-6 border-t">
          <div className="mb-3">
            <p className="text-sm font-medium">{user?.firstname} {user?.lastname}</p>
            <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
          </div>
          <Button onClick={handleLogout} variant="outline" className="w-full">
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </aside>
      
      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <div className="p-8">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;