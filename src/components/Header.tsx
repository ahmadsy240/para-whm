import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Menu,
  X,
  Package,
  Users,
  Truck,
  BarChart3,
  Building2,
  UserCheck,
  LogOut,
  User as UserIcon,
  MapPin,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

type UserRole = 'admin' | 'supervisor' | 'pharmacy' | 'representative' | 'delivery' | 'warehouse_manager';

interface NavigationItem {
  name: string;
  href: string;
  icon: LucideIcon;
  allowedRoles?: UserRole[];
}

const Header: React.FC = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();
  const { user, userRole, signOut } = useAuth();

  const navigation: NavigationItem[] = [
    {
      name: 'Dashboard',
      href: '/',
      icon: BarChart3,
      allowedRoles: ['admin'],
    },
    {
      name: 'Warehouses',
      href: '/warehouses',
      icon: Building2,
      allowedRoles: ['admin', 'warehouse_manager', 'supervisor'],
    },
    {
      name: 'Pharmacy ',
      href: '/pharmacy',
      icon: Package,
      allowedRoles: ['admin', 'pharmacy', 'representative'],
    },
    {
      name: 'Delivery',
      href: '/delivery',
      icon: Truck,
      allowedRoles: ['admin', 'delivery', 'supervisor'],
    },
    {
      name: 'Representatives',
      href: '/representatives',
      icon: UserCheck,
      allowedRoles: ['admin', 'representative', 'supervisor'],
    },
    {
      name: 'GPS ',
      href: '/gps-tracking',
      icon: MapPin,
      allowedRoles: ['admin', 'supervisor'],
    },
    {
      name: 'Admin ',
      href: '/admin',
      icon: Users,
      allowedRoles: ['admin'],
    },
  ];

  const isActive = (path: string) => location.pathname === path;
  const canAccess = (item: NavigationItem) => {
    if (!item.allowedRoles) return true;
    if (!userRole) return false;
    return item.allowedRoles.includes(userRole);
  };

  return (
    <header className="bg-white shadow-lg border-b border-green-100">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-blue-600 rounded-lg flex items-center justify-center">
                <Package className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-green-600 to-blue-600 bg-clip-text text-transparent">
                Para-CareWMS
              </span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-1">
            {navigation.filter(canAccess).map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`flex items-center space-x-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive(item.href)
                      ? 'bg-green-50 text-green-700 border border-green-200'
                      : 'text-gray-600 hover:text-green-600 hover:bg-green-50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
            
            {/* User Menu */}
            {user ? (
              <div className="flex items-center space-x-3 mr-4 pr-4 border-r border-gray-200">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                    <UserIcon className="w-4 h-4 text-green-600" />
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">{user.email}</p>
                    {userRole && (
                      <p className="text-xs text-gray-600">{userRole}</p>
                    )}
                  </div>
                </div>
                <button
                  onClick={signOut}
                  className="flex items-center space-x-1 px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>خروج</span>
                </button>
              </div>
            ) : (
              <Link
                to="/auth"
                className="mr-4 bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
              >
                تسجيل الدخول
              </Link>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="text-gray-600 hover:text-green-600 p-2"
              aria-label="Toggle menu"
            >
              {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="md:hidden py-4 border-t border-gray-200">
            <div className="space-y-1">
              {navigation.filter(canAccess).map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    onClick={() => setIsMenuOpen(false)}
                    className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isActive(item.href)
                        ? 'bg-green-50 text-green-700 border border-green-200'
                        : 'text-gray-600 hover:text-green-600 hover:bg-green-50'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
              
              {/* Mobile User Menu */}
              {user ? (
                <div className="border-t border-gray-200 pt-4 mt-4">
                  <div className="flex items-center space-x-2 px-3 py-2 mb-2">
                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                      <UserIcon className="w-4 h-4 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">{user.email}</p>
                      {userRole && (
                        <p className="text-xs text-gray-600">{userRole}</p>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={signOut}
                    className="w-full flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>تسجيل الخروج</span>
                  </button>
                </div>
              ) : (
                <Link
                  to="/auth"
                  onClick={() => setIsMenuOpen(false)}
                  className="block bg-green-600 text-white px-3 py-2 rounded-lg text-sm font-medium text-center hover:bg-green-700 transition-colors mt-4"
                >
                  تسجيل الدخول
                </Link>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
};

export default Header;