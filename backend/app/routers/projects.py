from fastapi import APIRouter, Depends, Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import membership, project_for_member, require_manager
from app.models import Project, Task, User
from app.schemas import ProjectCreate, ProjectOut
from app.security import get_current_user

router = APIRouter(tags=["Projects"])


def project_out(db: Session, project: Project) -> ProjectOut:
    return ProjectOut(
        **project.__dict__,
        task_count=db.scalar(
            select(func.count()).select_from(Task).where(Task.project_id == project.id)
        ),
    )


@router.get("/workspaces/{workspace_id}/projects", response_model=list[ProjectOut])
def list_projects(
    workspace_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    membership(db, workspace_id, user.id)
    projects = db.scalars(
        select(Project).where(Project.workspace_id == workspace_id).order_by(Project.created_at)
    ).all()
    return [project_out(db, project) for project in projects]


@router.post("/workspaces/{workspace_id}/projects", response_model=ProjectOut, status_code=201)
def create_project(
    workspace_id: int,
    payload: ProjectCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_manager(db, workspace_id, user.id)
    project = Project(workspace_id=workspace_id, **payload.model_dump())
    db.add(project)
    db.commit()
    db.refresh(project)
    return project_out(db, project)


@router.put("/projects/{project_id}", response_model=ProjectOut)
def update_project(
    project_id: int,
    payload: ProjectCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = project_for_member(db, project_id, user.id)
    require_manager(db, project.workspace_id, user.id)
    for key, value in payload.model_dump().items():
        setattr(project, key, value)
    db.commit()
    db.refresh(project)
    return project_out(db, project)


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    project = project_for_member(db, project_id, user.id)
    require_manager(db, project.workspace_id, user.id)
    db.delete(project)
    db.commit()
    return Response(status_code=204)
