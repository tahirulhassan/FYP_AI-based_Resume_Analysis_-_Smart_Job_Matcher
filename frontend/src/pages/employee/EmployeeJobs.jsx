import { useState, useEffect } from 'react';
import api from '../../api/axios';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import {
    Briefcase, Clock, CheckCircle, Search, Send,
    AlertCircle, Building, Calendar, XCircle, Upload, X, FileText
} from 'lucide-react';
import { cn } from '../../lib/utils';

const EmployeeJobs = () => {
    const [jobs, setJobs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [appliedJobs, setAppliedJobs] = useState(new Set());
    const [message, setMessage] = useState({ type: '', text: '' });

    // Modal state
    const [showApplyModal, setShowApplyModal] = useState(false);
    const [selectedJob, setSelectedJob] = useState(null);
    const [resumeFile, setResumeFile] = useState(null);
    const [applying, setApplying] = useState(false);

    useEffect(() => {
        fetchJobs();
        fetchMyApplications();
    }, []);

    const fetchJobs = async () => {
        try {
            const res = await api.get('/job/active/list');
            setJobs(res.data);
        } catch (error) {
            console.error("Error fetching jobs", error);
        } finally {
            setLoading(false);
        }
    };

    const fetchMyApplications = async () => {
        try {
            const res = await api.get('/application/my-applications');
            const appliedIds = new Set(res.data.map(app => app.job_id));
            setAppliedJobs(appliedIds);
        } catch (error) {
            console.error("Error fetching applications", error);
        }
    };

    const openApplyModal = (job) => {
        setSelectedJob(job);
        setResumeFile(null);
        setShowApplyModal(true);
    };

    const closeApplyModal = () => {
        setShowApplyModal(false);
        setSelectedJob(null);
        setResumeFile(null);
    };

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            if (!file.name.endsWith('.pdf')) {
                setMessage({ type: 'error', text: 'Only PDF files are allowed' });
                return;
            }
            setResumeFile(file);
        }
    };

    const submitApplication = async () => {
        if (!resumeFile || !selectedJob) return;

        setApplying(true);
        setMessage({ type: '', text: '' });

        try {
            const formData = new FormData();
            formData.append('file', resumeFile);

            await api.post(`/application/apply/${selectedJob.id}`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            setAppliedJobs(prev => new Set([...prev, selectedJob.id]));
            setMessage({
                type: 'success',
                text: `Application for "${selectedJob.title}" submitted successfully! The manager has been notified.`
            });
            closeApplyModal();
        } catch (error) {
            const errorMsg = error.response?.data?.detail || 'Failed to apply';
            setMessage({ type: 'error', text: errorMsg });
        } finally {
            setApplying(false);
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'No deadline';
        return new Date(dateString).toLocaleDateString('en-PK', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            timeZone: 'Asia/Karachi'
        });
    };

    const getDaysRemaining = (expiresAt) => {
        if (!expiresAt) return null;
        const now = new Date();
        const expiry = new Date(expiresAt);
        const diffTime = expiry - now;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays;
    };

    const filteredJobs = jobs.filter(job =>
        job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.description.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight text-[#1B2559]">Browse Jobs</h2>
                    <p className="text-gray-500 mt-1">Find and apply to jobs that match your skills</p>
                </div>
                <div className="flex items-center gap-2 w-full md:w-auto">
                    <div className="relative flex-1 md:w-64">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <Input
                            placeholder="Search jobs..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10"
                        />
                    </div>
                </div>
            </div>

            {/* Message Banner */}
            {message.text && (
                <div className={cn(
                    "p-4 rounded-lg flex items-center gap-3",
                    message.type === 'success' ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
                )}>
                    {message.type === 'success' ? (
                        <CheckCircle className="w-5 h-5" />
                    ) : (
                        <AlertCircle className="w-5 h-5" />
                    )}
                    {message.text}
                    <button
                        onClick={() => setMessage({ type: '', text: '' })}
                        className="ml-auto text-gray-400 hover:text-gray-600"
                    >
                        <XCircle className="w-4 h-4" />
                    </button>
                </div>
            )}

            {/* Jobs List */}
            {loading ? (
                <div className="text-center py-12">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-500">Loading available jobs...</p>
                </div>
            ) : filteredJobs.length === 0 ? (
                <Card className="border-none shadow-sm rounded-xl bg-white">
                    <CardContent className="p-12 text-center">
                        <Briefcase className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-gray-600 mb-2">
                            {searchTerm ? 'No matching jobs found' : 'No jobs available'}
                        </h3>
                        <p className="text-gray-400">
                            {searchTerm ? 'Try adjusting your search terms' : 'Check back later for new opportunities'}
                        </p>
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-4">
                    <p className="text-sm text-gray-500">
                        Showing <span className="font-semibold text-[#1B2559]">{filteredJobs.length}</span> available positions
                    </p>

                    {filteredJobs.map((job) => {
                        const daysRemaining = getDaysRemaining(job.expires_at);
                        const isApplied = appliedJobs.has(job.id);

                        return (
                            <Card
                                key={job.id}
                                className="border-none shadow-sm rounded-xl bg-white overflow-hidden hover:shadow-md transition-shadow"
                            >
                                <CardContent className="p-6">
                                    <div className="flex flex-col md:flex-row gap-4">
                                        {/* Job Info */}
                                        <div className="flex-1">
                                            <div className="flex items-start gap-4">
                                                <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg">
                                                    {job.title[0].toUpperCase()}
                                                </div>
                                                <div className="flex-1">
                                                    <h3 className="text-xl font-bold text-[#1B2559] mb-1">{job.title}</h3>
                                                    <div className="flex flex-wrap gap-3 text-sm text-gray-500 mb-3">
                                                        <span className="flex items-center gap-1">
                                                            <Calendar className="w-4 h-4" />
                                                            Posted: {formatDate(job.uploaded_at)}
                                                        </span>
                                                        {job.expires_at && (
                                                            <span className={cn(
                                                                "flex items-center gap-1",
                                                                daysRemaining <= 7 ? "text-orange-600" : ""
                                                            )}>
                                                                <Clock className="w-4 h-4" />
                                                                {daysRemaining <= 7
                                                                    ? `${daysRemaining} days left`
                                                                    : `Deadline: ${formatDate(job.expires_at)}`
                                                                }
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-gray-600 text-sm line-clamp-3">
                                                        {job.description.substring(0, 300)}...
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Apply Button */}
                                        <div className="flex items-center">
                                            {isApplied ? (
                                                <Button
                                                    disabled
                                                    className="bg-green-100 text-green-700 hover:bg-green-100 cursor-default"
                                                >
                                                    <CheckCircle className="w-4 h-4 mr-2" />
                                                    Applied
                                                </Button>
                                            ) : (
                                                <Button
                                                    onClick={() => openApplyModal(job)}
                                                    className="bg-blue-600 hover:bg-blue-700"
                                                >
                                                    <Send className="w-4 h-4 mr-2" />
                                                    Apply Now
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}

            {/* Apply Modal with Resume Upload */}
            {showApplyModal && selectedJob && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg">
                        <div className="flex items-center justify-between p-6 border-b">
                            <div>
                                <h3 className="text-xl font-bold text-[#1B2559]">Apply for Job</h3>
                                <p className="text-sm text-gray-500">{selectedJob.title}</p>
                            </div>
                            <button
                                onClick={closeApplyModal}
                                className="text-gray-400 hover:text-gray-600"
                            >
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        <div className="p-6 space-y-6">
                            <div className="bg-blue-50 p-4 rounded-lg">
                                <div className="flex items-start gap-3">
                                    <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
                                    <div>
                                        <p className="text-sm text-blue-800 font-medium">Fresh Resume Required</p>
                                        <p className="text-sm text-blue-600">Please upload your latest resume for this application. This helps ensure your most current information is reviewed.</p>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <label className="text-sm font-medium text-gray-700 block">
                                    Upload Resume (PDF only)
                                </label>
                                <div className={cn(
                                    "border-2 border-dashed rounded-lg p-6 text-center transition-colors",
                                    resumeFile ? "border-green-300 bg-green-50" : "border-gray-200 hover:border-blue-300"
                                )}>
                                    {resumeFile ? (
                                        <div className="flex items-center justify-center gap-3">
                                            <FileText className="w-8 h-8 text-green-600" />
                                            <div className="text-left">
                                                <p className="font-medium text-green-700">{resumeFile.name}</p>
                                                <p className="text-sm text-green-600">{(resumeFile.size / 1024).toFixed(1)} KB</p>
                                            </div>
                                            <button
                                                onClick={() => setResumeFile(null)}
                                                className="ml-2 text-red-500 hover:text-red-700"
                                            >
                                                <XCircle className="w-5 h-5" />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="relative">
                                            <Upload className="w-10 h-10 text-gray-400 mx-auto mb-2" />
                                            <p className="text-gray-600 font-medium">Click to select or drag & drop</p>
                                            <p className="text-sm text-gray-400">PDF files only</p>
                                            <input
                                                type="file"
                                                accept=".pdf"
                                                onChange={handleFileChange}
                                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 p-6 border-t bg-gray-50">
                            <Button variant="outline" onClick={closeApplyModal}>
                                Cancel
                            </Button>
                            <Button
                                onClick={submitApplication}
                                disabled={!resumeFile || applying}
                                className="bg-blue-600 hover:bg-blue-700"
                            >
                                {applying ? (
                                    <>
                                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                        Submitting...
                                    </>
                                ) : (
                                    <>
                                        <Send className="w-4 h-4 mr-2" />
                                        Submit Application
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default EmployeeJobs;
