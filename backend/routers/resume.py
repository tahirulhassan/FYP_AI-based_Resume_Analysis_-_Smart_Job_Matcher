from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status
from typing import List
import shutil
import os
from datetime import datetime
from database import db
from models import UserInDB, ResumeInDB, ResumeExtraction
from auth import get_current_active_employee
from ai_engine import extract_resume_data

router = APIRouter(
    prefix="/resume",
    tags=["Resume"]
)

UPLOAD_DIR = "uploads/resumes"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("/upload", response_model=ResumeInDB)
async def upload_resume(
    file: UploadFile = File(...),
    current_user: UserInDB = Depends(get_current_active_employee)
):
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")
    
    file_location = f"{UPLOAD_DIR}/{current_user.id}_{datetime.utcnow().timestamp()}_{file.filename}"
    
    with open(file_location, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    # Trigger AI Extraction
    extracted_data = await extract_resume_data(file_location)
    
    resume_entry = {
        "filename": file.filename,
        "content_type": file.content_type,
        "uploaded_at": datetime.utcnow(),
        "user_id": current_user.id,
        "extracted_data": extracted_data
    }
    
    result = await db.resumes.insert_one(resume_entry)
    resume_entry["id"] = str(result.inserted_id)
    
    return resume_entry

@router.get("/my-resumes", response_model=List[ResumeInDB])
async def get_my_resumes(current_user: UserInDB = Depends(get_current_active_employee)):
    resumes = []
    cursor = db.resumes.find({"user_id": current_user.id})
    async for document in cursor:
        document["id"] = str(document["_id"])
        resumes.append(document)
    return resumes
