"""
Pydantic schemas for request/response validation
"""

from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import date, datetime
from app.models import UserRole, LeaveStatus


# Token schemas
class Token(BaseModel):
    access_token: str
    token_type: str
    user: dict


class TokenData(BaseModel):
    username: Optional[str] = None


# User schemas
class UserBase(BaseModel):
    username: str
    email: EmailStr
    full_name: str
    role: UserRole


class UserCreate(UserBase):
    password: str
    department_id: Optional[int] = None


class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    full_name: str
    role: UserRole
    department_id: Optional[int] = None
    employee_id: Optional[int] = None
    is_active: bool

    class Config:
        from_attributes = True


# Department schemas
class DepartmentBase(BaseModel):
    name: str
    description: Optional[str] = None


class DepartmentCreate(DepartmentBase):
    manager_id: Optional[int] = None


class DepartmentResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]
    manager_id: Optional[int]
    is_active: bool

    class Config:
        from_attributes = True


# Employee schemas
class EmployeeBase(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    phone: Optional[str] = None
    address: Optional[str] = None
    department_id: int
    role_id: Optional[int] = None
    weekly_hours: float = 40
    daily_max_hours: float = 8
    shifts_per_week: int = 5
    skills: List[str] = []


class EmployeeCreate(EmployeeBase):
    hire_date: Optional[date] = None


class EmployeeResponse(BaseModel):
    id: int
    first_name: str
    last_name: str
    email: str
    phone: Optional[str]
    address: Optional[str]
    department_id: int
    role_id: Optional[int]
    weekly_hours: float
    daily_max_hours: float
    shifts_per_week: int
    skills: List[str]
    is_active: bool

    class Config:
        from_attributes = True


# Role schemas
class RoleBase(BaseModel):
    name: str
    description: Optional[str] = None
    department_id: int
    start_time: str = "09:00"
    end_time: str = "17:00"
    required_count: int = 1
    priority: int = 50
    required_skills: List[str] = []
    break_minutes: int = 60
    weekend_required: bool = False
    schedule_config: dict = {}


class RoleCreate(RoleBase):
    pass


class RoleResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]
    department_id: int
    start_time: str
    end_time: str
    required_count: int
    priority: int
    required_skills: List[str]
    break_minutes: int
    weekend_required: bool
    schedule_config: dict
    is_active: bool

    class Config:
        from_attributes = True


# Leave Request schemas
class LeaveRequestBase(BaseModel):
    employee_id: int
    start_date: date
    end_date: date
    leave_type: str
    reason: Optional[str] = None


class LeaveRequestCreate(LeaveRequestBase):
    pass


class LeaveRequestResponse(BaseModel):
    id: int
    employee_id: int
    start_date: date
    end_date: date
    leave_type: str
    reason: Optional[str]
    status: LeaveStatus
    reviewed_by: Optional[int]
    reviewed_at: Optional[datetime]
    review_notes: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


class LeaveApproval(BaseModel):
    review_notes: Optional[str] = None


# Message schemas
class MessageBase(BaseModel):
    subject: Optional[str] = None
    message: str
    recipient_id: Optional[int] = None
    department_id: Optional[int] = None


class MessageCreate(MessageBase):
    pass


class MessageResponse(BaseModel):
    id: int
    sender_id: int
    recipient_id: Optional[int]
    department_id: Optional[int]
    subject: Optional[str]
    message: str
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True


# Check-In schemas
class CheckInCreate(BaseModel):
    location: Optional[str] = None


class CheckOutCreate(BaseModel):
    notes: Optional[str] = None


class CheckInResponse(BaseModel):
    id: int
    employee_id: int
    schedule_id: Optional[int]
    date: date
    check_in_time: Optional[datetime]
    check_out_time: Optional[datetime]
    check_in_status: Optional[str]

    class Config:
        from_attributes = True


# Schedule schemas
class ScheduleCreate(BaseModel):
    employee_id: int
    role_id: int
    date: date
    start_time: str
    end_time: str
    notes: Optional[str] = None


class ScheduleUpdate(BaseModel):
    employee_id: Optional[int] = None
    role_id: Optional[int] = None
    date: Optional[date] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None


class ScheduleResponse(BaseModel):
    id: int
    department_id: int
    employee_id: int
    role_id: int
    date: date
    start_time: Optional[str]
    end_time: Optional[str]
    status: str
    notes: Optional[str]

    class Config:
        from_attributes = True


# Dashboard schemas
class EmployeeDashboard(BaseModel):
    todays_schedule: Optional[ScheduleResponse]
    weekly_stats: dict
    upcoming_shifts: List[ScheduleResponse]
    check_in_status: Optional[CheckInResponse]


class ManagerDashboard(BaseModel):
    department_stats: dict
    pending_leaves_count: int
    recent_activity: List[dict]
    todays_attendance: List[dict]


class AdminDashboard(BaseModel):
    system_stats: dict
    department_summary: List[dict]
    recent_activity: List[dict]


# Quick Action schemas
class QuickActionResponse(BaseModel):
    id: int
    title: str
    description: Optional[str]
    icon: str
    action_url: str
    color: str
    order: int

    class Config:
        from_attributes = True


# Notification schemas
class NotificationResponse(BaseModel):
    id: int
    user_id: int
    title: str
    message: str
    notification_type: Optional[str]
    related_id: Optional[int]
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True


class NotificationCreate(BaseModel):
    user_id: int
    title: str
    message: str
    notification_type: Optional[str] = None
    related_id: Optional[int] = None
