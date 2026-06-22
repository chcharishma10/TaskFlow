def auth(token):
    return {"Authorization": f"Bearer {token}"}


def test_auth_workspace_rbac_and_isolation(client, users):
    owner_headers = auth(users["owner"]["access_token"])
    member_headers = auth(users["member"]["access_token"])
    outsider_headers = auth(users["outsider"]["access_token"])
    workspace = client.post(
        "/api/v1/workspaces",
        json={"name": "Engineering", "description": "Ship excellent software"},
        headers=owner_headers,
    )
    assert workspace.status_code == 201
    workspace_id = workspace.json()["id"]
    added = client.post(
        f"/api/v1/workspaces/{workspace_id}/members",
        json={"email": "member@example.com", "role": "MEMBER"},
        headers=owner_headers,
    )
    assert added.status_code == 201
    assert added.json()["role"] == "MEMBER"
    assert (
        client.get(f"/api/v1/workspaces/{workspace_id}", headers=member_headers).status_code == 200
    )
    assert (
        client.get(f"/api/v1/workspaces/{workspace_id}", headers=outsider_headers).status_code
        == 403
    )
    denied = client.post(
        f"/api/v1/workspaces/{workspace_id}/projects",
        json={"name": "Forbidden project", "color": "#6366f1"},
        headers=member_headers,
    )
    assert denied.status_code == 403


def test_project_task_comment_and_analytics(client, users):
    headers = auth(users["owner"]["access_token"])
    workspace_id = client.post(
        "/api/v1/workspaces", json={"name": "Product"}, headers=headers
    ).json()["id"]
    project_id = client.post(
        f"/api/v1/workspaces/{workspace_id}/projects",
        json={"name": "Launch", "description": "Q3 launch", "color": "#10b981"},
        headers=headers,
    ).json()["id"]
    task = client.post(
        f"/api/v1/projects/{project_id}/tasks",
        json={"title": "Write release notes", "priority": "HIGH"},
        headers=headers,
    )
    assert task.status_code == 201
    task_id = task.json()["id"]
    moved = client.patch(
        f"/api/v1/tasks/{task_id}",
        json={"status": "DONE", "position": 1},
        headers=headers,
    )
    assert moved.json()["status"] == "DONE"
    comment = client.post(
        f"/api/v1/tasks/{task_id}/comments",
        json={"body": "Approved for launch."},
        headers=headers,
    )
    assert comment.status_code == 201
    analytics = client.get(f"/api/v1/workspaces/{workspace_id}/analytics", headers=headers).json()
    assert analytics["total"] == 1
    assert analytics["completed"] == 1
    assert analytics["completion_rate"] == 100
