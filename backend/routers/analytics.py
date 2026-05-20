from fastapi import APIRouter, Depends, HTTPException
from typing import List, Dict, Any
from database import db
from models import UserInDB, ResumeInDB, JobDescriptionInDB
from auth import get_current_active_manager, get_current_user
from ai_engine import extract_job_data
from bson import ObjectId

router = APIRouter(
    prefix="/analytics",
    tags=["Analytics"]
)

@router.get("/match/{job_id}", response_model=List[Dict[str, Any]])
async def match_resumes_to_job(
    job_id: str,
    current_user: UserInDB = Depends(get_current_active_manager) # Only managers should run this
):
    # Query Applications for this job
    applications_cursor = db.applications.find({"job_id": job_id})
    
    results = []
    async for app in applications_cursor:
        user = await db.users.find_one({"_id": ObjectId(app["user_id"])})
        candidate_name = user["name"] if user else "Unknown"
        
        # Use stored scores
        macro = app.get("macro_score", 0.0) # 0-10
        micro = app.get("micro_score", 0.0) # 0-10
        raw_feedback = app.get("score_feedback", "")
        
        # Convert to percentage for frontend compatibility
        score_percent = int(macro * 10) # 6.5 -> 65
        
        grade = "D"
        if score_percent >= 90: grade = "A+"
        elif score_percent >= 80: grade = "A"
        elif score_percent >= 70: grade = "B"
        elif score_percent >= 60: grade = "C"
        
        # Parse feedback slightly if possible or just pass full text
        # The frontend expects matched_skills and missing_skills as lists.
        # Since T5 returns text, we will leave them empty or parse if we want.
        # For now, we put the full detailed feedback in 'feedback'.
        
        results.append({
            "resume_id": app.get("resume_id"),
            "application_id": str(app["_id"]),
            "candidate_name": candidate_name,
            "score": score_percent,
            "macro_score": macro,
            "micro_score": micro,
            "grade": grade,
            "status": app.get("status", "pending"),
            "matched_skills": [], # T5 doesn't return list
            "missing_skills": [], 
            "feedback": raw_feedback,
            "recommendations": [] 
        })
            
    # Sort by score desc
    results.sort(key=lambda x: x["score"], reverse=True)
    
    return results

@router.get("/my-results", response_model=List[Dict[str, Any]])
async def get_my_results(current_user: UserInDB = Depends(get_current_user)):
    # Employee can see their own results if they have been matched? 
    # Or maybe just show their own extracted data and general feedback. 
    # Implementation depends on requirements. "View own results & feedback".
    # Typically this means seeing how they match against jobs they applied to. 
    # Since we don't have an "Apply" flow explicitly in requirements (just upload), 
    # we can show matches against all jobs or just raw feedback.
    # Let's returning nothing for now or all jobs? Let's return matches against recent jobs.
    
    # For MVP, maybe just return their profile analysis.
    pass

@router.get("/dashboard-stats", response_model=Dict[str, Any])
async def get_dashboard_stats(current_user: UserInDB = Depends(get_current_active_manager)):
    """Get dashboard statistics for the manager"""
    from datetime import datetime, timezone, timedelta
    
    # Pakistan timezone
    PKT = timezone(timedelta(hours=5))
    now = datetime.now(PKT)
    
    # Count manager's jobs
    total_jobs = await db.jobs.count_documents({"manager_id": current_user.id})
    
    # Count active jobs (not expired)
    jobs_cursor = db.jobs.find({"manager_id": current_user.id})
    active_jobs = 0
    expired_jobs = 0
    job_titles = []
    
    async for job in jobs_cursor:
        expires_at = job.get("expires_at")
        job_titles.append({"name": job.get("title", "Untitled"), "id": str(job["_id"])})
        if expires_at is None:
            active_jobs += 1
        else:
            if expires_at.tzinfo is None:
                expires_at = expires_at.replace(tzinfo=PKT)
            if now > expires_at:
                expired_jobs += 1
            else:
                active_jobs += 1
    
    # Count total resumes in system
    total_resumes = await db.resumes.count_documents({})
    
    return {
        "total_jobs": total_jobs,
        "active_jobs": active_jobs,
        "expired_jobs": expired_jobs,
        "total_candidates": total_resumes,
        "job_titles": job_titles
    }

