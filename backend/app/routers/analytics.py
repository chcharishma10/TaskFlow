from datetime import datetime

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import membership
from app.models import Project, Task, TaskPriority, TaskStatus, User
from app.schemas import AnalyticsOut
from app.security import get_current_user

router = APIRouter(prefix="/workspaces", tags=["Analytics"])


@router.get("/{workspace_id}/analytics", response_model=AnalyticsOut)
def analytics(
    workspace_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    membership(db, workspace_id, user.id)
    base = select(Task).join(Project).where(Project.workspace_id == workspace_id)
    tasks = db.scalars(base).all()
    total = len(tasks)
    completed = sum(task.status == TaskStatus.DONE for task in tasks)
    overdue = sum(
        bool(task.due_date and task.due_date < datetime.utcnow() and task.status != TaskStatus.DONE)
        for task in tasks
    )
    by_status = {item.value: 0 for item in TaskStatus}
    by_priority = {item.value: 0 for item in TaskPriority}
    for task in tasks:
        by_status[task.status.value] += 1
        by_priority[task.priority.value] += 1
    rows = db.execute(
        select(User.full_name, func.count(Task.id))
        .join(Task, Task.assignee_id == User.id)
        .join(Project, Task.project_id == Project.id)
        .where(Project.workspace_id == workspace_id, Task.status != TaskStatus.DONE)
        .group_by(User.id)
        .order_by(func.count(Task.id).desc())
    ).all()
    return AnalyticsOut(
        total=total,
        completed=completed,
        overdue=overdue,
        completion_rate=round(completed / total * 100, 1) if total else 0,
        by_status=by_status,
        by_priority=by_priority,
        workload=[{"name": name, "tasks": count} for name, count in rows],
    )
