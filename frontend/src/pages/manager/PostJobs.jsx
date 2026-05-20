import { useState, useEffect } from 'react';
import api from '../../api/axios';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import {
    Upload, Plus, Briefcase, Edit2, Trash2, Clock, CheckCircle,
    XCircle, Calendar, FileText, AlertCircle, X
} from 'lucide-react';
import { cn } from '../../lib/utils';

const PostJobs = () => {
    const [activeTab, setActiveTab] = useState('list');
    const [jobs, setJobs] = useState([]);
    const [loading, setLoading] = useState(true);

    // Form state
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [file, setFile] = useState(null);
    const [durationDays, setDurationDays] = useState(30);
    const [submitting, setSubmitting] = useState(false);

    // Edit modal state
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [editingJob, setEditingJob] = useState(null);
    const [editTitle, setEditTitle] = useState('');
    const [editDescription, setEditDescription] = useState('');
    const [editDurationDays, setEditDurationDays] = useState(30);

    // Delete confirmation state
    const [deleteConfirmId, setDeleteConfirmId] = useState(null);

    useEffect(() => {
        fetchJobs();
    }, []);

    const fetchJobs = async () => {
        try {
            const res = await api.get('/job/list');
            setJobs(res.data);
        } catch (error) {
            console.error("Error fetching jobs", error);
        } finally {
            setLoading(false);
        }
    };

    const handleFileChange = (e) => {
        if (e.target.files) {
            setFile(e.target.files[0]);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!title.trim()) {
            alert("Job title is required");
            return;
        }
        if (!description.trim() && !file) {
            alert("Either job description or file is required");
            return;
        }

        setSubmitting(true);
        try {
            const formData = new FormData();
            formData.append('title', title);
            if (description) formData.append('description_text', description);
            if (file) formData.append('file', file);
            formData.append('duration_days', durationDays.toString());

            await api.post('/job/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            // Reset form and refresh list
            setTitle('');
            setDescription('');
            setFile(null);
            setDurationDays(30);
            setActiveTab('list');
            fetchJobs();
        } catch (error) {
            console.error("Error posting job", error);
            alert("Failed to post job");
        } finally {
            setSubmitting(false);
        }
    };

    const openEditModal = (job) => {
        setEditingJob(job);
        setEditTitle(job.title);
        setEditDescription(job.description);
        setEditDurationDays(30);
        setEditModalOpen(true);
    };

    const handleUpdate = async () => {
        if (!editingJob) return;

        try {
            await api.put(`/job/${editingJob.id}`, {
                title: editTitle,
                description_text: editDescription,
                duration_days: editDurationDays > 0 ? editDurationDays : null
            });
            setEditModalOpen(false);
            setEditingJob(null);
            fetchJobs();
        } catch (error) {
            console.error("Error updating job", error);
            alert("Failed to update job");
        }
    };

    const handleDelete = async (jobId) => {
        try {
            await api.delete(`/job/${jobId}`);
            setDeleteConfirmId(null);
            fetchJobs();
        } catch (error) {
            console.error("Error deleting job", error);
            alert("Failed to delete job");
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'No expiry';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-PK', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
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

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight text-[#1B2559]">Job Management</h2>
                    <p className="text-gray-500 mt-1">Create and manage your job postings</p>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 border-b border-gray-200">
                <button
                    onClick={() => setActiveTab('list')}
                    className={cn(
                        "px-6 py-3 font-medium text-sm transition-all border-b-2 -mb-px",
                        activeTab === 'list'
                            ? "border-blue-600 text-blue-600"
                            : "border-transparent text-gray-500 hover:text-gray-700"
                    )}
                >
                    <Briefcase className="w-4 h-4 inline-block mr-2" />
                    My Jobs ({jobs.length})
                </button>
                <button
                    onClick={() => setActiveTab('create')}
                    className={cn(
                        "px-6 py-3 font-medium text-sm transition-all border-b-2 -mb-px",
                        activeTab === 'create'
                            ? "border-blue-600 text-blue-600"
                            : "border-transparent text-gray-500 hover:text-gray-700"
                    )}
                >
                    <Plus className="w-4 h-4 inline-block mr-2" />
                    Create Job
                </button>
            </div>

            {/* Tab Content */}
            {activeTab === 'list' && (
                <div className="space-y-4">
                    {loading ? (
                        <div className="text-center py-12">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                            <p className="text-gray-500">Loading jobs...</p>
                        </div>
                    ) : jobs.length === 0 ? (
                        <Card className="border-none shadow-sm rounded-xl bg-white">
                            <CardContent className="p-12 text-center">
                                <Briefcase className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                                <h3 className="text-lg font-medium text-gray-600 mb-2">No Jobs Created Yet</h3>
                                <p className="text-gray-400 mb-4">Create your first job posting to start receiving candidates</p>
                                <Button onClick={() => setActiveTab('create')}>
                                    <Plus className="w-4 h-4 mr-2" /> Create Your First Job
                                </Button>
                            </CardContent>
                        </Card>
                    ) : (
                        jobs.map((job) => {
                            const daysRemaining = getDaysRemaining(job.expires_at);
                            const isExpired = job.is_expired;
                            const isExpiringSoon = daysRemaining !== null && daysRemaining <= 7 && daysRemaining > 0;

                            return (
                                <Card
                                    key={job.id}
                                    className={cn(
                                        "border-none shadow-sm rounded-xl bg-white overflow-hidden border-l-4",
                                        isExpired ? "border-l-red-500 opacity-75" :
                                            isExpiringSoon ? "border-l-yellow-500" : "border-l-green-500"
                                    )}
                                >
                                    <CardContent className="p-6">
                                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-3 mb-2">
                                                    <h3 className="text-xl font-bold text-[#1B2559]">{job.title}</h3>
                                                    {isExpired ? (
                                                        <span className="px-3 py-1 bg-red-100 text-red-700 text-xs rounded-full font-medium flex items-center gap-1">
                                                            <XCircle className="w-3 h-3" /> Expired
                                                        </span>
                                                    ) : isExpiringSoon ? (
                                                        <span className="px-3 py-1 bg-yellow-100 text-yellow-700 text-xs rounded-full font-medium flex items-center gap-1">
                                                            <AlertCircle className="w-3 h-3" /> Expires in {daysRemaining} day{daysRemaining !== 1 ? 's' : ''}
                                                        </span>
                                                    ) : (
                                                        <span className="px-3 py-1 bg-green-100 text-green-700 text-xs rounded-full font-medium flex items-center gap-1">
                                                            <CheckCircle className="w-3 h-3" /> Active
                                                        </span>
                                                    )}
                                                </div>

                                                <p className="text-gray-600 text-sm line-clamp-2 mb-3">
                                                    {job.description.substring(0, 200)}...
                                                </p>

                                                <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                                                    <span className="flex items-center gap-1">
                                                        <Calendar className="w-4 h-4" />
                                                        Created: {formatDate(job.uploaded_at)}
                                                    </span>
                                                    {job.expires_at && (
                                                        <span className="flex items-center gap-1">
                                                            <Clock className="w-4 h-4" />
                                                            Expires: {formatDate(job.expires_at)}
                                                        </span>
                                                    )}
                                                    {job.filename && (
                                                        <span className="flex items-center gap-1">
                                                            <FileText className="w-4 h-4" />
                                                            {job.filename}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex gap-2">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => openEditModal(job)}
                                                    className="text-blue-600 hover:bg-blue-50"
                                                >
                                                    <Edit2 className="w-4 h-4 mr-1" /> Edit
                                                </Button>
                                                {deleteConfirmId === job.id ? (
                                                    <div className="flex gap-2">
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => handleDelete(job.id)}
                                                            className="text-red-600 hover:bg-red-50"
                                                        >
                                                            Confirm
                                                        </Button>
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => setDeleteConfirmId(null)}
                                                        >
                                                            Cancel
                                                        </Button>
                                                    </div>
                                                ) : (
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => setDeleteConfirmId(job.id)}
                                                        className="text-red-600 hover:bg-red-50"
                                                    >
                                                        <Trash2 className="w-4 h-4 mr-1" /> Delete
                                                    </Button>
                                                )}
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })
                    )}
                </div>
            )}

            {activeTab === 'create' && (
                <Card className="border-none shadow-sm rounded-xl bg-white">
                    <CardHeader>
                        <CardTitle className="text-[#1B2559]">Create New Job Posting</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-700">Job Title *</label>
                                <Input
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="e.g. Senior React Developer"
                                    required
                                    className="border-gray-200 focus:border-blue-500"
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-700">Job Description</label>
                                <textarea
                                    className="flex min-h-[150px] w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                    placeholder="Paste job description here..."
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-700">Or Upload JD (PDF/TXT)</label>
                                <div className="flex items-center gap-3">
                                    <div className="flex-1 relative">
                                        <Input
                                            type="file"
                                            accept=".pdf,.txt"
                                            onChange={handleFileChange}
                                            className="cursor-pointer border-gray-200"
                                        />
                                    </div>
                                    <Upload className="h-5 w-5 text-gray-400" />
                                </div>
                                {file && (
                                    <p className="text-sm text-green-600 flex items-center gap-1">
                                        <CheckCircle className="w-4 h-4" /> {file.name}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-700">
                                    <Clock className="w-4 h-4 inline-block mr-1" />
                                    Job Opening Duration (Days)
                                </label>
                                <div className="flex items-center gap-4">
                                    <Input
                                        type="number"
                                        min="1"
                                        max="365"
                                        value={durationDays}
                                        onChange={(e) => setDurationDays(parseInt(e.target.value) || 30)}
                                        className="w-32 border-gray-200 focus:border-blue-500"
                                    />
                                    <span className="text-sm text-gray-500">
                                        Job will expire on: <strong>{new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toLocaleDateString('en-PK', { timeZone: 'Asia/Karachi' })}</strong> (Pakistan Time)
                                    </span>
                                </div>
                                <p className="text-xs text-gray-400">After this duration, candidates cannot apply to this job</p>
                            </div>

                            <div className="flex gap-3">
                                <Button type="submit" disabled={submitting} className="bg-blue-600 hover:bg-blue-700">
                                    {submitting ? (
                                        <>
                                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                            Posting...
                                        </>
                                    ) : (
                                        <>
                                            <Plus className="w-4 h-4 mr-2" /> Post Job
                                        </>
                                    )}
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setActiveTab('list')}
                                >
                                    Cancel
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            )}

            {/* Edit Modal */}
            {editModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between p-6 border-b">
                            <h3 className="text-xl font-bold text-[#1B2559]">Edit Job</h3>
                            <button
                                onClick={() => setEditModalOpen(false)}
                                className="text-gray-400 hover:text-gray-600"
                            >
                                <X className="w-6 h-6" />
                            </button>
                        </div>
                        <div className="p-6 space-y-6">
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-700">Job Title</label>
                                <Input
                                    value={editTitle}
                                    onChange={(e) => setEditTitle(e.target.value)}
                                    className="border-gray-200"
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-700">Job Description</label>
                                <textarea
                                    className="flex min-h-[200px] w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    value={editDescription}
                                    onChange={(e) => setEditDescription(e.target.value)}
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-700">
                                    Extend Duration (Days from now)
                                </label>
                                <Input
                                    type="number"
                                    min="0"
                                    value={editDurationDays}
                                    onChange={(e) => setEditDurationDays(parseInt(e.target.value) || 0)}
                                    className="w-32 border-gray-200"
                                />
                                <p className="text-xs text-gray-400">Set to 0 to remove expiry</p>
                            </div>
                        </div>
                        <div className="flex justify-end gap-3 p-6 border-t bg-gray-50">
                            <Button variant="outline" onClick={() => setEditModalOpen(false)}>
                                Cancel
                            </Button>
                            <Button onClick={handleUpdate} className="bg-blue-600 hover:bg-blue-700">
                                Save Changes
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PostJobs;
