export type UserRole = 'admin' | 'faculty' | 'student';

export type UserStatus = 'active' | 'inactive' | 'pending';

export interface UserSettings {
  language?: string;
  timezone?: string;
  dateFormat?: string;
  emailNotifications?: boolean;
  pushNotifications?: boolean;
  meetingReminders?: boolean;
  projectUpdates?: boolean;
  weeklyReports?: boolean;
  profileVisibility?: 'public' | 'community' | 'private';
  showEmail?: boolean;
  showPhone?: boolean;
  fontSize?: 'small' | 'medium' | 'large';
  density?: 'compact' | 'comfortable' | 'spacious';
  theme?: 'light' | 'dark' | 'system';
}

export interface User {
  _id: string;
  id?: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  avatar?: string | null;
  phone?: string;
  bio?: string;
  department?: string;
  year?: string;
  semester?: string;
  academicYear?: string;
  enrollmentNumber?: string;
  facultyId?: string;
  adminId?: string;
  designation?: string;
  qualification?: string;
  specialization?: string;
  joiningDate?: string;
  settings?: UserSettings;
  createdAt?: string;
  updatedAt?: string;
}

export interface AcademicOptions {
  departments: string[];
  semesters: string[];
  academicYears: string[];
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T;
  meta?: Record<string, unknown>;
  pagination?: PaginationMeta;
  isUnverified?: boolean;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type ProjectStatus =
  | 'draft'
  | 'proposed'
  | 'planning'
  | 'assigned'
  | 'in_progress'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'completed'
  | 'archived'
  | 'pending'
  | 'active';

export interface ProjectFile {
  _id?: string;
  id?: string;
  name: string;
  url: string;
  fileType?: string;
  size?: string;
  uploadedBy?: User | string;
  uploadedAt?: string;
}

export interface ProjectReview {
  _id?: string;
  id?: string;
  reviewer?: User | string;
  rating: number;
  comment: string;
  milestone?: string;
  date?: string;
}

export interface ProjectActivityEntry {
  _id?: string;
  action: string;
  details?: string;
  performedBy?: User | string;
  timestamp?: string;
}

export interface Project {
  _id: string;
  id?: string;
  title: string;
  code: string;
  slug?: string;
  projectType: string;
  category: string;
  department: string;
  semester?: string;
  academicYear?: string;
  status: ProjectStatus;
  description?: string;
  objectives?: string;
  outcomes?: string;
  technologies?: string[];
  leader?: User | string | null;
  members?: Array<User | string>;
  guide?: User | string | null;
  startDate?: string;
  expectedCompletionDate?: string;
  completionDate?: string;
  progress: number;
  githubUrl?: string;
  demoUrl?: string;
  documentationUrl?: string;
  isArchived?: boolean;
  files?: ProjectFile[];
  reviews?: ProjectReview[];
  activityTimeline?: ProjectActivityEntry[];
  createdBy?: User | string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProjectType {
  _id: string;
  id?: string;
  name: string;
  description: string;
  duration: string;
  maxStudents: number;
  category: string;
  department: string;
  status: 'Active' | 'Inactive';
}

export interface ProjectDepartmentOption {
  name: string;
  categories: Array<{
    name: string;
    projectTypes: string[];
  }>;
}

export interface Milestone {
  _id?: string;
  id?: string;
  title: string;
  description?: string;
  dueDate?: string;
  completed?: boolean;
}

export interface Sprint {
  _id?: string;
  id?: string;
  name: string;
  startDate?: string;
  endDate?: string;
  tasks?: string[];
}

export interface Timeline {
  _id: string;
  id?: string;
  project: Project | string;
  milestones: Milestone[];
  sprints: Sprint[];
  createdAt?: string;
  updatedAt?: string;
}

export type MeetingType = 'team' | 'project' | 'one_on_one' | 'client' | 'review' | 'faculty';
export type MeetingStatus = 'scheduled' | 'upcoming' | 'ongoing' | 'completed' | 'cancelled';

export interface Meeting {
  _id: string;
  id?: string;
  title: string;
  description?: string;
  date: string;
  time?: string;
  type: MeetingType;
  location?: string;
  status: MeetingStatus;
  isActive?: boolean;
  notes?: string;
  outcomes?: string;
  organizer?: User | string;
  participants?: Array<User | string>;
  project?: Project | string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Resource {
  _id: string;
  id?: string;
  title: string;
  description?: string;
  type: string;
  category: string;
  fileSize?: string;
  fileType?: string;
  downloadsCount?: number;
  status?: 'active' | 'archived' | 'draft';
  tags?: string[];
  url: string;
  uploadedBy?: User | string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AppNotification {
  _id: string;
  id?: string;
  user: string;
  message: string;
  title?: string;
  type: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
  metadata?: Record<string, unknown>;
  createdAt?: string;
}

export interface StudentRecord {
  _id: string;
  id?: string;
  name: string;
  email: string;
  enrollmentNumber: string;
  department: string;
  year?: number;
  semester?: string;
  academicYear?: string;
  phone?: string;
  status: string;
  avatar?: string | null;
  projects?: Project[];
}

export interface StaffRecord {
  _id: string;
  id?: string;
  name: string;
  email: string;
  facultyId?: string;
  department?: string;
  designation?: string;
  qualification?: string;
  specialization?: string;
  phone?: string;
  status: string;
  joiningDate?: string;
  avatar?: string | null;
  role: string;
}

export interface AuditLogEntry {
  _id: string;
  id?: string;
  action: string;
  user?: User | string;
  details?: string;
  status: 'Success' | 'Failed' | 'Warning';
  ip?: string;
  createdAt?: string;
}

export interface BackupEntry {
  id: string;
  _id?: string;
  name: string;
  type: string;
  size: string;
  sizeBytes?: number;
  totalDocuments?: number;
  collections?: Array<{ name: string; count: number }>;
  date: string;
  createdAt?: string;
  restoredAt?: string | null;
  status: string;
}

export interface DashboardDeadline {
  id: string;
  title: string;
  projectTitle?: string;
  date?: string;
  due?: string;
  time?: string;
  daysLeft?: number;
  priority?: string;
  status?: string;
  type?: string;
}

export interface DashboardMeeting {
  id: string;
  title: string;
  date: string;
  time?: string | null;
  location?: string;
  type?: string;
  participants?: number;
}

export interface DashboardActivity {
  id: string;
  title: string;
  type?: string;
  updatedAt?: string;
  owner?: { name: string } | null;
  status?: string;
  description?: string;
}

export interface DashboardProjectProgress {
  id?: string;
  name: string;
  progress: number;
  status?: string;
  color?: string;
  students?: number;
}

export interface AdminDashboardData {
  totalUsers: number;
  totalStudents: number;
  activeStudents: number;
  activeFaculty: number;
  totalProjects: number;
  activeProjects: number;
  pendingApprovals: number;
  completionRate: number;
  projectGrowth?: string;
  userGrowth?: string;
  systemHealth?: number;
  systemPerformance?: number;
  activeUsers?: number;
  telemetry?: Array<{ time?: string; performance?: number; users?: number }>;
  chartData?: Array<{ time?: string; performance?: number; users?: number }>;
  todayMeetings: DashboardMeeting[];
  upcomingDeadlines: DashboardDeadline[];
  recentActivities: DashboardActivity[];
  projectProgress: DashboardProjectProgress[];
}

export interface FacultyDashboardData {
  totalProjects: number;
  myProjects: number;
  activeStudents: number;
  pendingReviews: number;
  upcomingDeadlines: DashboardDeadline[];
  todayMeetings: DashboardMeeting[];
  recentActivities: DashboardActivity[];
  projectProgress: DashboardProjectProgress[];
}

export interface StudentDashboardData {
  myProjects: number;
  projectStatus: string | null;
  myMilestones: number;
  completedAssignments: number;
  upcomingDeadlines: DashboardDeadline[];
  todayMeetings: DashboardMeeting[];
  currentGrade: string;
  recentActivities: DashboardActivity[];
  projectProgress: DashboardProjectProgress[];
}
