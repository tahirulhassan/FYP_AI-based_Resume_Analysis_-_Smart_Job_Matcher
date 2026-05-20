import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import AuthLayout from '../components/AuthLayout';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();
    const [error, setError] = useState('');
    const [failedAttempts, setFailedAttempts] = useState(0);
    const [isLocked, setIsLocked] = useState(false);
    const [lockTime, setLockTime] = useState(null);
    const [timeRemaining, setTimeRemaining] = useState(0);
    const MAX_ATTEMPTS = 3;
    const LOCK_DURATION = 30 * 1000; // 15 minutes in milliseconds

    // Initialize state from localStorage on mount
    useEffect(() => {
        const storedAttempts = localStorage.getItem('loginAttempts');
        const storedLockTime = localStorage.getItem('loginLockTime');

        if (storedLockTime) {
            const lockTimeMs = parseInt(storedLockTime);
            const now = Date.now();
            const elapsed = now - lockTimeMs;

            console.log(`[Login] Lock check - Elapsed: ${Math.round(elapsed / 1000)}s, Duration: ${Math.round(LOCK_DURATION / 1000)}s`);

            if (elapsed < LOCK_DURATION) {
                setIsLocked(true);
                setLockTime(lockTimeMs);
                setTimeRemaining(Math.ceil((LOCK_DURATION - elapsed) / 1000));
                console.log('[Login] Account is locked');
            } else {
                // Lock expired
                localStorage.removeItem('loginAttempts');
                localStorage.removeItem('loginLockTime');
                console.log('[Login] Lock expired, resetting');
                setFailedAttempts(0);
                setIsLocked(false);
            }
        } else if (storedAttempts) {
            setFailedAttempts(parseInt(storedAttempts));
        }
    }, []);

    // Update countdown timer
    useEffect(() => {
        if (!isLocked || !lockTime) return;

        const interval = setInterval(() => {
            const now = Date.now();
            const elapsed = now - lockTime;
            const remaining = Math.ceil((LOCK_DURATION - elapsed) / 1000);

            if (remaining <= 0) {
                // Lock expired
                localStorage.removeItem('loginAttempts');
                localStorage.removeItem('loginLockTime');
                setIsLocked(false);
                setFailedAttempts(0);
                setTimeRemaining(0);
                setError('');
                console.log('[Login] Lock expired automatically');
                clearInterval(interval);
            } else {
                setTimeRemaining(remaining);
            }
        }, 1000);

        return () => clearInterval(interval);
    }, [isLocked, lockTime]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        console.log(`[Login] Submit attempt - Locked: ${isLocked}, Attempts: ${failedAttempts}`);

        if (isLocked) {
            const mins = Math.floor(timeRemaining / 60);
            const secs = timeRemaining % 60;
            setError(`Too many failed attempts. Please try again in ${mins}m ${secs}s.`);
            return;
        }

        try {
            await login(email, password);
            console.log('[Login] Login successful');
            // Clear storage on successful login
            localStorage.removeItem('loginAttempts');
            localStorage.removeItem('loginLockTime');
            setFailedAttempts(0);
            setIsLocked(false);
            navigate('/dashboard');
        } catch (err) {
            console.error('Login error:', err);
            const newAttempts = failedAttempts + 1;
            console.log(`[Login] Failed attempt ${newAttempts}/${MAX_ATTEMPTS}`);

            setFailedAttempts(newAttempts);
            localStorage.setItem('loginAttempts', newAttempts.toString());

            if (newAttempts >= MAX_ATTEMPTS) {
                const now = Date.now();
                setLockTime(now);
                setIsLocked(true);
                localStorage.setItem('loginLockTime', now.toString());
                setTimeRemaining(Math.ceil(LOCK_DURATION / 1000));
                setError(`Too many failed attempts. Please try again in 15 minutes.`);
                console.log('[Login] Account locked after 3 attempts');
            } else {
                if (err.response?.data?.detail) {
                    setError(err.response.data.detail);
                } else if (err.message) {
                    setError(err.message);
                } else {
                    setError('Invalid email or password');
                }
            }
        }
    };

    return (
        <AuthLayout
            title="Welcome Back!"
            subtitle="Please login to access your account"
        >
            <form onSubmit={handleSubmit} className="space-y-5">
                {error && <p className="text-red-500 text-sm text-center">{error}</p>}

                <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">Email</label>
                    <div className="relative">
                        <Mail className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                        <Input
                            type="email"
                            placeholder="Enter your email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="pl-10"
                            disabled={isLocked}
                            required
                        />
                    </div>
                </div>

                <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">Password</label>
                    <div className="relative">
                        <Lock className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                        <Input
                            type={showPassword ? "text" : "password"}
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="pl-10 pr-10"
                            disabled={isLocked}
                            required
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
                        >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                    </div>
                </div>

                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                        <input
                            type="checkbox"
                            id="remember"
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <label htmlFor="remember" className="text-sm text-gray-500">Remember me</label>
                    </div>
                    <Link to="#" className="text-sm text-gray-400 hover:text-blue-500">Forgot Password?</Link>
                </div>

                <Button 
                    type="submit" 
                    disabled={isLocked}
                    className={`w-full h-11 text-md shadow-lg rounded-lg transition-all ${
                        isLocked 
                            ? 'bg-gray-400 cursor-not-allowed opacity-60' 
                            : 'bg-blue-600 hover:bg-blue-700 shadow-blue-500/30'
                    }`}
                >
                    {isLocked ? 'Account Locked' : 'Login'}
                </Button>

                {isLocked && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                        <p className="text-sm font-semibold text-red-700">
                            Lockout in effect
                        </p>
                        <p className="text-xs text-red-600 mt-1">
                            Time remaining: {Math.floor(timeRemaining / 60)}m {timeRemaining % 60}s
                        </p>
                    </div>
                )}

                {!isLocked && failedAttempts > 0 && (
                    <p className="text-sm text-center text-orange-600 font-medium">
                        ⚠️ Attempts remaining: {MAX_ATTEMPTS - failedAttempts}
                    </p>
                )}

                <div className="text-center text-sm text-gray-500 mt-4">
                    Don't have an account? <Link to="/register" className="text-blue-600 font-semibold hover:underline">Sign up</Link>
                </div>
            </form>
        </AuthLayout>
    );
};

export default Login;
