import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Briefcase, Clock, CheckCircle, XCircle, TrendingUp, FileText } from 'lucide-react';
import {
    PieChart,
    Pie,
    Cell,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    ResponsiveContainer,
    Tooltip,
    Legend
} from 'recharts';

const DashboardEmployee = () => {
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchApplications();
    }, []);

    const fetchApplications = async () => {
        try {
            const res = await api.get('/application/my-applications');
            setApplications(res.data);
        } catch (error) {
            console.error("Error fetching applications", error);
        } finally {
            setLoading(false);
        }
    };

    // Calculate statistics from real data
    const stats = {
        total: applications.length,
        pending: applications.filter(a => a.status === 'pending').length,
        shortlisted: applications.filter(a => a.status === 'shortlisted').length,
        rejected: applications.filter(a => a.status === 'rejected').length
    };

    // Average scores
    const avgMacroScore = applications.length > 0
        ? (applications.reduce((sum, app) => sum + (app.macro_score || 0), 0) / applications.length).toFixed(1)
        : 0;

    const avgMicroScore = applications.length > 0
        ? (applications.reduce((sum, app) => sum + (app.micro_score || 0), 0) / applications.length).toFixed(1)
        : 0;

    // Pie chart data for status distribution
    const statusData = [
        { name: 'Pending', value: stats.pending, color: '#F59E0B' },
        { name: 'Shortlisted', value: stats.shortlisted, color: '#10B981' },
        { name: 'Rejected', value: stats.rejected, color: '#EF4444' }
    ].filter(item => item.value > 0);

    // Bar chart data for scores by job
    const scoresByJob = applications.slice(0, 5).map(app => ({
        name: app.job_title?.substring(0, 15) || 'Job',
        macro: app.macro_score || 0,
        micro: app.micro_score || 0
    }));

    const COLORS = ['#F59E0B', '#10B981', '#EF4444'];

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h2 className="text-3xl font-bold tracking-tight text-[#1B2559]">Dashboard Overview</h2>
                <p className="text-gray-500 mt-1">Your job application statistics and performance</p>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card className="border-none shadow-sm rounded-xl bg-white">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-gray-500 text-sm font-medium mb-1">Total Applications</div>
                                <div className="text-4xl font-bold text-[#1B2559]">{stats.total}</div>
                            </div>
                            <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                                <Briefcase className="w-6 h-6 text-blue-600" />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-sm rounded-xl bg-yellow-50">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-yellow-600 text-sm font-medium mb-1">Pending</div>
                                <div className="text-4xl font-bold text-yellow-700">{stats.pending}</div>
                            </div>
                            <div className="w-12 h-12 rounded-full bg-yellow-100 flex items-center justify-center">
                                <Clock className="w-6 h-6 text-yellow-600" />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-sm rounded-xl bg-green-50">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-green-600 text-sm font-medium mb-1">Shortlisted</div>
                                <div className="text-4xl font-bold text-green-700">{stats.shortlisted}</div>
                            </div>
                            <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                                <CheckCircle className="w-6 h-6 text-green-600" />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-sm rounded-xl bg-red-50">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-red-600 text-sm font-medium mb-1">Rejected</div>
                                <div className="text-4xl font-bold text-red-700">{stats.rejected}</div>
                            </div>
                            <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                                <XCircle className="w-6 h-6 text-red-600" />
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Application Status Distribution */}
                <Card className="border-none shadow-sm rounded-xl bg-white">
                    <CardContent className="p-6">
                        <h3 className="text-lg font-bold text-[#1B2559] mb-6">Application Status Distribution</h3>
                        {statusData.length > 0 ? (
                            <div className="h-[250px] flex items-center justify-center">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={statusData}
                                            innerRadius={60}
                                            outerRadius={80}
                                            paddingAngle={5}
                                            dataKey="value"
                                        >
                                            {statusData.map((entry, index) => (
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
                                    <p>No applications yet</p>
                                    <Link to="/employee/jobs" className="text-blue-600 hover:underline text-sm mt-2 block">
                                        Browse jobs →
                                    </Link>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* AI Scores Performance */}
                <Card className="border-none shadow-sm rounded-xl bg-white">
                    <CardContent className="p-6">
                        <h3 className="text-lg font-bold text-[#1B2559] mb-6">AI Scores by Job Application</h3>
                        {scoresByJob.length > 0 ? (
                            <div className="h-[250px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={scoresByJob}>
                                        <XAxis
                                            dataKey="name"
                                            angle={-45}
                                            textAnchor="end"
                                            height={80}
                                            tick={{ fontSize: 11 }}
                                        />
                                        <YAxis domain={[0, 10]} />
                                        <Tooltip />
                                        <Legend />
                                        <Bar dataKey="macro" fill="#3B82F6" name="Macro Score" radius={[4, 4, 0, 0]} />
                                        <Bar dataKey="micro" fill="#8B5CF6" name="Micro Score" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        ) : (
                            <div className="h-[250px] flex items-center justify-center text-gray-400">
                                No score data available
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Average Scores and Recent Applications */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Average Scores Card */}
                <Card className="border-none shadow-sm rounded-xl bg-gradient-to-br from-blue-500 to-purple-600">
                    <CardContent className="p-6">
                        <div className="text-white">
                            <div className="flex items-center gap-2 mb-4">
                                <TrendingUp className="w-5 h-5" />
                                <h3 className="text-lg font-bold">Your Average AI Scores</h3>
                            </div>
                            <div className="flex justify-around">
                                <div className="text-center">
                                    <div className="text-4xl font-bold">{avgMacroScore}</div>
                                    <div className="text-sm text-blue-100 mt-1">Macro Score</div>
                                    <div className="text-xs text-blue-200">Overall Fit</div>
                                </div>
                                <div className="w-px bg-white/20"></div>
                                <div className="text-center">
                                    <div className="text-4xl font-bold">{avgMicroScore}</div>
                                    <div className="text-sm text-blue-100 mt-1">Micro Score</div>
                                    <div className="text-xs text-blue-200">Skills Match</div>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Recent Applications */}
                <Card className="lg:col-span-2 border-none shadow-sm rounded-xl bg-white">
                    <CardContent className="p-6">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-lg font-bold text-[#1B2559]">Recent Applications</h3>
                            <Link to="/employee/feedback">
                                <Button variant="outline" size="sm">View All</Button>
                            </Link>
                        </div>
                        {applications.length > 0 ? (
                            <div className="space-y-3">
                                {applications.slice(0, 3).map((app) => (
                                    <div
                                        key={app.id}
                                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                                                <FileText className="w-5 h-5 text-blue-600" />
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-[#1B2559] text-sm">{app.job_title}</h4>
                                                <p className="text-xs text-gray-400">
                                                    Applied: {new Date(app.applied_at).toLocaleDateString()}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${app.status === 'shortlisted' ? 'bg-green-100 text-green-700' :
                                                    app.status === 'rejected' ? 'bg-red-100 text-red-700' :
                                                        'bg-yellow-100 text-yellow-700'
                                                }`}>
                                                {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-8 text-gray-400">
                                <Briefcase className="w-12 h-12 mx-auto mb-2 opacity-50" />
                                <p>No applications yet</p>
                                <Link to="/employee/jobs">
                                    <Button className="mt-4 bg-blue-600 hover:bg-blue-700">Browse Jobs</Button>
                                </Link>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default DashboardEmployee;
