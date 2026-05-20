import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../../api/axios';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { FileText, Download, Briefcase, ChevronDown, Users } from 'lucide-react';
import { cn } from '../../lib/utils';

const CandidateList = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [jobs, setJobs] = useState([]);
    const [selectedJobId, setSelectedJobId] = useState(searchParams.get('jobId') || '');
    const [candidates, setCandidates] = useState([]);
    const [loading, setLoading] = useState(false);
    const [loadingJobs, setLoadingJobs] = useState(true);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);

    // Fetch manager's jobs on mount
    useEffect(() => {
        fetchJobs();
    }, []);

    // Fetch candidates when job is selected
    useEffect(() => {
        if (selectedJobId) {
            fetchCandidates(selectedJobId);
            setSearchParams({ jobId: selectedJobId });
        }
    }, [selectedJobId]);

    const fetchJobs = async () => {
        try {
            const res = await api.get('/job/list');
            setJobs(res.data);
            // Auto-select first job if no job selected and jobs exist
            if (!selectedJobId && res.data.length > 0) {
                setSelectedJobId(res.data[0].id);
            }
        } catch (error) {
            console.error("Error fetching jobs", error);
        } finally {
            setLoadingJobs(false);
        }
    };

    const fetchCandidates = async (jobId) => {
        setLoading(true);
        try {
            const res = await api.get(`/analytics/match/${jobId}`);
            setCandidates(res.data);
        } catch (error) {
            console.error("Error fetching candidates", error);
        } finally {
            setLoading(false);
        }
    };

    const handleJobSelect = (jobId) => {
        setSelectedJobId(jobId);
        setIsDropdownOpen(false);
    };

    const updateCandidateStatus = async (applicationId, newStatus) => {
        try {
            await api.put(`/application/${applicationId}/feedback`, {
                status: newStatus,
                feedback: null
            });
            // Refresh candidates list
            if (selectedJobId) {
                fetchCandidates(selectedJobId);
            }
        } catch (error) {
            console.error("Error updating status", error);
        }
    };

    const getGradeColor = (grade) => {
        if (grade === 'A+' || grade === 'A') return 'text-green-600 bg-green-50';
        if (grade === 'B') return 'text-blue-600 bg-blue-50';
        if (grade === 'C') return 'text-yellow-600 bg-yellow-50';
        return 'text-red-600 bg-red-50';
    };

    const getScoreBarColor = (score) => {
        if (score >= 80) return 'bg-green-500';
        if (score >= 60) return 'bg-blue-500';
        if (score >= 40) return 'bg-yellow-500';
        return 'bg-red-500';
    };

    const selectedJob = jobs.find(j => j.id === selectedJobId);

    return (
        <div className="space-y-6">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight text-[#1B2559]">Candidate Analysis</h2>
                    <p className="text-gray-500 mt-1">AI-powered skill matching and grading</p>
                </div>
                <Button variant="outline" className="bg-blue-50 text-blue-600 border-blue-100 hover:bg-blue-100">
                    <Download className="mr-2 h-4 w-4" /> Export Report
                </Button>
            </div>

            {/* Job Selection Dropdown */}
            <Card className="border-none shadow-sm rounded-xl bg-white">
                <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                        <Briefcase className="h-5 w-5 text-blue-600" />
                        <div className="flex-1 relative">
                            <label className="text-sm font-medium text-gray-500 mb-1 block">Select Job to Analyze</label>
                            {loadingJobs ? (
                                <div className="h-10 bg-gray-100 rounded-lg animate-pulse"></div>
                            ) : jobs.length === 0 ? (
                                <div className="text-gray-500 py-2">No jobs created yet. <a href="/jobs" className="text-blue-600 hover:underline">Create a job first</a></div>
                            ) : (
                                <div className="relative">
                                    <button
                                        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg hover:border-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                    >
                                        <span className="font-medium text-[#1B2559]">
                                            {selectedJob ? selectedJob.title : 'Choose a job...'}
                                        </span>
                                        <ChevronDown className={cn("h-5 w-5 text-gray-400 transition-transform", isDropdownOpen && "rotate-180")} />
                                    </button>

                                    {isDropdownOpen && (
                                        <div className="absolute z-10 w-full mt-2 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-auto">
                                            {jobs.map((job) => (
                                                <button
                                                    key={job.id}
                                                    onClick={() => handleJobSelect(job.id)}
                                                    className={cn(
                                                        "w-full text-left px-4 py-3 hover:bg-blue-50 transition-colors border-b border-gray-100 last:border-0",
                                                        job.id === selectedJobId && "bg-blue-50 text-blue-700"
                                                    )}
                                                >
                                                    <div className="font-medium">{job.title}</div>
                                                    <div className="text-xs text-gray-400 mt-0.5">
                                                        Created: {new Date(job.uploaded_at).toLocaleDateString()}
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Candidates List */}
            {!selectedJobId ? (
                <Card className="border-none shadow-sm rounded-xl bg-white">
                    <CardContent className="p-12 text-center">
                        <Users className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-gray-600 mb-2">Select a Job to View Candidates</h3>
                        <p className="text-gray-400">Choose a job from the dropdown above to see AI-matched candidates</p>
                    </CardContent>
                </Card>
            ) : loading ? (
                <Card className="border-none shadow-sm rounded-xl bg-white">
                    <CardContent className="p-12 text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                        <h3 className="text-lg font-medium text-gray-600">Analyzing Candidates with AI...</h3>
                        <p className="text-gray-400 mt-2">This may take a moment while we compare skills</p>
                    </CardContent>
                </Card>
            ) : candidates.length > 0 ? (
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-500">
                            <span className="font-semibold text-[#1B2559]">{candidates.length}</span> candidates found, sorted by match score
                        </p>
                    </div>
                    {candidates.map((candidate, index) => (
                        <Card
                            key={candidate.resume_id}
                            className={cn(
                                "border-l-4 border-none shadow-sm rounded-xl bg-white overflow-hidden",
                                candidate.score >= 80 ? 'border-l-green-500' :
                                    candidate.score >= 60 ? 'border-l-blue-500' :
                                        candidate.score >= 40 ? 'border-l-yellow-500' : 'border-l-red-500'
                            )}
                        >
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold">
                                        {index + 1}
                                    </div>
                                    <div>
                                        <CardTitle className="text-xl text-[#1B2559]">{candidate.candidate_name}</CardTitle>
                                        <div className="flex items-center gap-3 mt-1">
                                            <span className="text-sm text-gray-500">Match Score:</span>
                                            <div className="flex items-center gap-2">
                                                <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                                                    <div
                                                        className={cn("h-full rounded-full transition-all", getScoreBarColor(candidate.score))}
                                                        style={{ width: `${candidate.score}%` }}
                                                    ></div>
                                                </div>
                                                <span className="font-bold text-[#1B2559]">{candidate.score}%</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className={cn("text-3xl font-bold px-4 py-2 rounded-lg", getGradeColor(candidate.grade))}>
                                    {candidate.grade}
                                </div>
                            </CardHeader>
                            <CardContent>

                                <div className="mt-4 bg-gradient-to-r from-gray-50 to-blue-50 p-4 rounded-lg">
                                    <h4 className="font-semibold mb-1 text-sm text-[#1B2559]">AI Feedback</h4>
                                    <p className="text-sm text-gray-600">{candidate.feedback}</p>

                                    {candidate.recommendations && candidate.recommendations.length > 0 && (
                                        <div className="mt-3 pt-3 border-t border-gray-200">
                                            <h5 className="text-xs font-semibold uppercase text-blue-600 mb-2">Recommended Learning</h5>
                                            <ul className="space-y-1">
                                                {candidate.recommendations.map((rec, idx) => (
                                                    <li key={idx} className="text-sm text-gray-600 flex items-start gap-2">
                                                        <span className="text-blue-500 mt-1">•</span>
                                                        <span>{rec}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </div>

                                {/* Status Action Buttons */}
                                <div className="mt-4 pt-4 border-t border-gray-200">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-medium text-gray-500">Update Status:</span>
                                            <span className={cn(
                                                "px-2 py-1 rounded text-xs font-medium",
                                                candidate.status === 'shortlisted' ? 'bg-green-100 text-green-700' :
                                                    candidate.status === 'rejected' ? 'bg-red-100 text-red-700' :
                                                        'bg-yellow-100 text-yellow-700'
                                            )}>
                                                Current: {candidate.status?.charAt(0).toUpperCase() + candidate.status?.slice(1) || 'Pending'}
                                            </span>
                                        </div>
                                        <div className="flex gap-2">
                                            <Button
                                                size="sm"
                                                variant={candidate.status === 'pending' ? 'default' : 'outline'}
                                                className={cn(
                                                    "text-xs",
                                                    candidate.status === 'pending'
                                                        ? 'bg-yellow-500 hover:bg-yellow-600 text-white'
                                                        : 'border-yellow-300 text-yellow-700 hover:bg-yellow-50'
                                                )}
                                                onClick={() => updateCandidateStatus(candidate.application_id, 'pending')}
                                            >
                                                Pending
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant={candidate.status === 'shortlisted' ? 'default' : 'outline'}
                                                className={cn(
                                                    "text-xs",
                                                    candidate.status === 'shortlisted'
                                                        ? 'bg-green-500 hover:bg-green-600 text-white'
                                                        : 'border-green-300 text-green-700 hover:bg-green-50'
                                                )}
                                                onClick={() => updateCandidateStatus(candidate.application_id, 'shortlisted')}
                                            >
                                                Shortlisted
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant={candidate.status === 'rejected' ? 'default' : 'outline'}
                                                className={cn(
                                                    "text-xs",
                                                    candidate.status === 'rejected'
                                                        ? 'bg-red-500 hover:bg-red-600 text-white'
                                                        : 'border-red-300 text-red-700 hover:bg-red-50'
                                                )}
                                                onClick={() => updateCandidateStatus(candidate.application_id, 'rejected')}
                                            >
                                                Rejected
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            ) : (
                <Card className="border-none shadow-sm rounded-xl bg-white">
                    <CardContent className="p-12 text-center">
                        <FileText className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-gray-600 mb-2">No Candidates Found</h3>
                        <p className="text-gray-400">No resumes have been uploaded yet to match against this job</p>
                    </CardContent>
                </Card>
            )}
        </div>
    );
};

export default CandidateList;
