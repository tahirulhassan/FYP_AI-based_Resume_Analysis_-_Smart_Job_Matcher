import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import AuthLayout from '../components/AuthLayout';
import { User, Mail, Lock } from 'lucide-react';

const Register = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [role, setRole] = useState('employee');
    const { register } = useAuth();
    const navigate = useNavigate();
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (password !== confirmPassword) {
            setError("Passwords don't match");
            return;
        }
        try {
            await register(name, email, password, role);
            navigate('/dashboard');
        } catch (err) {
            setError('Registration failed. Email might be in use.');
        }
    };

    return (
        <AuthLayout
            title="Sign Up"
            subtitle="User Registration & Role Management"
        >
            <form onSubmit={handleSubmit} className="space-y-4">
                {error && <p className="text-red-500 text-sm text-center">{error}</p>}

                <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">Full Name</label>
                    <div className="relative">
                        <User className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                        <Input
                            type="text"
                            placeholder="John Doe"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="pl-10"
                            required
                        />
                    </div>
                </div>

                <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">Email</label>
                    <div className="relative">
                        <Mail className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                        <Input
                            type="email"
                            placeholder="john@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="pl-10"
                            required
                        />
                    </div>
                </div>

                <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">Password</label>
                    <div className="relative">
                        <Lock className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                        <Input
                            type="password"
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="pl-10"
                            required
                        />
                    </div>
                </div>

                <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">Confirm Password</label>
                    <div className="relative">
                        <Lock className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                        <Input
                            type="password"
                            placeholder="••••••••"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="pl-10"
                            required
                        />
                    </div>
                </div>

                <div className="flex items-center space-x-4 pt-2">
                    <label className="text-sm font-medium text-gray-700">Role:</label>
                    <div className="flex items-center space-x-2">
                        <input
                            type="radio"
                            id="manager"
                            name="role"
                            value="manager"
                            checked={role === 'manager'}
                            onChange={(e) => setRole(e.target.value)}
                            className="text-blue-600 focus:ring-blue-500"
                        />
                        <label htmlFor="manager" className="text-sm text-gray-600">Manager</label>
                    </div>
                    <div className="flex items-center space-x-2">
                        <input
                            type="radio"
                            id="employee"
                            name="role"
                            value="employee"
                            checked={role === 'employee'}
                            onChange={(e) => setRole(e.target.value)}
                            className="text-blue-600 focus:ring-blue-500"
                        />
                        <label htmlFor="employee" className="text-sm text-gray-600">Employee</label>
                    </div>
                </div>

                <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 h-11 text-md shadow-lg shadow-blue-500/30 rounded-lg mt-2">
                    Register Now
                </Button>

                <div className="text-center text-sm text-gray-500 mt-2">
                    Already have an account? <Link to="/login" className="text-blue-600 font-semibold hover:underline">Login</Link>
                </div>
            </form>
        </AuthLayout>
    );
};

export default Register;
