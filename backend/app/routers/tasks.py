from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.deps import membership, project_for_member, task_for_member
from app.models import (
    Comment,
    Project,
    Task,
    TaskPriority,
    TaskStatus,
    User,
    WorkspaceMember,
    WorkspaceRole,
)
from app.schemas import CommentCreate, CommentOut, TaskCreate, TaskOut, TaskUpdate
from app.security import get_current_user

router = APIRouter(tags=["Tasks"])


def task_query():
    return select(Task).options(selectinload(Task.assignee), selectinload(Task.creator))


def validate_assignee(db: Session, project_id: int, assignee_id: int | None):
    if assignee_id is None:
        return
    project = db.get(Project, project_id)
    if not db.scalar(
        select(WorkspaceMember).where(
            WorkspaceMember.workspace_id == project.workspace_id,
            WorkspaceMember.user_id == assignee_id,
        )
    ):
        raise HTTPException(status_code=400, detail="Assignee must belong to the workspace")


@router.get("/projects/{project_id}/tasks", response_model=list[TaskOut])
def list_tasks(
    project_id: int,
    status: TaskStatus | None = None,
    priority: TaskPriority | None = None,
    assignee_id: int | None = None,
    search: str | None = Query(default=None, max_length=100),
    overdue: bool = False,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project_for_member(db, project_id, user.id)
    query = task_query().where(Task.project_id == project_id)
    if status:
        query = query.where(Task.status == status)
    if priority:
        query = query.where(Task.priority == priority)
    if assignee_id:
        query = query.where(Task.assignee_id == assignee_id)
    if search:
        query = query.where(
            or_(Task.title.ilike(f"%{search}%"), Task.description.ilike(f"%{search}%"))
        )
    if overdue:
        query = query.where(Task.due_date < datetime.utcnow(), Task.status != TaskStatus.DONE)
    return db.scalars(query.order_by(Task.status, Task.position, Task.created_at)).all()


@router.post("/projects/{project_id}/tasks", response_model=TaskOut, status_code=201)
def create_task(
    project_id: int,
    payload: TaskCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project_for_member(db, project_id, user.id)
    validate_assignee(db, project_id, payload.assignee_id)
    max_position = db.scalar(
        select(func.max(Task.position)).where(
            Task.project_id == project_id, Task.status == payload.status
        )
    )
    task = Task(
        project_id=project_id,
        creator_id=user.id,
        position=(max_position or 0) + 1,
        **payload.model_dump(),
    )
    db.add(task)
    db.commit()
    return db.scalar(task_query().where(Task.id == task.id))


@router.get("/tasks/{task_id}", response_model=TaskOut)
def get_task(task_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    task_for_member(db, task_id, user.id)
    return db.scalar(task_query().where(Task.id == task_id))


@router.patch("/tasks/{task_id}", response_model=TaskOut)
def update_task(
    task_id: int,
    payload: TaskUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task = task_for_member(db, task_id, user.id)
    data = payload.model_dump(exclude_unset=True)
    if "assignee_id" in data:
        validate_assignee(db, task.project_id, data["assignee_id"])
    for key, value in data.items():
        setattr(task, key, value)
    db.commit()
    return db.scalar(task_query().where(Task.id == task.id))


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(
    task_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    task = task_for_member(db, task_id, user.id)
    member = membership(db, task.project.workspace_id, user.id)
    if task.creator_id != user.id and member.role not in {
        WorkspaceRole.OWNER,
        WorkspaceRole.ADMIN,
    }:
        raise HTTPException(
            status_code=403, detail="Only the creator or a manager can delete this task"
        )
    db.delete(task)
    db.commit()
    return Response(status_code=204)


@router.get("/tasks/{task_id}/comments", response_model=list[CommentOut])
def list_comments(
    task_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    task_for_member(db, task_id, user.id)
    return db.scalars(
        select(Comment)
        .options(selectinload(Comment.author))
        .where(Comment.task_id == task_id)
        .order_by(Comment.created_at)
    ).all()


@router.post("/tasks/{task_id}/comments", response_model=CommentOut, status_code=201)
def add_comment(
    task_id: int,
    payload: CommentCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task_for_member(db, task_id, user.id)
    comment = Comment(task_id=task_id, author_id=user.id, body=payload.body.strip())
    db.add(comment)
    db.commit()
    return db.scalar(
        select(Comment).options(selectinload(Comment.author)).where(Comment.id == comment.id)
    )


@router.delete("/comments/{comment_id}", status_code=204)
def delete_comment(
    comment_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    comment = db.get(Comment, comment_id)
    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found")
    task = task_for_member(db, comment.task_id, user.id)
    member = membership(db, task.project.workspace_id, user.id)
    if comment.author_id != user.id and member.role not in {
        WorkspaceRole.OWNER,
        WorkspaceRole.ADMIN,
    }:
        raise HTTPException(status_code=403, detail="You cannot delete this comment")
    db.delete(comment)
    db.commit()
    return Response(status_code=204)
