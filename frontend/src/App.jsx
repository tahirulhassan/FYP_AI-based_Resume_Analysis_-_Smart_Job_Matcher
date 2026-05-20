import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardManager from './pages/manager/DashboardManager';
import DashboardEmployee from './pages/employee/DashboardEmployee';
import PostJobs from './pages/manager/PostJobs';
import CandidateList from './pages/manager/CandidateList';
import EmployeeJobs from './pages/employee/EmployeeJobs';
import EmployeeFeedback from './pages/employee/EmployeeFeedback';
import { useAuth } from './context/AuthContext';

const Unauthorized = () => <div className="p-8 text-center text-red-500 font-bold">Unauthorized Access</div>;

// Smart Dashboard component that renders based on user role
const Dashboard = () => {
  const { user } = useAuth();
  if (user?.role === 'manager') {
    return <DashboardManager />;
  }
  return <DashboardEmployee />;
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/unauthorized" element={<Unauthorized />} />

          {/* Protected Routes - requires login */}
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              {/* Dashboard - renders based on role */}
              <Route path="/dashboard" element={<Dashboard />} />

              {/* Manager-only routes */}
              <Route element={<ProtectedRoute allowedRoles={['manager']} />}>
                <Route path="/jobs" element={<PostJobs />} />
                <Route path="/candidates" element={<CandidateList />} />
              </Route>

              {/* Employee-only routes */}
              <Route element={<ProtectedRoute allowedRoles={['employee']} />}>
                <Route path="/employee/jobs" element={<EmployeeJobs />} />
                <Route path="/employee/feedback" element={<EmployeeFeedback />} />
              </Route>
            </Route>
          </Route>

          <Route path="/" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
