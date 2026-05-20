from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict, Any
from enum import Enum
from datetime import datetime

class UserRole(str, Enum):
    MANAGER = "manager"
    EMPLOYEE = "employee"

class UserBase(BaseModel):
    name: str
    email: EmailStr
    role: UserRole

class UserCreate(UserBase):
    password: str

class UserInDB(UserBase):
    id: str
    hashed_password: str
    created_at: datetime

    class Config:
        populate_by_name = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None
    role: Optional[str] = None

# Resume Models
class ResumeBase(BaseModel):
    filename: str
    content_type: str
    uploaded_at: datetime = Field(default_factory=datetime.utcnow)
    
class ResumeExtraction(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    skills: List[str] = []
    experience: List[Dict[str, Any]] = []
    education: List[Dict[str, Any]] = []
    projects: List[Dict[str, Any]] = []

class ResumeInDB(ResumeBase):
    id: str
    user_id: str
    extracted_data: Optional[ResumeExtraction] = None

# Job Description Models
class JobDescriptionBase(BaseModel):
    title: str
    description: str
    filename: Optional[str] = None
    uploaded_at: datetime = Field(default_factory=datetime.utcnow)
    expires_at: Optional[datetime] = None  # Job application deadline (Pakistan timezone)

class JobDescriptionInDB(JobDescriptionBase):
    id: str
    manager_id: str
    is_expired: bool = False  # Computed field

# Application Models
class ApplicationStatus(str, Enum):
    PENDING = "pending"
    SHORTLISTED = "shortlisted"
    REJECTED = "rejected"

class ApplicationBase(BaseModel):
    job_id: str
    resume_id: str
    applied_at: datetime = Field(default_factory=datetime.utcnow)
    status: ApplicationStatus = ApplicationStatus.PENDING

class ApplicationInDB(ApplicationBase):
    id: str
    user_id: str
    job_title: Optional[str] = None
    feedback: Optional[str] = None
    macro_score: float = 0.0
    micro_score: float = 0.0
    score_feedback: Optional[str] = None # Detailed feedback from AI

# Notification Models
class NotificationInDB(BaseModel):
    id: str
    user_id: str  # Manager who receives notification
    message: str
    type: str  # 'application', 'system', etc.
    is_read: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)
    related_job_id: Optional[str] = None
    related_application_id: Optional[str] = None
