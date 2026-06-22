from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models import TaskPriority, TaskStatus, WorkspaceRole


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class UserBrief(ORMModel):
    id: int
    email: EmailStr
    full_name: str


class UserCreate(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=120)
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class RefreshRequest(BaseModel):
    refresh_token: str


class TokenPair(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserBrief


class WorkspaceCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    description: str | None = Field(default=None, max_length=1000)


class WorkspaceUpdate(WorkspaceCreate):
    pass


class MemberAdd(BaseModel):
    email: EmailStr
    role: WorkspaceRole = WorkspaceRole.MEMBER


class MemberRoleUpdate(BaseModel):
    role: WorkspaceRole


class MemberOut(ORMModel):
    id: int
    role: WorkspaceRole
    joined_at: datetime
    user: UserBrief


class WorkspaceOut(ORMModel):
    id: int
    name: str
    description: str | None
    created_at: datetime
    role: WorkspaceRole | None = None
    member_count: int = 0
    project_count: int = 0


class ProjectCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    description: str | None = Field(default=None, max_length=1000)
    color: str = Field(default="#6366f1", pattern=r"^#[0-9a-fA-F]{6}$")


class ProjectOut(ORMModel):
    id: int
    workspace_id: int
    name: str
    description: str | None
    color: str
    created_at: datetime
    task_count: int = 0


class TaskCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    description: str | None = Field(default=None, max_length=5000)
    status: TaskStatus = TaskStatus.TODO
    priority: TaskPriority = TaskPriority.MEDIUM
    assignee_id: int | None = None
    due_date: datetime | None = None


class TaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=200)
    description: str | None = Field(default=None, max_length=5000)
    status: TaskStatus | None = None
    priority: TaskPriority | None = None
    position: int | None = Field(default=None, ge=0)
    assignee_id: int | None = None
    due_date: datetime | None = None


class TaskOut(ORMModel):
    id: int
    project_id: int
    title: str
    description: str | None
    status: TaskStatus
    priority: TaskPriority
    position: int
    assignee: UserBrief | None
    creator: UserBrief
    due_date: datetime | None
    created_at: datetime
    updated_at: datetime


class CommentCreate(BaseModel):
    body: str = Field(min_length=1, max_length=3000)


class CommentOut(ORMModel):
    id: int
    task_id: int
    body: str
    author: UserBrief
    created_at: datetime
    updated_at: datetime


class AnalyticsOut(BaseModel):
    total: int
    completed: int
    overdue: int
    completion_rate: float
    by_status: dict[str, int]
    by_priority: dict[str, int]
    workload: list[dict[str, int | str]]
