import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Users, Briefcase, CheckCircle, Clock, XCircle, TrendingUp } from 'lucide-react';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Legend
} from 'recharts';

const DashboardManager = () => {
    const [stats, setStats] = useState({
        total_jobs: 0,
        active_jobs: 0,
        expired_jobs: 0,
        total_candidates: 0,
        job_titles: []
    });
    const [loading, setLoading] = useState(true);

    const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

    useEffect(() => {
        fetchDashboardStats();
    }, []);

    const fetchDashboardStats = async () => {
        try {
            const res = await api.get('/analytics/dashboard-stats');
            setStats(res.data);
        } catch (error) {
            console.error("Error fetching dashboard stats", error);
        } finally {
            setLoading(false);
        }
    };

    // Prepare chart data from real stats
    const jobStatusData = [
        { name: 'Active Jobs', value: stats.active_jobs, color: '#10B981' },
        { name: 'Expired Jobs', value: stats.expired_jobs, color: '#EF4444' }
    ].filter(item => item.value > 0);

    const jobTitlesData = stats.job_titles.slice(0, 5).map((job, index) => ({
        name: job.name.length > 15 ? job.name.substring(0, 15) + '...' : job.name,
        value: 1,
        color: COLORS[index % COLORS.length]
    }));

    if (loading) {
        return (
            <div className="space-y-6">
                <h2 className="text-2xl font-bold text-[#1B2559]">Dashboard Overview</h2>
                <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-[#1B2559]">Dashboard Overview</h2>
                <Button variant="outline" onClick={fetchDashboardStats} className="text-blue-600">
                    <TrendingUp className="w-4 h-4 mr-2" /> Refresh Stats
                </Button>
            </div>

            {/* Top Stats Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card className="border-none shadow-sm rounded-xl bg-white relative overflow-hidden">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-gray-500 text-sm font-medium mb-1">Total Candidates</div>
                                <div className="text-4xl font-bold text-[#1B2559]">{stats.total_candidates}</div>
                            </div>
                            <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                                <Users className="w-6 h-6 text-blue-600" />
                            </div>
                        </div>
                        <div className="mt-4 text-xs text-gray-400">Resumes in system</div>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-sm rounded-xl bg-white">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-gray-500 text-sm font-medium mb-1">Total Jobs</div>
                                <div className="text-4xl font-bold text-[#1B2559]">{stats.total_jobs}</div>
                            </div>
                            <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center">
                                <Briefcase className="w-6 h-6 text-purple-600" />
                            </div>
                        </div>
                        <div className="mt-4 text-xs text-gray-400">Jobs you've created</div>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-sm rounded-xl bg-white">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-gray-500 text-sm font-medium mb-1">Active Jobs</div>
                                <div className="text-4xl font-bold text-green-600">{stats.active_jobs}</div>
                            </div>
                            <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                                <CheckCircle className="w-6 h-6 text-green-600" />
                            </div>
                        </div>
                        <div className="mt-4 text-xs text-gray-400">Currently accepting applications</div>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-sm rounded-xl bg-white">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-gray-500 text-sm font-medium mb-1">Expired Jobs</div>
                                <div className="text-4xl font-bold text-red-500">{stats.expired_jobs}</div>
                            </div>
                            <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                                <XCircle className="w-6 h-6 text-red-500" />
                            </div>
                        </div>
                        <div className="mt-4 text-xs text-gray-400">Past application deadline</div>
                    </CardContent>
                </Card>
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Job Status Chart */}
                <Card className="border-none shadow-sm rounded-xl bg-white">
                    <CardContent className="p-6">
                        <h3 className="text-lg font-bold text-[#1B2559] mb-6">Job Status Distribution</h3>
                        {jobStatusData.length > 0 ? (
                            <div className="h-[250px] flex items-center justify-center">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={jobStatusData}
                                            innerRadius={60}
                                            outerRadius={80}
                                            paddingAngle={5}
                                            dataKey="value"
                                        >
                                            {jobStatusData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.color} />
                                            ))}
                                        </Pie>
                                        <Tooltip />
                                        <Legend verticalAlign="middle" align="right" layout="vertical" />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        ) : (
                            <div className="h-[250px] flex items-center justify-center text-gray-400">
                                <div className="text-center">
                                    <Briefcase className="w-12 h-12 mx-auto mb-2 opacity-50" />
                                    <p>No jobs created yet</p>
                                    <Link to="/jobs" className="text-blue-600 hover:underline text-sm mt-2 block">
                                        Create your first job →
                                    </Link>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Your Jobs List */}
                <Card className="border-none shadow-sm rounded-xl bg-white">
                    <CardContent className="p-6">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-lg font-bold text-[#1B2559]">Your Recent Jobs</h3>
                            <Link to="/jobs">
                                <Button variant="outline" size="sm">View All</Button>
                            </Link>
                        </div>
                        {stats.job_titles.length > 0 ? (
                            <div className="space-y-3">
                                {stats.job_titles.slice(0, 5).map((job, index) => (
                                    <div
                                        key={job.id}
                                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div
                                                className="w-3 h-3 rounded-full"
                                                style={{ backgroundColor: COLORS[index % COLORS.length] }}
                                            ></div>
                                            <span className="font-medium text-[#1B2559]">{job.name}</span>
                                        </div>
                                        <Link
                                            to={`/candidates?jobId=${job.id}`}
                                            className="text-sm text-blue-600 hover:underline"
                                        >
                                            View Candidates →
                                        </Link>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="h-[200px] flex items-center justify-center text-gray-400">
                                <div className="text-center">
                                    <Clock className="w-12 h-12 mx-auto mb-2 opacity-50" />
                                    <p>No jobs created yet</p>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Quick Actions */}
            <Card className="border-none shadow-sm rounded-xl bg-gradient-to-r from-blue-600 to-purple-600">
                <CardContent className="p-6">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                        <div className="text-white">
                            <h3 className="text-xl font-bold mb-1">Ready to find the perfect candidate?</h3>
                            <p className="text-blue-100">Create a new job posting and let AI match candidates for you</p>
                        </div>
                        <div className="flex gap-3">
                            <Link to="/jobs">
                                <Button className="bg-white text-blue-600 hover:bg-blue-50">
                                    Create New Job
                                </Button>
                            </Link>
                            <Link to="/candidates">
                                <Button variant="outline" className="bg-white text-blue-600 hover:bg-blue-50">
                                    View Candidates
                                </Button>
                            </Link>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

export default DashboardManager;
