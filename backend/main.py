from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import auth, resume, job, analytics, application

app = FastAPI(title="SmartJob AI Resume Screener")

origins = [
    "http://localhost:5173", # Vite default
    "http://localhost:3000",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)

app.include_router(auth.router)
app.include_router(resume.router)
app.include_router(job.router)
app.include_router(analytics.router)
app.include_router(application.router)

@app.get("/")
def read_root():
    return {"message": "Welcome to SmartJob API"}
