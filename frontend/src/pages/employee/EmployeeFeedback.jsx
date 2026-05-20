import { useState, useEffect } from 'react';
import api from '../../api/axios';
import { Clock, CheckCircle, XCircle, AlertCircle, Briefcase, Calendar, TrendingUp, MessageSquare } from 'lucide-react';
import { Button } from '../../components/ui/Button';

const EmployeeFeedback = () => {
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

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('en-PK', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            timeZone: 'Asia/Karachi'
        });
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'pending':
                return <Clock className="w-5 h-5 text-yellow-500" />;
            case 'shortlisted':
                return <CheckCircle className="w-5 h-5 text-green-500" />;
            case 'rejected':
                return <XCircle className="w-5 h-5 text-red-500" />;
            default:
                return <Clock className="w-5 h-5 text-yellow-500" />;
        }
    };

    const getStatusBadge = (status) => {
        const styles = {
            pending: 'bg-yellow-100 text-yellow-700',
            shortlisted: 'bg-green-100 text-green-700',
            rejected: 'bg-red-100 text-red-700'
        };
        return styles[status] || 'bg-yellow-100 text-yellow-700';
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    if (applications.length === 0) {
        return (
            <div className="text-center py-16">
                <Briefcase className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-600 mb-2">No Applications Yet</h3>
                <p className="text-gray-400 mb-6">Start applying to jobs to see your feedback here</p>
                <a href="/employee/jobs">
                    <Button className="bg-blue-600 hover:bg-blue-700">Browse Jobs</Button>
                </a>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h2 className="text-3xl font-bold tracking-tight text-[#1B2559]">Application Feedback</h2>
                <p className="text-gray-500 mt-1">AI analysis and feedback for your job applications</p>
            </div>

            {/* Applications List */}
            <div className="space-y-6">
                {applications.map((app) => (
                    <div key={app.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                        {/* Job Header */}
                        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                {getStatusIcon(app.status)}
                                <div>
                                    <h3 className="text-lg font-bold text-[#1B2559]">{app.job_title}</h3>
                                    <span className="text-sm text-gray-500 flex items-center gap-1">
                                        <Calendar className="w-4 h-4" />
                                        Applied: {formatDate(app.applied_at)}
                                    </span>
                                </div>
                            </div>
                            <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusBadge(app.status)}`}>
                                {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                            </span>
                        </div>

                        {/* AI Feedback Section */}
                        <div className="p-5">
                            <div className="flex items-center gap-2 mb-3">
                                <TrendingUp className="w-5 h-5 text-blue-600" />
                                <h4 className="font-semibold text-[#1B2559]">AI Analysis</h4>
                            </div>

                            {app.score_feedback && !app.score_feedback.includes('Error') ? (
                                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4">
                                    <pre className="text-sm text-gray-700 whitespace-pre-wrap font-sans leading-relaxed">
                                        {app.score_feedback}
                                    </pre>
                                </div>
                            ) : null}
                        </div>

                        {/* Manager Feedback Section */}
                        {app.feedback && (
                            <div className="p-5 border-t border-gray-100 bg-gray-50">
                                <div className="flex items-center gap-2 mb-2">
                                    <MessageSquare className="w-5 h-5 text-green-600" />
                                    <h4 className="font-semibold text-[#1B2559]">Manager Feedback</h4>
                                </div>
                                <p className="text-gray-600">{app.feedback}</p>
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default EmployeeFeedback;
