import { Link, useNavigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from './ui/Button';
import { LogOut, LayoutDashboard, Users, FileText, MessageSquare, Bell } from 'lucide-react';
import { cn } from '../lib/utils';
import { useState, useEffect } from 'react';
import api from '../api/axios';

const Layout = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [showNotifications, setShowNotifications] = useState(false);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    useEffect(() => {
        if (user) {
            fetchNotifications();
            fetchUnreadCount();
            // Poll for new notifications every 30 seconds
            const interval = setInterval(() => {
                fetchUnreadCount();
            }, 30000);
            return () => clearInterval(interval);
        }
    }, [user]);

    const fetchNotifications = async () => {
        try {
            const res = await api.get('/application/notifications');
            setNotifications(res.data);
        } catch (error) {
            console.error('Error fetching notifications:', error);
        }
    };

    const fetchUnreadCount = async () => {
        try {
            const res = await api.get('/application/notifications/unread-count');
            setUnreadCount(res.data.count);
        } catch (error) {
            console.error('Error fetching unread count:', error);
        }
    };

    const markAsRead = async (notificationId) => {
        try {
            await api.put(`/application/notifications/${notificationId}/read`);
            fetchNotifications();
            fetchUnreadCount();
        } catch (error) {
            console.error('Error marking notification as read:', error);
        }
    };

    if (!user) return null;

    const managerLinks = [
        { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
        { name: 'Jobs', path: '/jobs', icon: FileText },
        { name: 'Candidates', path: '/candidates', icon: Users },
    ];

    const employeeLinks = [
        { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
        { name: 'Jobs', path: '/employee/jobs', icon: FileText },
        { name: 'Feedback', path: '/employee/feedback', icon: MessageSquare },
    ];

    const links = user.role === 'manager' ? managerLinks : employeeLinks;

    return (
        <div className="flex h-screen bg-[#F4F7FE] font-sans">
            {/* Sidebar matching the mockup */}
            <aside className="w-64 bg-[#1B254B] text-white flex flex-col transition-all duration-300 ease-in-out">
                <div className="p-6 flex items-center gap-2">
                    <div className="flex gap-1">
                        <span className="w-3 h-3 rounded-full bg-blue-500"></span>
                        <span className="w-3 h-3 rounded-full bg-green-500"></span>
                        <span className="w-3 h-3 rounded-full bg-gray-500"></span>
                    </div>
                </div>

                <nav className="mt-4 flex-1 px-4 space-y-2">
                    {links.map((link) => {
                        const isActive = location.pathname === link.path;
                        return (
                            <Link
                                key={link.path}
                                to={link.path}
                                className={cn(
                                    "flex items-center space-x-3 px-4 py-3 rounded-md transition-colors",
                                    isActive
                                        ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                                        : "text-gray-400 hover:text-white hover:bg-white/5"
                                )}
                            >
                                <link.icon className="w-5 h-5" />
                                <span className="font-medium">{link.name}</span>
                                {isActive && <span className="ml-auto w-1 h-1 bg-white rounded-full"></span>}
                            </Link>
                        );
                    })}
                </nav>

                <div className="p-4 border-t border-white/10">
                    <Button
                        variant="ghost"
                        onClick={handleLogout}
                        className="w-full justify-start text-gray-400 hover:text-white hover:bg-white/5"
                    >
                        <LogOut className="w-5 h-5 mr-3" />
                        Logout
                    </Button>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 flex flex-col overflow-hidden">
                {/* Header */}
                <header className="h-20 bg-[#F4F7FE] flex items-center justify-between px-8">
                    <h1 className="text-2xl font-bold text-[#1B2559] capitalize">
                        {user.role} Dashboard
                    </h1>

                    <div className="flex items-center space-x-4">
                        <div className="relative">
                            <Button
                                variant="ghost"
                                size="icon"
                                className="text-gray-500 hover:bg-white relative"
                                onClick={() => {
                                    setShowNotifications(!showNotifications);
                                    if (!showNotifications) fetchNotifications();
                                }}
                            >
                                <Bell className="w-5 h-5" />
                                {unreadCount > 0 && (
                                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                                        {unreadCount}
                                    </span>
                                )}
                            </Button>

                            {showNotifications && (
                                <div className="absolute right-0 top-12 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50 max-h-96 overflow-y-auto">
                                    <div className="p-4 border-b border-gray-200">
                                        <h3 className="font-semibold text-[#1B2559]">Notifications</h3>
                                    </div>
                                    {notifications.length === 0 ? (
                                        <div className="p-4 text-center text-gray-500">
                                            No notifications
                                        </div>
                                    ) : (
                                        <div>
                                            {notifications.map((notif) => (
                                                <div
                                                    key={notif.id}
                                                    className={cn(
                                                        "p-4 border-b border-gray-100 hover:bg-gray-50 cursor-pointer",
                                                        !notif.is_read && "bg-blue-50"
                                                    )}
                                                    onClick={() => markAsRead(notif.id)}
                                                >
                                                    <p className="text-sm text-gray-700">{notif.message}</p>
                                                    <p className="text-xs text-gray-400 mt-1">
                                                        {new Date(notif.created_at).toLocaleDateString()}
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                        <div className="flex items-center space-x-3 bg-white p-2 rounded-full shadow-sm px-4">
                            <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-gray-700 font-bold overflow-hidden">
                                {user.name ? user.name[0].toUpperCase() : user.email[0].toUpperCase()}
                            </div>
                            <span className="text-sm font-medium text-[#1B2559]">{user.name || user.email.split('@')[0]} - {user.role}</span>
                        </div>
                    </div>
                </header>

                <main className="flex-1 overflow-y-auto p-8 pt-0">
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default Layout;
