from fastapi import FastAPI, APIRouter, Depends, HTTPException, status, UploadFile, File, Form, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import csv
import io

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'lms-secret-key-2024')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

app = FastAPI(title="School LMS API")
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ============== MODELS ==============

class UserBase(BaseModel):
    name: str
    email: EmailStr
    role: str = Field(..., pattern="^(admin|head_teacher|teacher|student)$")
    class_id: Optional[str] = None

class UserCreate(UserBase):
    password: str

class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    role: Optional[str] = None
    class_id: Optional[str] = None
    password: Optional[str] = None

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    role: str
    class_id: Optional[str] = None
    created_at: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class LoginResponse(BaseModel):
    token: str
    user: UserResponse

class ClassBase(BaseModel):
    grade: int = Field(..., ge=7, le=12)
    section: str = Field(..., pattern="^[A-H]$")

class ClassResponse(BaseModel):
    id: str
    grade: int
    section: str
    name: str

class SubjectBase(BaseModel):
    name: str
    class_id: str

class SubjectResponse(BaseModel):
    id: str
    name: str
    class_id: str
    class_name: Optional[str] = None

class TeacherSubjectAssign(BaseModel):
    teacher_id: str
    subject_id: str

class LectureCreate(BaseModel):
    title: str
    subject_id: str

class LectureResponse(BaseModel):
    id: str
    title: str
    subject_id: str
    subject_name: Optional[str] = None
    video_url: str
    thumbnail_url: str
    uploaded_by: str
    uploaded_by_name: Optional[str] = None
    created_at: str
    watched: Optional[bool] = None

class LectureViewCreate(BaseModel):
    pass

class LectureViewResponse(BaseModel):
    id: str
    lecture_id: str
    student_id: str
    student_name: Optional[str] = None
    watched_at: str

class DoubtBase(BaseModel):
    question: str

class DoubtResponse(BaseModel):
    id: str
    lecture_id: str
    student_id: str
    student_name: Optional[str] = None
    question: str
    answer: Optional[str] = None
    resolved: bool
    created_at: str
    answered_at: Optional[str] = None
    answered_by: Optional[str] = None
    answered_by_name: Optional[str] = None

class AnswerDoubt(BaseModel):
    answer: str

class DashboardStats(BaseModel):
    total_teachers: int
    total_students: int
    total_classes: int
    total_lectures: int
    total_subjects: int

# ============== AUTH HELPERS ==============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, role: str) -> str:
    payload = {
        "user_id": user_id,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    payload = decode_token(credentials.credentials)
    user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

def require_roles(*roles):
    async def role_checker(user: dict = Depends(get_current_user)):
        if user["role"] not in roles:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return user
    return role_checker

# ============== AUTH ROUTES ==============

@api_router.post("/auth/login", response_model=LoginResponse)
async def login(data: LoginRequest):
    user = await db.users.find_one({"email": data.email}, {"_id": 0})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user["id"], user["role"])
    return LoginResponse(
        token=token,
        user=UserResponse(
            id=user["id"],
            name=user["name"],
            email=user["email"],
            role=user["role"],
            class_id=user.get("class_id"),
            created_at=user["created_at"]
        )
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(user: dict = Depends(get_current_user)):
    return UserResponse(
        id=user["id"],
        name=user["name"],
        email=user["email"],
        role=user["role"],
        class_id=user.get("class_id"),
        created_at=user["created_at"]
    )

# ============== ADMIN: USERS ==============

@api_router.get("/admin/users", response_model=List[UserResponse])
async def get_users(
    role: Optional[str] = None,
    class_id: Optional[str] = None,
    user: dict = Depends(require_roles("admin"))
):
    query = {}
    if role:
        query["role"] = role
    if class_id:
        query["class_id"] = class_id
    users = await db.users.find(query, {"_id": 0, "password_hash": 0}).to_list(1000)
    return [UserResponse(**u) for u in users]

@api_router.post("/admin/users", response_model=UserResponse)
async def create_user(data: UserCreate, user: dict = Depends(require_roles("admin"))):
    existing = await db.users.find_one({"email": data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already exists")
    
    user_doc = {
        "id": str(uuid.uuid4()),
        "name": data.name,
        "email": data.email,
        "password_hash": hash_password(data.password),
        "role": data.role,
        "class_id": data.class_id,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    return UserResponse(
        id=user_doc["id"],
        name=user_doc["name"],
        email=user_doc["email"],
        role=user_doc["role"],
        class_id=user_doc.get("class_id"),
        created_at=user_doc["created_at"]
    )

@api_router.put("/admin/users/{user_id}", response_model=UserResponse)
async def update_user(user_id: str, data: UserUpdate, user: dict = Depends(require_roles("admin"))):
    existing = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="User not found")
    
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    if "password" in update_data:
        update_data["password_hash"] = hash_password(update_data.pop("password"))
    
    if update_data:
        await db.users.update_one({"id": user_id}, {"$set": update_data})
    
    updated = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
    return UserResponse(**updated)

@api_router.delete("/admin/users/{user_id}")
async def delete_user(user_id: str, user: dict = Depends(require_roles("admin"))):
    result = await db.users.delete_one({"id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User deleted"}

@api_router.post("/admin/users/bulk-import")
async def bulk_import_users(
    file: UploadFile = File(...),
    user: dict = Depends(require_roles("admin"))
):
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are allowed")
    
    content = await file.read()
    csv_reader = csv.DictReader(io.StringIO(content.decode('utf-8')))
    
    created = 0
    errors = []
    
    for row in csv_reader:
        try:
            existing = await db.users.find_one({"email": row["email"]})
            if existing:
                errors.append(f"Email {row['email']} already exists")
                continue
            
            user_doc = {
                "id": str(uuid.uuid4()),
                "name": row["name"],
                "email": row["email"],
                "password_hash": hash_password(row.get("password", "student123")),
                "role": row.get("role", "student"),
                "class_id": row.get("class_id"),
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.users.insert_one(user_doc)
            created += 1
        except Exception as e:
            errors.append(f"Error processing row: {str(e)}")
    
    return {"created": created, "errors": errors}

# ============== ADMIN: CLASSES ==============

@api_router.get("/admin/classes", response_model=List[ClassResponse])
async def get_classes(user: dict = Depends(require_roles("admin", "head_teacher", "teacher"))):
    classes = await db.classes.find({}, {"_id": 0}).to_list(100)
    return [ClassResponse(id=c["id"], grade=c["grade"], section=c["section"], name=f"{c['grade']}{c['section']}") for c in classes]

@api_router.post("/admin/classes", response_model=ClassResponse)
async def create_class(data: ClassBase, user: dict = Depends(require_roles("admin"))):
    existing = await db.classes.find_one({"grade": data.grade, "section": data.section})
    if existing:
        raise HTTPException(status_code=400, detail="Class already exists")
    
    class_doc = {
        "id": str(uuid.uuid4()),
        "grade": data.grade,
        "section": data.section
    }
    await db.classes.insert_one(class_doc)
    return ClassResponse(id=class_doc["id"], grade=class_doc["grade"], section=class_doc["section"], name=f"{data.grade}{data.section}")

@api_router.delete("/admin/classes/{class_id}")
async def delete_class(class_id: str, user: dict = Depends(require_roles("admin"))):
    result = await db.classes.delete_one({"id": class_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Class not found")
    return {"message": "Class deleted"}

# ============== ADMIN: SUBJECTS ==============

@api_router.get("/admin/subjects", response_model=List[SubjectResponse])
async def get_subjects(
    class_id: Optional[str] = None,
    user: dict = Depends(require_roles("admin", "head_teacher", "teacher", "student"))
):
    query = {}
    if class_id:
        query["class_id"] = class_id
    subjects = await db.subjects.find(query, {"_id": 0}).to_list(500)
    
    # Get class names
    class_ids = list(set(s["class_id"] for s in subjects))
    classes = await db.classes.find({"id": {"$in": class_ids}}, {"_id": 0}).to_list(100)
    class_map = {c["id"]: f"{c['grade']}{c['section']}" for c in classes}
    
    return [SubjectResponse(
        id=s["id"],
        name=s["name"],
        class_id=s["class_id"],
        class_name=class_map.get(s["class_id"])
    ) for s in subjects]

@api_router.post("/admin/subjects", response_model=SubjectResponse)
async def create_subject(data: SubjectBase, user: dict = Depends(require_roles("admin"))):
    # Verify class exists
    class_doc = await db.classes.find_one({"id": data.class_id}, {"_id": 0})
    if not class_doc:
        raise HTTPException(status_code=404, detail="Class not found")
    
    subject_doc = {
        "id": str(uuid.uuid4()),
        "name": data.name,
        "class_id": data.class_id
    }
    await db.subjects.insert_one(subject_doc)
    return SubjectResponse(
        id=subject_doc["id"],
        name=subject_doc["name"],
        class_id=subject_doc["class_id"],
        class_name=f"{class_doc['grade']}{class_doc['section']}"
    )

@api_router.delete("/admin/subjects/{subject_id}")
async def delete_subject(subject_id: str, user: dict = Depends(require_roles("admin"))):
    result = await db.subjects.delete_one({"id": subject_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Subject not found")
    return {"message": "Subject deleted"}

# ============== TEACHER SUBJECT ASSIGNMENTS ==============

@api_router.post("/admin/teacher-subjects")
async def assign_teacher_subject(data: TeacherSubjectAssign, user: dict = Depends(require_roles("admin"))):
    # Verify teacher exists
    teacher = await db.users.find_one({"id": data.teacher_id, "role": {"$in": ["teacher", "head_teacher"]}})
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
    
    # Verify subject exists
    subject = await db.subjects.find_one({"id": data.subject_id})
    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")
    
    # Check if already assigned
    existing = await db.teacher_subjects.find_one({"teacher_id": data.teacher_id, "subject_id": data.subject_id})
    if existing:
        raise HTTPException(status_code=400, detail="Already assigned")
    
    await db.teacher_subjects.insert_one({
        "id": str(uuid.uuid4()),
        "teacher_id": data.teacher_id,
        "subject_id": data.subject_id
    })
    return {"message": "Teacher assigned to subject"}

@api_router.get("/admin/teacher-subjects/{teacher_id}")
async def get_teacher_subjects(teacher_id: str, user: dict = Depends(require_roles("admin", "head_teacher", "teacher"))):
    assignments = await db.teacher_subjects.find({"teacher_id": teacher_id}, {"_id": 0}).to_list(100)
    subject_ids = [a["subject_id"] for a in assignments]
    subjects = await db.subjects.find({"id": {"$in": subject_ids}}, {"_id": 0}).to_list(100)
    
    # Get class names
    class_ids = list(set(s["class_id"] for s in subjects))
    classes = await db.classes.find({"id": {"$in": class_ids}}, {"_id": 0}).to_list(100)
    class_map = {c["id"]: f"{c['grade']}{c['section']}" for c in classes}
    
    return [SubjectResponse(
        id=s["id"],
        name=s["name"],
        class_id=s["class_id"],
        class_name=class_map.get(s["class_id"])
    ) for s in subjects]

@api_router.delete("/admin/teacher-subjects/{teacher_id}/{subject_id}")
async def remove_teacher_subject(teacher_id: str, subject_id: str, user: dict = Depends(require_roles("admin"))):
    result = await db.teacher_subjects.delete_one({"teacher_id": teacher_id, "subject_id": subject_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Assignment not found")
    return {"message": "Assignment removed"}

# ============== DASHBOARD STATS ==============

@api_router.get("/admin/dashboard", response_model=DashboardStats)
async def get_dashboard_stats(user: dict = Depends(require_roles("admin"))):
    teachers = await db.users.count_documents({"role": {"$in": ["teacher", "head_teacher"]}})
    students = await db.users.count_documents({"role": "student"})
    classes = await db.classes.count_documents({})
    lectures = await db.lectures.count_documents({})
    subjects = await db.subjects.count_documents({})
    
    return DashboardStats(
        total_teachers=teachers,
        total_students=students,
        total_classes=classes,
        total_lectures=lectures,
        total_subjects=subjects
    )

# ============== LECTURES ==============

@api_router.post("/lectures", response_model=LectureResponse)
async def create_lecture(
    title: str = Form(...),
    subject_id: str = Form(...),
    video: UploadFile = File(...),
    user: dict = Depends(require_roles("head_teacher", "teacher"))
):
    # Verify subject exists
    subject = await db.subjects.find_one({"id": subject_id}, {"_id": 0})
    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")
    
    # For teachers, verify they're assigned to this subject
    if user["role"] == "teacher":
        assignment = await db.teacher_subjects.find_one({"teacher_id": user["id"], "subject_id": subject_id})
        if not assignment:
            raise HTTPException(status_code=403, detail="Not assigned to this subject")
    
    # Mock Cloudinary upload - generate fake URLs
    video_id = str(uuid.uuid4())[:8]
    video_url = f"https://res.cloudinary.com/demo/video/upload/v1234567890/{video_id}.mp4"
    thumbnail_url = f"https://res.cloudinary.com/demo/video/upload/c_thumb,w_400,h_225/{video_id}.jpg"
    
    lecture_doc = {
        "id": str(uuid.uuid4()),
        "title": title,
        "subject_id": subject_id,
        "video_url": video_url,
        "thumbnail_url": thumbnail_url,
        "uploaded_by": user["id"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.lectures.insert_one(lecture_doc)
    
    return LectureResponse(
        id=lecture_doc["id"],
        title=lecture_doc["title"],
        subject_id=lecture_doc["subject_id"],
        subject_name=subject["name"],
        video_url=lecture_doc["video_url"],
        thumbnail_url=lecture_doc["thumbnail_url"],
        uploaded_by=lecture_doc["uploaded_by"],
        uploaded_by_name=user["name"],
        created_at=lecture_doc["created_at"]
    )

@api_router.get("/lectures", response_model=List[LectureResponse])
async def get_lectures(
    subject_id: Optional[str] = None,
    user: dict = Depends(get_current_user)
):
    query = {}
    if subject_id:
        query["subject_id"] = subject_id
    
    lectures = await db.lectures.find(query, {"_id": 0}).to_list(500)
    
    # Get subject names and uploader names
    subject_ids = list(set(l["subject_id"] for l in lectures))
    subjects = await db.subjects.find({"id": {"$in": subject_ids}}, {"_id": 0}).to_list(100)
    subject_map = {s["id"]: s["name"] for s in subjects}
    
    uploader_ids = list(set(l["uploaded_by"] for l in lectures))
    uploaders = await db.users.find({"id": {"$in": uploader_ids}}, {"_id": 0, "password_hash": 0}).to_list(100)
    uploader_map = {u["id"]: u["name"] for u in uploaders}
    
    # For students, check which lectures they've watched
    watched_lectures = set()
    if user["role"] == "student":
        views = await db.lecture_views.find({"student_id": user["id"]}, {"_id": 0}).to_list(500)
        watched_lectures = set(v["lecture_id"] for v in views)
    
    return [LectureResponse(
        id=l["id"],
        title=l["title"],
        subject_id=l["subject_id"],
        subject_name=subject_map.get(l["subject_id"]),
        video_url=l["video_url"],
        thumbnail_url=l["thumbnail_url"],
        uploaded_by=l["uploaded_by"],
        uploaded_by_name=uploader_map.get(l["uploaded_by"]),
        created_at=l["created_at"],
        watched=l["id"] in watched_lectures if user["role"] == "student" else None
    ) for l in lectures]

@api_router.get("/lectures/{lecture_id}", response_model=LectureResponse)
async def get_lecture(lecture_id: str, user: dict = Depends(get_current_user)):
    lecture = await db.lectures.find_one({"id": lecture_id}, {"_id": 0})
    if not lecture:
        raise HTTPException(status_code=404, detail="Lecture not found")
    
    subject = await db.subjects.find_one({"id": lecture["subject_id"]}, {"_id": 0})
    uploader = await db.users.find_one({"id": lecture["uploaded_by"]}, {"_id": 0, "password_hash": 0})
    
    watched = False
    if user["role"] == "student":
        view = await db.lecture_views.find_one({"lecture_id": lecture_id, "student_id": user["id"]})
        watched = view is not None
    
    return LectureResponse(
        id=lecture["id"],
        title=lecture["title"],
        subject_id=lecture["subject_id"],
        subject_name=subject["name"] if subject else None,
        video_url=lecture["video_url"],
        thumbnail_url=lecture["thumbnail_url"],
        uploaded_by=lecture["uploaded_by"],
        uploaded_by_name=uploader["name"] if uploader else None,
        created_at=lecture["created_at"],
        watched=watched if user["role"] == "student" else None
    )

@api_router.post("/lectures/{lecture_id}/view")
async def mark_lecture_viewed(lecture_id: str, user: dict = Depends(require_roles("student"))):
    lecture = await db.lectures.find_one({"id": lecture_id})
    if not lecture:
        raise HTTPException(status_code=404, detail="Lecture not found")
    
    # Check if already viewed
    existing = await db.lecture_views.find_one({"lecture_id": lecture_id, "student_id": user["id"]})
    if existing:
        return {"message": "Already marked as viewed"}
    
    view_doc = {
        "id": str(uuid.uuid4()),
        "lecture_id": lecture_id,
        "student_id": user["id"],
        "watched_at": datetime.now(timezone.utc).isoformat()
    }
    await db.lecture_views.insert_one(view_doc)
    return {"message": "Lecture marked as viewed"}

@api_router.get("/lectures/{lecture_id}/completions", response_model=List[LectureViewResponse])
async def get_lecture_completions(lecture_id: str, user: dict = Depends(require_roles("head_teacher", "teacher", "admin"))):
    lecture = await db.lectures.find_one({"id": lecture_id}, {"_id": 0})
    if not lecture:
        raise HTTPException(status_code=404, detail="Lecture not found")
    
    # Get the subject's class
    subject = await db.subjects.find_one({"id": lecture["subject_id"]}, {"_id": 0})
    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")
    
    # Get all students in this class
    students = await db.users.find({"class_id": subject["class_id"], "role": "student"}, {"_id": 0, "password_hash": 0}).to_list(500)
    student_map = {s["id"]: s["name"] for s in students}
    
    # Get views for this lecture
    views = await db.lecture_views.find({"lecture_id": lecture_id}, {"_id": 0}).to_list(500)
    view_map = {v["student_id"]: v for v in views}
    
    # Build completion list for all students
    completions = []
    for student in students:
        if student["id"] in view_map:
            v = view_map[student["id"]]
            completions.append(LectureViewResponse(
                id=v["id"],
                lecture_id=v["lecture_id"],
                student_id=v["student_id"],
                student_name=student["name"],
                watched_at=v["watched_at"]
            ))
        else:
            completions.append(LectureViewResponse(
                id="",
                lecture_id=lecture_id,
                student_id=student["id"],
                student_name=student["name"],
                watched_at=""
            ))
    
    return completions

# ============== DOUBTS ==============

@api_router.get("/doubts/{lecture_id}", response_model=List[DoubtResponse])
async def get_doubts(lecture_id: str, user: dict = Depends(get_current_user)):
    doubts = await db.doubts.find({"lecture_id": lecture_id}, {"_id": 0}).to_list(500)
    
    # Get student and answerer names
    user_ids = list(set([d["student_id"] for d in doubts] + [d.get("answered_by") for d in doubts if d.get("answered_by")]))
    users = await db.users.find({"id": {"$in": user_ids}}, {"_id": 0, "password_hash": 0}).to_list(100)
    user_map = {u["id"]: u["name"] for u in users}
    
    return [DoubtResponse(
        id=d["id"],
        lecture_id=d["lecture_id"],
        student_id=d["student_id"],
        student_name=user_map.get(d["student_id"]),
        question=d["question"],
        answer=d.get("answer"),
        resolved=d.get("resolved", False),
        created_at=d["created_at"],
        answered_at=d.get("answered_at"),
        answered_by=d.get("answered_by"),
        answered_by_name=user_map.get(d.get("answered_by")) if d.get("answered_by") else None
    ) for d in doubts]

@api_router.post("/doubts/{lecture_id}", response_model=DoubtResponse)
async def create_doubt(lecture_id: str, data: DoubtBase, user: dict = Depends(require_roles("student"))):
    lecture = await db.lectures.find_one({"id": lecture_id})
    if not lecture:
        raise HTTPException(status_code=404, detail="Lecture not found")
    
    doubt_doc = {
        "id": str(uuid.uuid4()),
        "lecture_id": lecture_id,
        "student_id": user["id"],
        "question": data.question,
        "answer": None,
        "resolved": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.doubts.insert_one(doubt_doc)
    
    return DoubtResponse(
        id=doubt_doc["id"],
        lecture_id=doubt_doc["lecture_id"],
        student_id=doubt_doc["student_id"],
        student_name=user["name"],
        question=doubt_doc["question"],
        answer=None,
        resolved=False,
        created_at=doubt_doc["created_at"]
    )

@api_router.put("/doubts/{doubt_id}/answer", response_model=DoubtResponse)
async def answer_doubt(doubt_id: str, data: AnswerDoubt, user: dict = Depends(require_roles("head_teacher", "teacher"))):
    doubt = await db.doubts.find_one({"id": doubt_id}, {"_id": 0})
    if not doubt:
        raise HTTPException(status_code=404, detail="Doubt not found")
    
    update_data = {
        "answer": data.answer,
        "resolved": True,
        "answered_at": datetime.now(timezone.utc).isoformat(),
        "answered_by": user["id"]
    }
    await db.doubts.update_one({"id": doubt_id}, {"$set": update_data})
    
    updated = await db.doubts.find_one({"id": doubt_id}, {"_id": 0})
    student = await db.users.find_one({"id": updated["student_id"]}, {"_id": 0, "password_hash": 0})
    
    return DoubtResponse(
        id=updated["id"],
        lecture_id=updated["lecture_id"],
        student_id=updated["student_id"],
        student_name=student["name"] if student else None,
        question=updated["question"],
        answer=updated["answer"],
        resolved=updated["resolved"],
        created_at=updated["created_at"],
        answered_at=updated.get("answered_at"),
        answered_by=updated.get("answered_by"),
        answered_by_name=user["name"]
    )

# ============== CLASS ROSTER (for head teacher) ==============

@api_router.get("/class-roster/{class_id}")
async def get_class_roster(class_id: str, user: dict = Depends(require_roles("head_teacher", "admin"))):
    students = await db.users.find({"class_id": class_id, "role": "student"}, {"_id": 0, "password_hash": 0}).to_list(500)
    return [UserResponse(**s) for s in students]

# ============== STUDENT: MY SUBJECTS ==============

@api_router.get("/student/subjects", response_model=List[SubjectResponse])
async def get_student_subjects(user: dict = Depends(require_roles("student"))):
    if not user.get("class_id"):
        return []
    
    subjects = await db.subjects.find({"class_id": user["class_id"]}, {"_id": 0}).to_list(100)
    
    # Get class name
    class_doc = await db.classes.find_one({"id": user["class_id"]}, {"_id": 0})
    class_name = f"{class_doc['grade']}{class_doc['section']}" if class_doc else None
    
    return [SubjectResponse(
        id=s["id"],
        name=s["name"],
        class_id=s["class_id"],
        class_name=class_name
    ) for s in subjects]

# ============== TEACHER: MY SUBJECTS ==============

@api_router.get("/teacher/subjects", response_model=List[SubjectResponse])
async def get_teacher_subjects_list(user: dict = Depends(require_roles("teacher", "head_teacher"))):
    assignments = await db.teacher_subjects.find({"teacher_id": user["id"]}, {"_id": 0}).to_list(100)
    subject_ids = [a["subject_id"] for a in assignments]
    
    if not subject_ids:
        return []
    
    subjects = await db.subjects.find({"id": {"$in": subject_ids}}, {"_id": 0}).to_list(100)
    
    # Get class names
    class_ids = list(set(s["class_id"] for s in subjects))
    classes = await db.classes.find({"id": {"$in": class_ids}}, {"_id": 0}).to_list(100)
    class_map = {c["id"]: f"{c['grade']}{c['section']}" for c in classes}
    
    return [SubjectResponse(
        id=s["id"],
        name=s["name"],
        class_id=s["class_id"],
        class_name=class_map.get(s["class_id"])
    ) for s in subjects]

# ============== SEED DATA ==============

@api_router.post("/seed")
async def seed_database():
    """Seed the database with initial data"""
    # Check if already seeded
    admin = await db.users.find_one({"email": "admin@school.com"})
    if admin:
        return {"message": "Database already seeded"}
    
    # Create admin user
    admin_doc = {
        "id": str(uuid.uuid4()),
        "name": "Admin User",
        "email": "admin@school.com",
        "password_hash": hash_password("admin123"),
        "role": "admin",
        "class_id": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(admin_doc)
    
    # Create 48 classes (7A-7H through 12A-12H)
    classes = []
    for grade in range(7, 13):
        for section in "ABCDEFGH":
            class_doc = {
                "id": str(uuid.uuid4()),
                "grade": grade,
                "section": section
            }
            classes.append(class_doc)
    await db.classes.insert_many(classes)
    
    # Create subjects for each class
    subject_names = ["Mathematics", "Science", "English", "History", "Geography", "Physics", "Chemistry", "Biology"]
    subjects = []
    for cls in classes:
        for subj_name in subject_names[:5]:  # 5 subjects per class
            subjects.append({
                "id": str(uuid.uuid4()),
                "name": subj_name,
                "class_id": cls["id"]
            })
    await db.subjects.insert_many(subjects)
    
    # Create sample head teacher (assigned to class 10A)
    class_10a = next(c for c in classes if c["grade"] == 10 and c["section"] == "A")
    head_teacher_doc = {
        "id": str(uuid.uuid4()),
        "name": "Mrs. Sarah Johnson",
        "email": "sarah.johnson@school.com",
        "password_hash": hash_password("teacher123"),
        "role": "head_teacher",
        "class_id": class_10a["id"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(head_teacher_doc)
    
    # Create sample teacher
    teacher_doc = {
        "id": str(uuid.uuid4()),
        "name": "Mr. John Smith",
        "email": "john.smith@school.com",
        "password_hash": hash_password("teacher123"),
        "role": "teacher",
        "class_id": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(teacher_doc)
    
    # Assign teacher to some subjects (Math for 10A)
    math_10a = next(s for s in subjects if s["class_id"] == class_10a["id"] and s["name"] == "Mathematics")
    await db.teacher_subjects.insert_one({
        "id": str(uuid.uuid4()),
        "teacher_id": teacher_doc["id"],
        "subject_id": math_10a["id"]
    })
    
    # Create sample students for class 10A
    student_names = ["Alice Brown", "Bob Wilson", "Carol Davis", "David Miller", "Emma Taylor"]
    for name in student_names:
        student_doc = {
            "id": str(uuid.uuid4()),
            "name": name,
            "email": f"{name.lower().replace(' ', '.')}@student.school.com",
            "password_hash": hash_password("student123"),
            "role": "student",
            "class_id": class_10a["id"],
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(student_doc)
    
    # Create sample lectures
    lecture_titles = [
        ("Introduction to Algebra", math_10a["id"]),
        ("Linear Equations", math_10a["id"]),
        ("Quadratic Functions", math_10a["id"])
    ]
    for title, subj_id in lecture_titles:
        video_id = str(uuid.uuid4())[:8]
        lecture_doc = {
            "id": str(uuid.uuid4()),
            "title": title,
            "subject_id": subj_id,
            "video_url": f"https://res.cloudinary.com/demo/video/upload/v1234567890/{video_id}.mp4",
            "thumbnail_url": f"https://res.cloudinary.com/demo/video/upload/c_thumb,w_400,h_225/{video_id}.jpg",
            "uploaded_by": head_teacher_doc["id"],
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.lectures.insert_one(lecture_doc)
    
    return {"message": "Database seeded successfully"}

# ============== HEALTH CHECK ==============

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

# Include router and middleware
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
