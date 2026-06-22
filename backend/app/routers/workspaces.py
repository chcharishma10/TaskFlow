from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.deps import membership, require_manager
from app.models import Project, User, Workspace, WorkspaceMember, WorkspaceRole
from app.schemas import (
    MemberAdd,
    MemberOut,
    MemberRoleUpdate,
    WorkspaceCreate,
    WorkspaceOut,
    WorkspaceUpdate,
)
from app.security import get_current_user

router = APIRouter(prefix="/workspaces", tags=["Workspaces"])


def workspace_out(db: Session, workspace: Workspace, user_id: int) -> WorkspaceOut:
    member = membership(db, workspace.id, user_id)
    return WorkspaceOut(
        **workspace.__dict__,
        role=member.role,
        member_count=db.scalar(
            select(func.count())
            .select_from(WorkspaceMember)
            .where(WorkspaceMember.workspace_id == workspace.id)
        ),
        project_count=db.scalar(
            select(func.count()).select_from(Project).where(Project.workspace_id == workspace.id)
        ),
    )


@router.get("", response_model=list[WorkspaceOut])
def list_workspaces(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    workspaces = db.scalars(
        select(Workspace)
        .join(WorkspaceMember)
        .where(WorkspaceMember.user_id == user.id)
        .order_by(Workspace.created_at.desc())
    ).all()
    return [workspace_out(db, item, user.id) for item in workspaces]


@router.post("", response_model=WorkspaceOut, status_code=201)
def create_workspace(
    payload: WorkspaceCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    workspace = Workspace(name=payload.name.strip(), description=payload.description)
    db.add(workspace)
    db.flush()
    db.add(WorkspaceMember(workspace_id=workspace.id, user_id=user.id, role=WorkspaceRole.OWNER))
    db.commit()
    db.refresh(workspace)
    return workspace_out(db, workspace, user.id)


@router.get("/{workspace_id}", response_model=WorkspaceOut)
def get_workspace(
    workspace_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    workspace = db.get(Workspace, workspace_id)
    if not workspace:
        raise HTTPException(status_code=404, detail="Workspace not found")
    return workspace_out(db, workspace, user.id)


@router.put("/{workspace_id}", response_model=WorkspaceOut)
def update_workspace(
    workspace_id: int,
    payload: WorkspaceUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_manager(db, workspace_id, user.id)
    workspace = db.get(Workspace, workspace_id)
    workspace.name, workspace.description = payload.name.strip(), payload.description
    db.commit()
    db.refresh(workspace)
    return workspace_out(db, workspace, user.id)


@router.delete("/{workspace_id}", status_code=204)
def delete_workspace(
    workspace_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    member = membership(db, workspace_id, user.id)
    if member.role != WorkspaceRole.OWNER:
        raise HTTPException(status_code=403, detail="Only the owner can delete a workspace")
    workspace = db.get(Workspace, workspace_id)
    db.delete(workspace)
    db.commit()
    return Response(status_code=204)


@router.get("/{workspace_id}/members", response_model=list[MemberOut])
def list_members(
    workspace_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    membership(db, workspace_id, user.id)
    return db.scalars(
        select(WorkspaceMember)
        .options(selectinload(WorkspaceMember.user))
        .where(WorkspaceMember.workspace_id == workspace_id)
        .order_by(WorkspaceMember.joined_at)
    ).all()


@router.post("/{workspace_id}/members", response_model=MemberOut, status_code=201)
def add_member(
    workspace_id: int,
    payload: MemberAdd,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    manager = require_manager(db, workspace_id, user.id)
    if payload.role == WorkspaceRole.OWNER or (
        payload.role == WorkspaceRole.ADMIN and manager.role != WorkspaceRole.OWNER
    ):
        raise HTTPException(status_code=403, detail="You cannot assign that role")
    invited = db.scalar(select(User).where(func.lower(User.email) == payload.email.lower()))
    if not invited:
        raise HTTPException(status_code=404, detail="No registered user has that email")
    if db.scalar(
        select(WorkspaceMember).where(
            WorkspaceMember.workspace_id == workspace_id, WorkspaceMember.user_id == invited.id
        )
    ):
        raise HTTPException(status_code=409, detail="User is already a member")
    member = WorkspaceMember(workspace_id=workspace_id, user_id=invited.id, role=payload.role)
    db.add(member)
    db.commit()
    return db.scalar(
        select(WorkspaceMember)
        .options(selectinload(WorkspaceMember.user))
        .where(WorkspaceMember.id == member.id)
    )


@router.patch("/{workspace_id}/members/{member_id}", response_model=MemberOut)
def update_member(
    workspace_id: int,
    member_id: int,
    payload: MemberRoleUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    actor = require_manager(db, workspace_id, user.id)
    target = db.get(WorkspaceMember, member_id)
    if not target or target.workspace_id != workspace_id:
        raise HTTPException(status_code=404, detail="Member not found")
    if target.role == WorkspaceRole.OWNER or payload.role == WorkspaceRole.OWNER:
        raise HTTPException(status_code=400, detail="Workspace ownership cannot be changed here")
    if actor.role != WorkspaceRole.OWNER and (
        target.role == WorkspaceRole.ADMIN or payload.role == WorkspaceRole.ADMIN
    ):
        raise HTTPException(status_code=403, detail="Only the owner can manage admins")
    target.role = payload.role
    db.commit()
    return db.scalar(
        select(WorkspaceMember)
        .options(selectinload(WorkspaceMember.user))
        .where(WorkspaceMember.id == member_id)
    )


@router.delete("/{workspace_id}/members/{member_id}", status_code=204)
def remove_member(
    workspace_id: int,
    member_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    actor = require_manager(db, workspace_id, user.id)
    target = db.get(WorkspaceMember, member_id)
    if not target or target.workspace_id != workspace_id:
        raise HTTPException(status_code=404, detail="Member not found")
    if target.role == WorkspaceRole.OWNER:
        raise HTTPException(status_code=400, detail="The workspace owner cannot be removed")
    if actor.role != WorkspaceRole.OWNER and target.role == WorkspaceRole.ADMIN:
        raise HTTPException(status_code=403, detail="Only the owner can remove admins")
    db.delete(target)
    db.commit()
    return Response(status_code=204)
