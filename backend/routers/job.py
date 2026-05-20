from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status, Body
from typing import List, Optional
import os
import shutil
from datetime import datetime, timedelta, timezone
from database import db
from models import UserInDB, JobDescriptionInDB
from auth import get_current_active_manager
from ai_engine import extract_job_data
from bson import ObjectId

router = APIRouter(
    prefix="/job",
    tags=["Job Description"]
)

UPLOAD_DIR = "uploads/jobs"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# Pakistan timezone (UTC+5)
PKT = timezone(timedelta(hours=5))

def get_pakistan_time():
    """Get current time in Pakistan timezone"""
    return datetime.now(PKT)

def is_job_expired(expires_at: Optional[datetime]) -> bool:
    """Check if job has expired based on Pakistan timezone"""
    if expires_at is None:
        return False
    now = get_pakistan_time()
    # Make expires_at timezone-aware if it isn't
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=PKT)
    return now > expires_at

@router.post("/upload", response_model=JobDescriptionInDB)
async def upload_job_description(
    title: str = Body(...),
    file: Optional[UploadFile] = File(None),
    description_text: Optional[str] = Body(None),
    duration_days: Optional[int] = Body(None),  # Job duration in days
    current_user: UserInDB = Depends(get_current_active_manager)
):
    if not file and not description_text:
        raise HTTPException(status_code=400, detail="Either file or description text must be provided")

    final_description = ""
    filename = None
    
    if file:
        filename = file.filename
        file_location = f"{UPLOAD_DIR}/{current_user.id}_{datetime.utcnow().timestamp()}_{filename}"
         # Save file
        with open(file_location, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        # Extract text based on file type
        if filename.endswith(".pdf"):
             from langchain_community.document_loaders import PyPDFLoader
             loader = PyPDFLoader(file_location)
             docs = loader.load()
             final_description = "\n".join([doc.page_content for doc in docs])
        elif filename.endswith(".txt"):
            with open(file_location, "r", encoding="utf-8") as f:
                final_description = f.read()
        else:
             raise HTTPException(status_code=400, detail="Only PDF or TXT files allowed")
    else:
        final_description = description_text

    # Calculate expiry date in Pakistan timezone
    expires_at = None
    if duration_days and duration_days > 0:
        expires_at = get_pakistan_time() + timedelta(days=duration_days)
    
    job_entry = {
         "title": title,
         "description": final_description,
         "filename": filename,
         "uploaded_at": get_pakistan_time(),
         "manager_id": current_user.id,
         "expires_at": expires_at
    }
    
    result = await db.jobs.insert_one(job_entry)
    job_entry["id"] = str(result.inserted_id)
    job_entry["is_expired"] = is_job_expired(expires_at)
    
    return job_entry

@router.get("/list", response_model=List[JobDescriptionInDB])
async def list_jobs(current_user: UserInDB = Depends(get_current_active_manager)):
    jobs = []
    cursor = db.jobs.find({"manager_id": current_user.id})
    async for document in cursor:
        document["id"] = str(document["_id"])
        document["is_expired"] = is_job_expired(document.get("expires_at"))
        jobs.append(document)
    return jobs

@router.get("/{job_id}", response_model=JobDescriptionInDB)
async def get_job(
    job_id: str,
    current_user: UserInDB = Depends(get_current_active_manager)
):
    job = await db.jobs.find_one({"_id": ObjectId(job_id), "manager_id": current_user.id})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    job["id"] = str(job["_id"])
    job["is_expired"] = is_job_expired(job.get("expires_at"))
    return job

@router.put("/{job_id}", response_model=JobDescriptionInDB)
async def update_job(
    job_id: str,
    title: Optional[str] = Body(None),
    description_text: Optional[str] = Body(None),
    duration_days: Optional[int] = Body(None),
    current_user: UserInDB = Depends(get_current_active_manager)
):
    from ai_engine import evaluate_resume_hf, get_pdf_text
    
    # Check if job exists and belongs to current manager
    job = await db.jobs.find_one({"_id": ObjectId(job_id), "manager_id": current_user.id})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    update_data = {}
    description_changed = False
    
    if title:
        update_data["title"] = title
    if description_text:
        update_data["description"] = description_text
        description_changed = True
    if duration_days is not None:
        if duration_days > 0:
            update_data["expires_at"] = get_pakistan_time() + timedelta(days=duration_days)
        else:
            update_data["expires_at"] = None  # Remove expiry
    
    if update_data:
        await db.jobs.update_one({"_id": ObjectId(job_id)}, {"$set": update_data})
    
    # Re-evaluate all applications if description changed
    if description_changed:
        new_description = description_text
        applications_cursor = db.applications.find({"job_id": job_id})
        
        async for application in applications_cursor:
            try:
                # Get resume to extract text
                resume = await db.resumes.find_one({"_id": ObjectId(application["resume_id"])})
                if resume:
                    # Find the resume file path
                    user_id = application["user_id"]
                    # Re-extract resume text from file
                    import os
                    resume_dir = "uploads/resumes"
                    resume_files = [f for f in os.listdir(resume_dir) if f.startswith(f"{user_id}_")]
                    
                    if resume_files:
                        # Get most recent file for this user
                        resume_file = sorted(resume_files)[-1]
                        file_path = os.path.join(resume_dir, resume_file)
                        
                        resume_text = await get_pdf_text(file_path)
                        scoring_result = await evaluate_resume_hf(resume_text, new_description)
                        
                        # Update application scores
                        await db.applications.update_one(
                            {"_id": application["_id"]},
                            {"$set": {
                                "macro_score": scoring_result.get("macro_score", 0.0),
                                "micro_score": scoring_result.get("micro_score", 0.0),
                                "score_feedback": scoring_result.get("score_feedback", "Re-evaluated")
                            }}
                        )
                        print(f"Re-evaluated application {application['_id']}")
            except Exception as e:
                print(f"Error re-evaluating application {application.get('_id')}: {e}")
    
    # Fetch updated job
    updated_job = await db.jobs.find_one({"_id": ObjectId(job_id)})
    updated_job["id"] = str(updated_job["_id"])
    updated_job["is_expired"] = is_job_expired(updated_job.get("expires_at"))
    
    return updated_job

@router.delete("/{job_id}")
async def delete_job(
    job_id: str,
    current_user: UserInDB = Depends(get_current_active_manager)
):
    # Check if job exists and belongs to current manager
    job = await db.jobs.find_one({"_id": ObjectId(job_id), "manager_id": current_user.id})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    await db.jobs.delete_one({"_id": ObjectId(job_id)})
    
    return {"message": "Job deleted successfully"}

@router.get("/active/list", response_model=List[JobDescriptionInDB])
async def list_active_jobs():
    """List all non-expired jobs (for candidates to view)"""
    jobs = []
    cursor = db.jobs.find({})
    async for document in cursor:
        expires_at = document.get("expires_at")
        if not is_job_expired(expires_at):
            document["id"] = str(document["_id"])
            document["is_expired"] = False
            jobs.append(document)
    return jobs
