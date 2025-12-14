"""
FastAPI Main Application - Shift Scheduler V5.1
Complete with Employee Portal, Messaging, and Check-In/Out
"""

from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_, func
from datetime import datetime, timedelta, date
from typing import List, Dict
from collections import defaultdict

from ortools.sat.python import cp_model

from app.config import settings
from app.database import get_db
from app.models import (
    User, Department, Employee, Role, Schedule, LeaveRequest,
    CheckInOut, Message, Notification, QuickAction, SimulatedDate,
    UserRole, LeaveStatus
)
from app.schemas import *
from app.auth import (
    get_password_hash, verify_password, create_access_token,
    get_current_active_user, require_admin, require_manager, require_employee
)

app = FastAPI(
    title="Shift Scheduler V5.1 API",
    description="Complete Employee Portal with Check-In/Out and Messaging",
    version="5.1.0"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Health check
@app.get("/")
async def root():
    return {
        "message": "Shift Scheduler V5.1 API",
        "version": "5.1.0",
        "status": "running",
        "features": ["employee-portal", "messaging", "check-in-out", "leave-approval"]
    }


# Authentication
@app.post("/token", response_model=Token)
async def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(User).filter(User.username == form_data.username))
    user = result.scalar_one_or_none()
    
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Update last login
    user.last_login = datetime.utcnow()
    await db.commit()
    
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.username},
        expires_delta=access_token_expires
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role,
            "department_id": user.department_id,
            "employee_id": user.employee_id
        }
    }


@app.get("/users/me", response_model=UserResponse)
async def read_users_me(current_user: User = Depends(get_current_active_user)):
    return current_user


# Quick Actions
@app.get("/quick-actions", response_model=List[QuickActionResponse])
async def get_quick_actions(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(QuickAction).filter(
            QuickAction.role == current_user.role,
            QuickAction.is_active == True
        ).order_by(QuickAction.order)
    )
    return result.scalars().all()


# Admin: User Management
@app.post("/admin/users", response_model=UserResponse)
async def create_user(
    user_data: UserCreate,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    # Check if username exists
    result = await db.execute(select(User).filter(User.username == user_data.username))
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Username already exists")
    
    new_user = User(
        username=user_data.username,
        email=user_data.email,
        hashed_password=get_password_hash(user_data.password),
        full_name=user_data.full_name,
        role=user_data.role,
        department_id=user_data.department_id
    )
    
    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)
    
    return new_user


@app.get("/admin/users", response_model=List[UserResponse])
async def list_users(
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(User))
    return result.scalars().all()


# Departments
@app.post("/departments", response_model=DepartmentResponse)
async def create_department(
    dept_data: DepartmentCreate,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    department = Department(
        name=dept_data.name,
        description=dept_data.description,
        manager_id=dept_data.manager_id,
        created_by=current_user.id
    )
    
    db.add(department)
    await db.commit()
    await db.refresh(department)
    
    return department


@app.get("/departments", response_model=List[DepartmentResponse])
async def list_departments(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    if current_user.role == UserRole.ADMIN:
        result = await db.execute(select(Department).filter(Department.is_active == True))
    else:
        result = await db.execute(
            select(Department).filter(
                Department.id == current_user.department_id,
                Department.is_active == True
            )
        )
    
    return result.scalars().all()


# Employees
@app.post("/employees", response_model=EmployeeResponse)
async def create_employee(
    emp_data: EmployeeCreate,
    current_user: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db)
):
    # Managers can only create in their department
    if current_user.role == UserRole.MANAGER and emp_data.department_id != current_user.department_id:
        raise HTTPException(status_code=403, detail="Can only create employees in your department")
    
    employee = Employee(**emp_data.dict())
    db.add(employee)
    await db.commit()
    await db.refresh(employee)
    
    return employee


@app.get("/employees", response_model=List[EmployeeResponse])
async def list_employees(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    if current_user.role == UserRole.ADMIN:
        result = await db.execute(select(Employee).filter(Employee.is_active == True))
    elif current_user.role == UserRole.MANAGER:
        result = await db.execute(
            select(Employee).filter(
                Employee.department_id == current_user.department_id,
                Employee.is_active == True
            )
        )
    else:  # Employee
        result = await db.execute(
            select(Employee).filter(
                Employee.id == current_user.employee_id,
                Employee.is_active == True
            )
        )
    
    return result.scalars().all()


@app.put("/employees/{employee_id}", response_model=EmployeeResponse)
async def update_employee(
    employee_id: int,
    emp_data: EmployeeCreate,
    current_user: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Employee).filter(Employee.id == employee_id))
    employee = result.scalar_one_or_none()
    
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    if current_user.role == UserRole.MANAGER and employee.department_id != current_user.department_id:
        raise HTTPException(status_code=403, detail="Can only edit employees in your department")
    
    for key, value in emp_data.dict().items():
        setattr(employee, key, value)
    
    employee.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(employee)
    
    return employee


@app.delete("/employees/{employee_id}")
async def delete_employee(
    employee_id: int,
    current_user: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Employee).filter(Employee.id == employee_id))
    employee = result.scalar_one_or_none()
    
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    if current_user.role == UserRole.MANAGER and employee.department_id != current_user.department_id:
        raise HTTPException(status_code=403, detail="Can only delete employees in your department")
    
    employee.is_active = False
    await db.commit()
    
    return {"message": "Employee deleted successfully"}


# Roles
@app.post("/roles", response_model=RoleResponse)
async def create_role(
    role_data: RoleCreate,
    current_user: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db)
):
    if current_user.role == UserRole.MANAGER and role_data.department_id != current_user.department_id:
        raise HTTPException(status_code=403, detail="Can only create roles in your department")
    
    role = Role(**role_data.dict())
    db.add(role)
    await db.commit()
    await db.refresh(role)
    
    return role


@app.get("/roles", response_model=List[RoleResponse])
async def list_roles(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    if current_user.role == UserRole.ADMIN:
        result = await db.execute(select(Role).filter(Role.is_active == True))
    else:
        result = await db.execute(
            select(Role).filter(
                Role.department_id == current_user.department_id,
                Role.is_active == True
            )
        )
    
    return result.scalars().all()


# Employee: Check-In/Out
@app.post("/employee/check-in", response_model=CheckInResponse)
async def check_in(
    check_in_data: CheckInCreate,
    current_user: User = Depends(require_employee),
    db: AsyncSession = Depends(get_db)
):
    today = date.today()
    
    # Check if already checked in
    result = await db.execute(
        select(CheckInOut).filter(
            CheckInOut.employee_id == current_user.employee_id,
            CheckInOut.date == today,
            CheckInOut.check_out_time == None
        )
    )
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Already checked in")
    
    # Get today's schedule
    result = await db.execute(
        select(Schedule).filter(
            Schedule.employee_id == current_user.employee_id,
            Schedule.date == today
        )
    )
    schedule = result.scalar_one_or_none()
    
    if not schedule:
        raise HTTPException(status_code=400, detail="No scheduled shift for today")
    
    # Calculate late status
    now = datetime.now()
    scheduled_time = datetime.strptime(schedule.start_time, "%H:%M")
    scheduled_datetime = datetime.combine(today, scheduled_time.time())
    diff_minutes = (now - scheduled_datetime).total_seconds() / 60
    
    if diff_minutes <= 0:
        status_val = "on-time"
    elif diff_minutes <= 15:
        status_val = "slightly-late"
    else:
        status_val = "late"
    
    # Create check-in record
    check_in = CheckInOut(
        employee_id=current_user.employee_id,
        schedule_id=schedule.id,
        date=today,
        check_in_time=now,
        check_in_status=status_val,
        location=check_in_data.location
    )
    
    db.add(check_in)
    await db.commit()
    await db.refresh(check_in)
    
    return check_in


@app.post("/employee/check-out", response_model=CheckInResponse)
async def check_out(
    check_out_data: CheckOutCreate,
    current_user: User = Depends(require_employee),
    db: AsyncSession = Depends(get_db)
):
    today = date.today()

    # Find today's check-in
    result = await db.execute(
        select(CheckInOut).filter(
            CheckInOut.employee_id == current_user.employee_id,
            CheckInOut.date == today,
            CheckInOut.check_out_time == None
        )
    )
    check_in = result.scalar_one_or_none()

    if not check_in:
        raise HTTPException(status_code=400, detail="No active check-in found")

    check_in.check_out_time = datetime.now()
    check_in.notes = check_out_data.notes

    await db.commit()
    await db.refresh(check_in)

    return check_in


# Attendance Management
@app.get("/attendance", response_model=List[CheckInResponse])
async def get_attendance(
    start_date: date = None,
    end_date: date = None,
    employee_id: int = None,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Get attendance records with optional filters"""
    query = select(CheckInOut)

    # Role-based filtering
    if current_user.role == UserRole.EMPLOYEE:
        query = query.filter(CheckInOut.employee_id == current_user.employee_id)
    elif current_user.role == UserRole.MANAGER:
        # Get employees in manager's department
        subquery = select(Employee.id).filter(Employee.department_id == current_user.department_id)
        query = query.filter(CheckInOut.employee_id.in_(subquery))

    # Additional filters
    if employee_id and current_user.role != UserRole.EMPLOYEE:
        query = query.filter(CheckInOut.employee_id == employee_id)

    if start_date:
        query = query.filter(CheckInOut.date >= start_date)
    if end_date:
        query = query.filter(CheckInOut.date <= end_date)

    result = await db.execute(query.order_by(CheckInOut.date.desc()))
    return result.scalars().all()


@app.get("/attendance/today")
async def get_todays_attendance(
    current_user: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db)
):
    """Get today's attendance summary for manager"""
    today = date.today()

    # Get all employees in department
    emp_result = await db.execute(
        select(Employee).filter(
            Employee.department_id == current_user.department_id,
            Employee.is_active == True
        )
    )
    employees = emp_result.scalars().all()

    # Get today's schedules
    sched_result = await db.execute(
        select(Schedule).filter(
            Schedule.department_id == current_user.department_id,
            Schedule.date == today
        )
    )
    schedules = sched_result.scalars().all()

    # Get today's check-ins
    checkin_result = await db.execute(
        select(CheckInOut).filter(
            CheckInOut.date == today
        )
    )
    checkins = {c.employee_id: c for c in checkin_result.scalars().all()}

    # Build attendance summary
    attendance_summary = []
    for schedule in schedules:
        checkin = checkins.get(schedule.employee_id)

        status = "absent"
        if checkin:
            if checkin.check_out_time:
                status = "completed"
            elif checkin.check_in_status == "on-time":
                status = "present"
            else:
                status = checkin.check_in_status

        attendance_summary.append({
            "employee_id": schedule.employee_id,
            "schedule_id": schedule.id,
            "scheduled_time": f"{schedule.start_time} - {schedule.end_time}",
            "check_in_time": checkin.check_in_time.isoformat() if checkin and checkin.check_in_time else None,
            "check_out_time": checkin.check_out_time.isoformat() if checkin and checkin.check_out_time else None,
            "status": status
        })

    return {
        "date": today.isoformat(),
        "total_scheduled": len(schedules),
        "total_checked_in": len(checkins),
        "attendance": attendance_summary
    }


@app.get("/attendance/stats")
async def get_attendance_stats(
    start_date: date,
    end_date: date,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Get attendance statistics"""
    query = select(CheckInOut).filter(
        CheckInOut.date >= start_date,
        CheckInOut.date <= end_date
    )

    if current_user.role == UserRole.EMPLOYEE:
        query = query.filter(CheckInOut.employee_id == current_user.employee_id)
    elif current_user.role == UserRole.MANAGER:
        subquery = select(Employee.id).filter(Employee.department_id == current_user.department_id)
        query = query.filter(CheckInOut.employee_id.in_(subquery))

    result = await db.execute(query)
    records = result.scalars().all()

    total = len(records)
    on_time = len([r for r in records if r.check_in_status == "on-time"])
    late = len([r for r in records if r.check_in_status in ["slightly-late", "late"]])

    return {
        "total_days": total,
        "on_time": on_time,
        "late": late,
        "on_time_percentage": round((on_time / total * 100) if total > 0 else 0, 2)
    }


# Leave Requests
@app.post("/leave-requests", response_model=LeaveRequestResponse)
async def create_leave_request(
    leave_data: LeaveRequestCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    # Employee can only request for themselves
    if current_user.role == UserRole.EMPLOYEE and leave_data.employee_id != current_user.employee_id:
        raise HTTPException(status_code=403, detail="Can only request leave for yourself")
    
    leave_request = LeaveRequest(**leave_data.dict())
    db.add(leave_request)
    await db.commit()
    await db.refresh(leave_request)
    
    return leave_request


@app.get("/leave-requests", response_model=List[LeaveRequestResponse])
async def list_leave_requests(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    if current_user.role == UserRole.EMPLOYEE:
        result = await db.execute(
            select(LeaveRequest).filter(LeaveRequest.employee_id == current_user.employee_id)
        )
    elif current_user.role == UserRole.MANAGER:
        # Get all leave requests for employees in manager's department
        result = await db.execute(
            select(LeaveRequest)
            .join(Employee)
            .filter(Employee.department_id == current_user.department_id)
        )
    else:  # Admin
        result = await db.execute(select(LeaveRequest))
    
    return result.scalars().all()


@app.post("/manager/approve-leave/{leave_id}")
async def approve_leave(
    leave_id: int,
    approval_data: LeaveApproval,
    current_user: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(LeaveRequest).filter(LeaveRequest.id == leave_id))
    leave_request = result.scalar_one_or_none()
    
    if not leave_request:
        raise HTTPException(status_code=404, detail="Leave request not found")
    
    leave_request.status = LeaveStatus.APPROVED
    leave_request.reviewed_by = current_user.id
    leave_request.reviewed_at = datetime.utcnow()
    leave_request.review_notes = approval_data.review_notes
    
    await db.commit()
    
    return {"message": "Leave approved successfully"}


@app.post("/manager/reject-leave/{leave_id}")
async def reject_leave(
    leave_id: int,
    approval_data: LeaveApproval,
    current_user: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(LeaveRequest).filter(LeaveRequest.id == leave_id))
    leave_request = result.scalar_one_or_none()
    
    if not leave_request:
        raise HTTPException(status_code=404, detail="Leave request not found")
    
    leave_request.status = LeaveStatus.REJECTED
    leave_request.reviewed_by = current_user.id
    leave_request.reviewed_at = datetime.utcnow()
    leave_request.review_notes = approval_data.review_notes
    
    await db.commit()
    
    return {"message": "Leave rejected"}


# Messages
@app.post("/messages", response_model=MessageResponse)
async def send_message(
    message_data: MessageCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    message = Message(
        sender_id=current_user.id,
        recipient_id=message_data.recipient_id,
        department_id=message_data.department_id,
        subject=message_data.subject,
        message=message_data.message
    )
    
    db.add(message)
    await db.commit()
    await db.refresh(message)
    
    return message


@app.get("/messages", response_model=List[MessageResponse])
async def get_messages(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    # Get messages sent to user or their department
    result = await db.execute(
        select(Message).filter(
            or_(
                and_(
                    Message.recipient_id == current_user.id,
                    Message.is_deleted_by_recipient == False
                ),
                and_(
                    Message.department_id == current_user.department_id,
                    Message.is_deleted_by_recipient == False
                )
            )
        ).order_by(Message.created_at.desc())
    )
    
    return result.scalars().all()


@app.delete("/messages/{message_id}")
async def delete_message(
    message_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Message).filter(Message.id == message_id))
    message = result.scalar_one_or_none()
    
    if not message:
        raise HTTPException(status_code=404, detail="Message not found")
    
    # Soft delete based on user role
    if message.sender_id == current_user.id:
        message.is_deleted_by_sender = True
    elif message.recipient_id == current_user.id:
        message.is_deleted_by_recipient = True
    else:
        raise HTTPException(status_code=403, detail="Cannot delete this message")
    
    await db.commit()

    return {"message": "Message deleted"}


# Notifications
@app.get("/notifications", response_model=List[NotificationResponse])
async def get_notifications(
    unread_only: bool = False,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    query = select(Notification).filter(Notification.user_id == current_user.id)

    if unread_only:
        query = query.filter(Notification.is_read == False)

    result = await db.execute(query.order_by(Notification.created_at.desc()))
    return result.scalars().all()


@app.post("/notifications/{notification_id}/mark-read")
async def mark_notification_read(
    notification_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Notification).filter(
            Notification.id == notification_id,
            Notification.user_id == current_user.id
        )
    )
    notification = result.scalar_one_or_none()

    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")

    notification.is_read = True
    await db.commit()

    return {"message": "Notification marked as read"}


@app.post("/notifications/mark-all-read")
async def mark_all_notifications_read(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Notification).filter(
            Notification.user_id == current_user.id,
            Notification.is_read == False
        )
    )
    notifications = result.scalars().all()

    for notification in notifications:
        notification.is_read = True

    await db.commit()

    return {"message": f"{len(notifications)} notifications marked as read"}


@app.delete("/notifications/{notification_id}")
async def delete_notification(
    notification_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Notification).filter(
            Notification.id == notification_id,
            Notification.user_id == current_user.id
        )
    )
    notification = result.scalar_one_or_none()

    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")

    await db.delete(notification)
    await db.commit()

    return {"message": "Notification deleted"}


# Schedules
@app.get("/schedules", response_model=List[ScheduleResponse])
async def get_schedules(
    start_date: date = None,
    end_date: date = None,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    query = select(Schedule)

    if current_user.role == UserRole.EMPLOYEE:
        query = query.filter(Schedule.employee_id == current_user.employee_id)
    elif current_user.role == UserRole.MANAGER:
        query = query.filter(Schedule.department_id == current_user.department_id)

    if start_date:
        query = query.filter(Schedule.date >= start_date)
    if end_date:
        query = query.filter(Schedule.date <= end_date)

    result = await db.execute(query.order_by(Schedule.date))
    return result.scalars().all()


@app.post("/schedules", response_model=ScheduleResponse)
async def create_schedule(
    schedule_data: ScheduleCreate,
    current_user: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db)
):
    # Get employee to verify department
    result = await db.execute(select(Employee).filter(Employee.id == schedule_data.employee_id))
    employee = result.scalar_one_or_none()

    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    if current_user.role == UserRole.MANAGER and employee.department_id != current_user.department_id:
        raise HTTPException(status_code=403, detail="Can only schedule employees in your department")

    schedule = Schedule(
        department_id=employee.department_id,
        employee_id=schedule_data.employee_id,
        role_id=schedule_data.role_id,
        date=schedule_data.date,
        start_time=schedule_data.start_time,
        end_time=schedule_data.end_time,
        notes=schedule_data.notes,
        status='scheduled'
    )

    db.add(schedule)
    await db.commit()
    await db.refresh(schedule)

    return schedule


@app.put("/schedules/{schedule_id}", response_model=ScheduleResponse)
async def update_schedule(
    schedule_id: int,
    schedule_data: ScheduleUpdate,
    current_user: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Schedule).filter(Schedule.id == schedule_id))
    schedule = result.scalar_one_or_none()

    if not schedule:
        raise HTTPException(status_code=404, detail="Schedule not found")

    if current_user.role == UserRole.MANAGER and schedule.department_id != current_user.department_id:
        raise HTTPException(status_code=403, detail="Can only edit schedules in your department")

    for key, value in schedule_data.dict(exclude_unset=True).items():
        setattr(schedule, key, value)

    schedule.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(schedule)

    return schedule


@app.delete("/schedules/{schedule_id}")
async def delete_schedule(
    schedule_id: int,
    current_user: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Schedule).filter(Schedule.id == schedule_id))
    schedule = result.scalar_one_or_none()

    if not schedule:
        raise HTTPException(status_code=404, detail="Schedule not found")

    if current_user.role == UserRole.MANAGER and schedule.department_id != current_user.department_id:
        raise HTTPException(status_code=403, detail="Can only delete schedules in your department")

    await db.delete(schedule)
    await db.commit()

    return {"message": "Schedule deleted successfully"}


@app.post("/schedules/generate")
async def generate_schedules(
    start_date: date,
    end_date: date,
    current_user: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db)
):
    """
    Generate optimized schedules using OR-Tools constraint solver
    """
    # Get department employees
    emp_result = await db.execute(
        select(Employee).filter(
            Employee.department_id == current_user.department_id,
            Employee.is_active == True
        )
    )
    employees = list(emp_result.scalars().all())

    if not employees:
        raise HTTPException(status_code=400, detail="No active employees in department")

    # Get department roles
    role_result = await db.execute(
        select(Role).filter(
            Role.department_id == current_user.department_id,
            Role.is_active == True
        )
    )
    roles = list(role_result.scalars().all())

    if not roles:
        raise HTTPException(status_code=400, detail="No active roles in department")

    # Get approved leave requests in the date range
    leave_result = await db.execute(
        select(LeaveRequest).filter(
            LeaveRequest.status == LeaveStatus.APPROVED,
            LeaveRequest.start_date <= end_date,
            LeaveRequest.end_date >= start_date
        ).join(Employee).filter(Employee.department_id == current_user.department_id)
    )
    leave_requests = list(leave_result.scalars().all())

    # Build leave map
    employee_leave_dates = defaultdict(set)
    for leave in leave_requests:
        current = leave.start_date
        while current <= leave.end_date:
            employee_leave_dates[leave.employee_id].add(current)
            current += timedelta(days=1)

    # Generate date range
    dates = []
    current = start_date
    while current <= end_date:
        dates.append(current)
        current += timedelta(days=1)

    # Create OR-Tools model
    model = cp_model.CpModel()

    # Decision variables: shifts[employee_id][role_id][date]
    shifts = {}
    for emp in employees:
        shifts[emp.id] = {}
        for role in roles:
            shifts[emp.id][role.id] = {}
            for d in dates:
                # Employee can't work if on leave
                if d in employee_leave_dates[emp.id]:
                    shifts[emp.id][role.id][d] = model.NewConstant(0)
                else:
                    shifts[emp.id][role.id][d] = model.NewBoolVar(f'shift_e{emp.id}_r{role.id}_d{d}')

    # Constraint 1: Each role must have required number of employees per day
    for role in roles:
        for d in dates:
            day_name = d.strftime('%A')
            day_config = role.schedule_config.get(day_name, {})

            if day_config.get('enabled', False):
                # Sum of employees assigned to this role on this day
                model.Add(
                    sum(shifts[emp.id][role.id][d] for emp in employees) >= role.required_count
                )

    # Constraint 2: Employee can only work one shift per day
    for emp in employees:
        for d in dates:
            model.Add(sum(shifts[emp.id][role.id][d] for role in roles) <= 1)

    # Constraint 3: Respect employee weekly hour limits
    for emp in employees:
        # For each week in the range
        week_start = dates[0]
        while week_start <= dates[-1]:
            week_end = min(week_start + timedelta(days=6), dates[-1])
            week_dates = [d for d in dates if week_start <= d <= week_end]

            # Total shifts in this week
            model.Add(
                sum(shifts[emp.id][role.id][d] for role in roles for d in week_dates)
                <= emp.shifts_per_week
            )

            week_start += timedelta(days=7)

    # Constraint 4: Skill matching (prefer employees with required skills)
    # This is a soft constraint implemented via objective function

    # Objective: Maximize skill matches and distribute shifts evenly
    objective_terms = []
    for emp in employees:
        for role in roles:
            for d in dates:
                # Bonus points for skill match
                skill_match = len(set(emp.skills) & set(role.required_skills))
                if skill_match > 0:
                    objective_terms.append(shifts[emp.id][role.id][d] * skill_match * 10)

                # Small penalty for assigning shifts (to distribute evenly)
                objective_terms.append(shifts[emp.id][role.id][d] * -1)

    model.Maximize(sum(objective_terms))

    # Solve
    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = 30.0  # 30 second timeout
    status = solver.Solve(model)

    if status not in [cp_model.OPTIMAL, cp_model.FEASIBLE]:
        raise HTTPException(
            status_code=400,
            detail="Could not generate feasible schedule. Try adjusting constraints or adding more employees."
        )

    # Delete existing schedules in the date range for this department
    await db.execute(
        select(Schedule).filter(
            Schedule.department_id == current_user.department_id,
            Schedule.date >= start_date,
            Schedule.date <= end_date
        )
    )
    await db.execute(
        select(Schedule).filter(
            Schedule.department_id == current_user.department_id,
            Schedule.date >= start_date,
            Schedule.date <= end_date
        ).delete()
    )

    # Create new schedules from solution
    created_schedules = []
    for emp in employees:
        for role in roles:
            for d in dates:
                if solver.Value(shifts[emp.id][role.id][d]) == 1:
                    day_name = d.strftime('%A')
                    day_config = role.schedule_config.get(day_name, {})

                    schedule = Schedule(
                        department_id=current_user.department_id,
                        employee_id=emp.id,
                        role_id=role.id,
                        date=d,
                        start_time=day_config.get('startTime', role.start_time),
                        end_time=day_config.get('endTime', role.end_time),
                        status='scheduled'
                    )
                    db.add(schedule)
                    created_schedules.append({
                        "employee_id": emp.id,
                        "role_id": role.id,
                        "date": d.isoformat(),
                        "start_time": schedule.start_time,
                        "end_time": schedule.end_time
                    })

    await db.commit()

    return {
        "success": True,
        "schedules_created": len(created_schedules),
        "start_date": start_date.isoformat(),
        "end_date": end_date.isoformat(),
        "solver_status": solver.StatusName(status),
        "schedules": created_schedules
    }


@app.get("/schedules/conflicts")
async def check_schedule_conflicts(
    start_date: date,
    end_date: date,
    current_user: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db)
):
    """Check for scheduling conflicts"""
    result = await db.execute(
        select(Schedule).filter(
            Schedule.department_id == current_user.department_id,
            Schedule.date >= start_date,
            Schedule.date <= end_date
        )
    )
    schedules = result.scalars().all()

    # Group by employee and date
    employee_schedules = defaultdict(lambda: defaultdict(list))
    for schedule in schedules:
        employee_schedules[schedule.employee_id][schedule.date].append(schedule)

    conflicts = []
    for emp_id, dates in employee_schedules.items():
        for date, scheds in dates.items():
            if len(scheds) > 1:
                conflicts.append({
                    "employee_id": emp_id,
                    "date": date.isoformat(),
                    "conflicting_schedules": [
                        {
                            "id": s.id,
                            "role_id": s.role_id,
                            "time": f"{s.start_time} - {s.end_time}"
                        }
                        for s in scheds
                    ]
                })

    return {
        "conflicts_found": len(conflicts),
        "conflicts": conflicts
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
