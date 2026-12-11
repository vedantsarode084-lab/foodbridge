import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Package, 
  HandHeart, 
  Truck, 
  History, 
  Settings, 
  LogOut, 
  Bell, 
  Menu, 
  X,
  ChevronRight,
  ShieldCheck,
  Building2,
  Users,
  LineChart
} from 'lucide-react';
import { User, Notification } from '../../types';
import { storage } from '../../utils/storage';
import { motion, AnimatePresence } from 'motion/react';

interface ShellProps {
  user: User;
  onLogout: () => void;
  children: React.ReactNode;
}

export default function Shell({ user, onLogout, children }: ShellProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const notifs = storage.getNotifications(user.id);
    setNotifications(notifs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()));
  }, [user.id, isNotifOpen]);

  const handleLogout = () => {
    storage.setCurrentUser(null);
    onLogout();
    navigate('/login');
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  const getNavItems = (role: string) => {
    switch (role) {
      case 'supermarket':
        return [
          { label: 'Dashboard', icon: LayoutDashboard, path: '/supermarket' },
          { label: 'Inventory', icon: Package, path: '/supermarket/inventory' },
          { label: 'Donations', icon: HandHeart, path: '/supermarket/donations' },
          { label: 'Delivery', icon: Truck, path: '/supermarket/delivery' },
          { label: 'History', icon: History, path: '/supermarket/history' },
          { label: 'Settings', icon: Settings, path: '/supermarket/settings' },
        ];
      case 'ngo':
        return [
          { label: 'Dashboard', icon: LayoutDashboard, path: '/ngo' },
          { label: 'Available', icon: HandHeart, path: '/ngo/available' },
          { label: 'Scheduled', icon: Package, path: '/ngo/scheduled' },
          { label: 'Delivery', icon: Truck, path: '/ngo/delivery' },
          { label: 'Impact', icon: LineChart, path: '/ngo/impact' },
          { label: 'Settings', icon: Settings, path: '/ngo/settings' },
        ];
      case 'admin':
        return [
          { label: 'Overview', icon: LayoutDashboard, path: '/admin' },
          { label: 'Users', icon: Users, path: '/admin/users' },
          { label: 'Donations', icon: HandHeart, path: '/admin/donations' },
          { label: 'Delivery', icon: Truck, path: '/admin/delivery' },
          { label: 'Analytics', icon: LineChart, path: '/admin/analytics' },
          { label: 'Settings', icon: Settings, path: '/admin/settings' },
        ];
      default:
        return [];
    }
  };

  const navItems = getNavItems(user.role);

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex font-sans">
      {/* Sidebar */}
      <aside 
        className={`${
          isSidebarOpen ? 'w-[260px]' : 'w-20'
        } bg-white border-r border-[#E5E7EB] transition-all duration-300 fixed h-full z-50`}
      >
        <div className="h-16 flex items-center px-6 border-b border-[#E5E7EB]">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-8 h-8 bg-[#10B981] rounded-lg flex items-center justify-center flex-shrink-0 text-white font-bold">
              {user.org_name.charAt(0)}
            </div>
            {isSidebarOpen && (
              <span className="text-xl font-bold tracking-tight text-[#111827]">FoodBridge</span>
            )}
          </div>
        </div>

        <nav className="py-6 space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-6 py-3 transition-all font-medium text-[0.9rem] ${
                  isActive 
                    ? 'bg-[#10B9811A] text-[#059669] border-r-3 border-[#059669]' 
                    : 'text-[#6B7280] hover:bg-[#F9FAFB] hover:text-[#059669]'
                }`}
              >
                <item.icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-[#059669]' : ''}`} />
                {isSidebarOpen && <span className="whitespace-nowrap">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto px-6 py-4">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-0 py-3 transition-all font-medium text-[0.9rem] text-[#6B7280] hover:text-[#EF4444]"
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {isSidebarOpen && <span>Log Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className={`flex-1 transition-all duration-300 ${isSidebarOpen ? 'ml-[260px]' : 'ml-20'}`}>
        {/* Navbar */}
        <header className="h-16 bg-white border-b border-[#E5E7EB] sticky top-0 z-40 px-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-1.5 hover:bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg transition-all"
            >
              {isSidebarOpen ? <X className="w-5 h-5 text-[#6B7280]" /> : <Menu className="w-5 h-5 text-[#6B7280]" />}
            </button>
            <h2 className="text-xl font-bold text-slate-800 hidden sm:block">
              {navItems.find(i => i.path === location.pathname)?.label || 'Dashboard'}
            </h2>
          </div>

          <div className="flex items-center gap-6">
            {/* Notification Center */}
            <div className="relative">
              <button 
                onClick={() => {
                  setIsNotifOpen(!isNotifOpen);
                  if (!isNotifOpen) {
                    storage.markNotificationsAsRead(user.id);
                  }
                }}
                className="p-2 hover:bg-slate-100 rounded-xl transition-all relative"
              >
                <Bell className="w-6 h-6 text-slate-600" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-red-500 border-2 border-white rounded-full text-[10px] text-white flex items-center justify-center font-bold">
                    {unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {isNotifOpen && (
                  <>
                    <div 
                      className="fixed inset-0 z-10" 
                      onClick={() => setIsNotifOpen(false)} 
                    />
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.95, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: 10 }}
                      className="absolute right-0 mt-4 w-80 bg-white rounded-2xl shadow-2xl border border-slate-100 z-20 overflow-hidden"
                    >
                      <div className="p-4 border-b border-slate-50 flex justify-between items-center bg-emerald-50/50">
                        <span className="font-bold text-slate-800">Notifications</span>
                        <span className="text-[10px] uppercase font-bold text-[#10B981] bg-white px-2 py-0.5 rounded-full shadow-sm">Latest 5</span>
                      </div>
                      <div className="max-h-96 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <div className="p-8 text-center text-slate-400">
                            <Bell className="w-8 h-8 mx-auto mb-2 opacity-20" />
                            <p className="text-sm">No notifications yet</p>
                          </div>
                        ) : (
                          notifications.slice(0, 5).map((n) => (
                            <div key={n.id} className="p-4 border-b border-slate-50 hover:bg-slate-50 transition-all cursor-pointer group">
                              <p className="text-sm text-slate-700 leading-relaxed font-medium group-hover:text-[#10B981]">{n.message}</p>
                              <span className="text-[10px] text-slate-400 mt-2 block font-medium">
                                {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            <div className="flex items-center gap-3 pl-6 border-l border-slate-100">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold text-slate-800">{user.org_name}</p>
                <p className="text-[10px] font-bold text-[#10B981] uppercase tracking-wider">{user.role}</p>
              </div>
              <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center text-[#10B981] font-bold">
                {user.org_name.charAt(0)}
              </div>
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
