from fastapi import APIRouter, Depends, HTTPException, status, Body, UploadFile, File
from typing import List, Dict, Any, Optional
from datetime import datetime, timezone, timedelta
from database import db
from models import UserInDB, ApplicationInDB, NotificationInDB, ApplicationStatus
from auth import get_current_active_employee, get_current_active_manager, get_current_user
from bson import ObjectId

router = APIRouter(
    prefix="/application",
    tags=["Job Applications"]
)

# Pakistan timezone
PKT = timezone(timedelta(hours=5))

def get_pakistan_time():
    return datetime.now(PKT)

def is_job_expired(expires_at: Optional[datetime]) -> bool:
    if expires_at is None:
        return False
    now = get_pakistan_time()
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=PKT)
    return now > expires_at

@router.post("/apply/{job_id}")
async def apply_to_job(
    job_id: str,
    file: UploadFile = File(...),
    current_user: UserInDB = Depends(get_current_active_employee)
):
    """Employee applies to a job with a fresh resume"""
    import shutil
    import os
    from ai_engine import extract_resume_data, evaluate_resume_hf, get_pdf_text
    
    # Validate file
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")
    
    # Get the job
    job = await db.jobs.find_one({"_id": ObjectId(job_id)})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # Check if job is expired
    if is_job_expired(job.get("expires_at")):
        raise HTTPException(status_code=400, detail="This job is no longer accepting applications")
    
    # Check if already applied
    existing = await db.applications.find_one({
        "job_id": job_id,
        "user_id": current_user.id
    })
    if existing:
        raise HTTPException(status_code=400, detail="You have already applied to this job")
    
    # Save uploaded resume
    UPLOAD_DIR = "uploads/resumes"
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    file_location = f"{UPLOAD_DIR}/{current_user.id}_{get_pakistan_time().timestamp()}_{file.filename}"
    
    with open(file_location, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Extract resume data using AI (Existing extraction)
    extracted_data = await extract_resume_data(file_location)
    
    # CALCULATE SCORES using Hugging Face Model
    resume_text = await get_pdf_text(file_location)
    job_description = job.get("description", "")
    scoring_result = await evaluate_resume_hf(resume_text, job_description)
    
    # Save resume to database
    resume_entry = {
        "filename": file.filename,
        "content_type": file.content_type,
        "uploaded_at": get_pakistan_time(),
        "user_id": current_user.id,
        "extracted_data": extracted_data,
        "for_job_id": job_id  # Link resume to specific job application
    }
    resume_result = await db.resumes.insert_one(resume_entry)
    resume_id = str(resume_result.inserted_id)
    
    # Create application
    application = {
        "job_id": job_id,
        "user_id": current_user.id,
        "resume_id": resume_id,
        "applied_at": get_pakistan_time(),
        "status": "pending",
        "job_title": job.get("title", ""),
        "feedback": None,
        "macro_score": scoring_result.get("macro_score", 0.0),
        "micro_score": scoring_result.get("micro_score", 0.0),
        "score_feedback": scoring_result.get("score_feedback", "Pending Analysis")
    }
    
    result = await db.applications.insert_one(application)
    application_id = str(result.inserted_id)
    
    # Create notification for manager
    notification = {
        "user_id": job["manager_id"],
        "message": f"New application received for '{job.get('title', 'Job')}' from {current_user.name}",
        "type": "application",
        "is_read": False,
        "created_at": get_pakistan_time(),
        "related_job_id": job_id,
        "related_application_id": application_id
    }
    await db.notifications.insert_one(notification)
    
    return {"message": "Application submitted successfully", "application_id": application_id}

@router.get("/my-applications", response_model=List[Dict[str, Any]])
async def get_my_applications(current_user: UserInDB = Depends(get_current_active_employee)):
    """Get employee's job applications with feedback"""
    applications = []
    cursor = db.applications.find({"user_id": current_user.id})
    async for app in cursor:
        app["id"] = str(app["_id"])
        del app["_id"]  # Remove ObjectId to avoid serialization error
        # Get job details
        job = await db.jobs.find_one({"_id": ObjectId(app["job_id"])})
        if job:
            app["job_title"] = job.get("title", "Unknown")
            app["job_description"] = job.get("description", "")[:200]
        applications.append(app)
    return applications

@router.get("/job/{job_id}/applications", response_model=List[Dict[str, Any]])
async def get_job_applications(
    job_id: str,
    current_user: UserInDB = Depends(get_current_active_manager)
):
    """Manager views applications for their job"""
    # Verify job belongs to manager
    job = await db.jobs.find_one({"_id": ObjectId(job_id), "manager_id": current_user.id})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    applications = []
    cursor = db.applications.find({"job_id": job_id})
    async for app in cursor:
        app["id"] = str(app["_id"])
        del app["_id"]  # Remove ObjectId
        # Get applicant details
        user = await db.users.find_one({"_id": ObjectId(app["user_id"])})
        if user:
            app["applicant_name"] = user.get("name", "Unknown")
            app["applicant_email"] = user.get("email", "")
        applications.append(app)
    return applications

@router.put("/{application_id}/feedback")
async def update_application_feedback(
    application_id: str,
    status: str = Body(...),
    feedback: str = Body(None),
    current_user: UserInDB = Depends(get_current_active_manager)
):
    """Manager provides feedback on application"""
    # Get application
    application = await db.applications.find_one({"_id": ObjectId(application_id)})
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    # Verify job belongs to manager
    job = await db.jobs.find_one({"_id": ObjectId(application["job_id"]), "manager_id": current_user.id})
    if not job:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Update application
    await db.applications.update_one(
        {"_id": ObjectId(application_id)},
        {"$set": {"status": status, "feedback": feedback}}
    )
    
    # Notify employee
    notification = {
        "user_id": application["user_id"],
        "message": f"Your application for '{job.get('title', 'Job')}' has been {status}",
        "type": "feedback",
        "is_read": False,
        "created_at": get_pakistan_time(),
        "related_job_id": application["job_id"],
        "related_application_id": application_id
    }
    await db.notifications.insert_one(notification)
    
    return {"message": "Feedback updated successfully"}

# Notifications endpoints
@router.get("/notifications", response_model=List[Dict[str, Any]])
async def get_notifications(current_user: UserInDB = Depends(get_current_user)):
    """Get user's notifications"""
    notifications = []
    cursor = db.notifications.find({"user_id": current_user.id}).sort("created_at", -1).limit(50)
    async for notif in cursor:
        notif["id"] = str(notif["_id"])
        del notif["_id"]  # Remove ObjectId
        notifications.append(notif)
    return notifications

@router.get("/notifications/unread-count")
async def get_unread_count(current_user: UserInDB = Depends(get_current_user)):
    """Get count of unread notifications"""
    count = await db.notifications.count_documents({"user_id": current_user.id, "is_read": False})
    return {"count": count}

@router.put("/notifications/{notification_id}/read")
async def mark_notification_read(
    notification_id: str,
    current_user: UserInDB = Depends(get_current_user)
):
    """Mark notification as read"""
    await db.notifications.update_one(
        {"_id": ObjectId(notification_id), "user_id": current_user.id},
        {"$set": {"is_read": True}}
    )
    return {"message": "Marked as read"}

@router.put("/notifications/mark-all-read")
async def mark_all_read(current_user: UserInDB = Depends(get_current_user)):
    """Mark all notifications as read"""
    await db.notifications.update_many(
        {"user_id": current_user.id},
        {"$set": {"is_read": True}}
    )
    return {"message": "All notifications marked as read"}
