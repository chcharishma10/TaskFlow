export type Role = "OWNER" | "ADMIN" | "MEMBER";
export type Status = "TODO" | "IN_PROGRESS" | "REVIEW" | "DONE";
export type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export interface User {
  id: number;
  email: string;
  full_name: string;
}
export interface Workspace {
  id: number;
  name: string;
  description?: string;
  role: Role;
  member_count: number;
  project_count: number;
}
export interface Member {
  id: number;
  role: Role;
  joined_at: string;
  user: User;
}
export interface Project {
  id: number;
  workspace_id: number;
  name: string;
  description?: string;
  color: string;
  task_count: number;
}
export interface Task {
  id: number;
  project_id: number;
  title: string;
  description?: string;
  status: Status;
  priority: Priority;
  position: number;
  assignee?: User;
  creator: User;
  due_date?: string;
  created_at: string;
  updated_at: string;
}
export interface Comment {
  id: number;
  task_id: number;
  body: string;
  author: User;
  created_at: string;
}
export interface Analytics {
  total: number;
  completed: number;
  overdue: number;
  completion_rate: number;
  by_status: Record<Status, number>;
  by_priority: Record<Priority, number>;
  workload: Array<{ name: string; tasks: number }>;
}
