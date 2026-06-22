from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Project, Task, WorkspaceMember, WorkspaceRole


def membership(db: Session, workspace_id: int, user_id: int) -> WorkspaceMember:
    member = db.scalar(
        select(WorkspaceMember).where(
            WorkspaceMember.workspace_id == workspace_id, WorkspaceMember.user_id == user_id
        )
    )
    if not member:
        raise HTTPException(status_code=403, detail="You are not a member of this workspace")
    return member


def require_manager(db: Session, workspace_id: int, user_id: int) -> WorkspaceMember:
    member = membership(db, workspace_id, user_id)
    if member.role not in {WorkspaceRole.OWNER, WorkspaceRole.ADMIN}:
        raise HTTPException(status_code=403, detail="Owner or admin role required")
    return member


def project_for_member(db: Session, project_id: int, user_id: int) -> Project:
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    membership(db, project.workspace_id, user_id)
    return project


def task_for_member(db: Session, task_id: int, user_id: int) -> Task:
    task = db.get(Task, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    project_for_member(db, task.project_id, user_id)
    return task
