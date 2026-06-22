from datetime import datetime, timedelta

from sqlalchemy import select

from app.database import Base, SessionLocal, engine
from app.models import (
    Comment,
    Project,
    Task,
    TaskPriority,
    TaskStatus,
    User,
    Workspace,
    WorkspaceMember,
    WorkspaceRole,
)
from app.security import hash_password


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.scalar(select(User).where(User.email == "owner@taskflow.dev")):
            print("Demo data already exists.")
            return
        owner = User(
            email="owner@taskflow.dev",
            full_name="Maya Chen",
            password_hash=hash_password("DemoPass123!"),
        )
        admin = User(
            email="admin@taskflow.dev",
            full_name="Noah Williams",
            password_hash=hash_password("DemoPass123!"),
        )
        member = User(
            email="member@taskflow.dev",
            full_name="Aisha Patel",
            password_hash=hash_password("DemoPass123!"),
        )
        db.add_all([owner, admin, member])
        db.flush()
        workspace = Workspace(
            name="Acme Product Studio",
            description="Planning the next generation of Acme's customer experience.",
        )
        db.add(workspace)
        db.flush()
        db.add_all(
            [
                WorkspaceMember(
                    workspace_id=workspace.id, user_id=owner.id, role=WorkspaceRole.OWNER
                ),
                WorkspaceMember(
                    workspace_id=workspace.id, user_id=admin.id, role=WorkspaceRole.ADMIN
                ),
                WorkspaceMember(
                    workspace_id=workspace.id, user_id=member.id, role=WorkspaceRole.MEMBER
                ),
            ]
        )
        project = Project(
            workspace_id=workspace.id,
            name="Website Redesign",
            description="Launch a faster, clearer product website.",
            color="#6366f1",
        )
        db.add(project)
        db.flush()
        tasks = [
            Task(
                project_id=project.id,
                title="Audit existing content",
                description="Review analytics and identify stale pages.",
                status=TaskStatus.DONE,
                priority=TaskPriority.MEDIUM,
                position=1,
                assignee_id=member.id,
                creator_id=owner.id,
                due_date=datetime.utcnow() - timedelta(days=3),
            ),
            Task(
                project_id=project.id,
                title="Build design system",
                description="Create reusable typography, color, and component tokens.",
                status=TaskStatus.IN_PROGRESS,
                priority=TaskPriority.HIGH,
                position=1,
                assignee_id=admin.id,
                creator_id=owner.id,
                due_date=datetime.utcnow() + timedelta(days=4),
            ),
            Task(
                project_id=project.id,
                title="Homepage wireframes",
                description="Explore three high-level directions for the new landing page.",
                status=TaskStatus.REVIEW,
                priority=TaskPriority.URGENT,
                position=1,
                assignee_id=member.id,
                creator_id=admin.id,
                due_date=datetime.utcnow() + timedelta(days=1),
            ),
            Task(
                project_id=project.id,
                title="Performance budget",
                description="Set measurable Core Web Vitals targets.",
                status=TaskStatus.TODO,
                priority=TaskPriority.HIGH,
                position=1,
                assignee_id=admin.id,
                creator_id=owner.id,
                due_date=datetime.utcnow() - timedelta(days=1),
            ),
            Task(
                project_id=project.id,
                title="Write migration checklist",
                description="Document redirects, SEO metadata, and launch ownership.",
                status=TaskStatus.TODO,
                priority=TaskPriority.LOW,
                position=2,
                assignee_id=None,
                creator_id=owner.id,
                due_date=datetime.utcnow() + timedelta(days=8),
            ),
        ]
        db.add_all(tasks)
        db.flush()
        db.add(
            Comment(
                task_id=tasks[2].id,
                author_id=owner.id,
                body="Strong direction. Please tighten the mobile navigation before approval.",
            )
        )
        db.commit()
        print("Seeded demo users, workspace, project, tasks, and comments.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
