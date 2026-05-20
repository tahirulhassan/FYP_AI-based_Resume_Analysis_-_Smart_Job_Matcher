import os
import json
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_groq import ChatGroq
from langchain_core.prompts import PromptTemplate
from langchain_core.output_parsers import JsonOutputParser
from pydantic import BaseModel, Field
from typing import List, Dict, Any

from dotenv import load_dotenv

load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")

llm = ChatGroq(
    temperature=0,
    model_name="llama-3.3-70b-versatile",
    groq_api_key=GROQ_API_KEY
)

# Define the data structure for the resume
class ResumeStructure(BaseModel):
    name: str = Field(description="Full name of the candidate")
    email: str = Field(description="Email address")
    phone: str = Field(description="Phone number")
    address: str = Field(description="Address or location")
    skills: List[str] = Field(description="List of technical and soft skills")
    experience: List[Dict[str, Any]] = Field(description="List of work experiences with title, company, dates, and description")
    education: List[Dict[str, Any]] = Field(description="List of educational background")
    certifications: List[str] = Field(description="List of certifications")
    projects: List[Dict[str, Any]] = Field(description="List of projects")

parser = JsonOutputParser(pydantic_object=ResumeStructure)

resume_extraction_prompt = PromptTemplate(
    template="""
    You are an expert resume parser. Extract the following information from the resume text provided below.
    Return ONLY a valid JSON object. Do not add any markdown formatting or extra text.
    
    Resume Text:
    {text}
    
    {format_instructions}
    """,
    input_variables=["text"],
    partial_variables={"format_instructions": parser.get_format_instructions()},
)

chain = resume_extraction_prompt | llm | parser

async def extract_resume_data(file_path: str) -> dict:
    try:
        loader = PyPDFLoader(file_path)
        docs = loader.load()
        
        # Merge all pages
        full_text = "\n".join([doc.page_content for doc in docs])
        
        # Split text if it's too long (though for resumes, usually fit in context, but good practice)
        text_splitter = RecursiveCharacterTextSplitter(chunk_size=4000, chunk_overlap=200)
        splits = text_splitter.split_text(full_text)
        
        # For simplicity in this demo, we'll feed the combined text if it fits, 
        # or just the first few chunks if it's huge. LLaMA 70B has a decent context window.
        # Let's concatenate up to a reasonable limit to ensure we capture most info.
        
        processed_text = full_text[:15000] # Truncate if extremely large
        
        result = chain.invoke({"text": processed_text})
        return result
        
    except Exception as e:
        print(f"Error extracting resume data: {e}")
        return {}

# Job Description Parser
class JobDescriptionStructure(BaseModel):
    title: str = Field(description="Job Title")
    skills_required: List[str] = Field(description="List of required technical and soft skills")
    responsibilities: List[str] = Field(description="List of job responsibilities")

jd_parser = JsonOutputParser(pydantic_object=JobDescriptionStructure)

jd_prompt = PromptTemplate(
    template="""
    You are an expert HR assistant. Extract the job title, required skills, and responsibilities from the job description below.
    Return ONLY a valid JSON object.
    
    Job Description:
    {text}
    
    {format_instructions}
    """,
    input_variables=["text"],
    partial_variables={"format_instructions": jd_parser.get_format_instructions()},
)

jd_chain = jd_prompt | llm | jd_parser

async def extract_job_data(text: str) -> dict:
    try:
        result = jd_chain.invoke({"text": text})
        return result
    except Exception as e:
        print(f"Error extracting JD data: {e}")
        return {}

# Skill Matching Logic Removed (Replaced by Hugging Face Model)

from peft import AutoPeftModelForSeq2SeqLM
from transformers import AutoTokenizer
import torch
import re

# Global model and tokenizer to avoid reloading on every request
inference_model = None
tokenizer = None
device = None

def load_model():
    global inference_model, tokenizer, device
    if inference_model is None:
        print("Loading Resume Scorer Model from local PEFT checkpoint...")
        try:
            # Determine device and dtype based on CUDA availability
            if torch.cuda.is_available():
                device = "cuda"
                dtype = torch.float16
                print("CUDA available, using GPU with float16")
            else:
                device = "cpu"
                dtype = torch.float32
                print("CUDA not available, using CPU with float32")
            
            inference_model = AutoPeftModelForSeq2SeqLM.from_pretrained(
                "../flan-t5-small-resume-scorer-final",
                device_map="auto" if torch.cuda.is_available() else None,
                torch_dtype=dtype
            )
            
            if not torch.cuda.is_available():
                inference_model = inference_model.to(device)
            
            inference_model.eval()
            
            tokenizer = AutoTokenizer.from_pretrained("../flan-t5-small-resume-scorer-final")
            if tokenizer.pad_token is None:
                tokenizer.pad_token = tokenizer.eos_token
            
            print("Model loaded successfully.")
        except Exception as e:
            print(f"Error loading model: {e}")
            inference_model = None
            tokenizer = None
    return inference_model, tokenizer

async def get_pdf_text(file_path: str) -> str:
    try:
        loader = PyPDFLoader(file_path)
        docs = loader.load()
        full_text = "\n".join([doc.page_content for doc in docs])
        return full_text
    except Exception as e:
        print(f"Error reading PDF: {e}")
        return ""

async def evaluate_resume_hf(resume_text: str, job_description: str) -> dict:
    global device
    local_model, local_tokenizer = load_model()
    
    # Ensure device is set
    if device is None:
        device = "cuda" if torch.cuda.is_available() else "cpu"
    
    if not local_model or not local_tokenizer:
         return {
            "macro_score": 0.0,
            "micro_score": 0.0,
            "score_feedback": "Error: Model failed to load locally.",
            "raw_output": "Model load failure"
        }

    # Construct the prompt
    prompt = f"""You are an expert resume evaluator. Evaluate how well the resume matches the job description.

Output exactly in this format:
Macro Score: X.XX/10.00 (overall fit)
Micro Score: X.XX/10.00 (exact skills match)

Feedback:
- Strengths (matching requirements)
- Gaps (missing requirements)
- Overall recommendation

Examples:

Example 1:
Job Description: Python Developer needed. Requires Python, Django, PostgreSQL, AWS.
Resume: Expert in Python, Flask, MySQL. Deployed on Heroku.
Output:
Macro Score: 6.50/10.00
Micro Score: 4.20/10.00

Feedback:
- Strengths: Strong Python experience; Flask is similar to Django
- Gaps: No Django or PostgreSQL; AWS missing (Heroku used instead)
- Overall recommendation: Partial fit – good base but needs specific framework/DB/cloud experience

Example 2:
Job Description: Data Analyst role. Requires SQL, Excel, Tableau, statistics knowledge.
Resume: Advanced SQL user, built dashboards in Tableau, statistics degree, Excel expert.
Output:
Macro Score: 9.80/10.00
Micro Score: 9.50/10.00

Feedback:
- Strengths: Direct matches on SQL, Tableau, Excel; strong statistics background
- Gaps: None major
- Overall recommendation: Excellent fit – highly qualified

Now evaluate this one:

Job Description:
{job_description}


Resume:
{resume_text}
"""

    try:
        # Tokenize input
        inputs = local_tokenizer(prompt, return_tensors="pt", truncation=True, max_length=1024).to(device)

        # Run inference using the PEFT model
        outputs = local_model.generate(
            **inputs,
            max_new_tokens=512,
            temperature=0.7,
            do_sample=True,
            pad_token_id=local_tokenizer.pad_token_id
        )
        
        generated_text = local_tokenizer.decode(outputs[0], skip_special_tokens=True)
        
        # Parse the output
        macro_match = re.search(r"Macro Score:\s*([\d\.]+)", generated_text)
        micro_match = re.search(r"Micro Score:\s*([\d\.]+)", generated_text)
        
        macro_score = float(macro_match.group(1)) if macro_match else 0.0
        micro_score = float(micro_match.group(1)) if micro_match else 0.0
        
        feedback_start = generated_text.find("Feedback:")
        feedback = generated_text[feedback_start:] if feedback_start != -1 else generated_text

        return {
            "macro_score": macro_score,
            "micro_score": micro_score,
            "score_feedback": feedback,
            "raw_output": generated_text
        }

    except Exception as e:
        print(f"Error in evaluate_resume_hf: {e}")
        return {
            "macro_score": 0.0,
            "micro_score": 0.0,
            "score_feedback": f"Error from AI Model: {str(e)}",
            "raw_output": str(e)
        }


