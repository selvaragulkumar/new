"""
Database Initialization Script
Run: python init_db.py
"""

import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from datetime import date
from app.database import DATABASE_URL
from app.models import Base, User, Department, Employee, Role, QuickAction, UserRole
from app.auth import get_password_hash

async def init_database():
    print("🔄 Connecting to database...")
    engine = create_async_engine(DATABASE_URL, echo=True)
    
    print("📋 Creating tables...")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    
    print("✅ Tables created!")
    
    # Import session maker
    from sqlalchemy.orm import sessionmaker
    from sqlalchemy.ext.asyncio import AsyncSession
    
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    
    print("🌱 Seeding data...")
    
    async with async_session() as session:
        # Admin
        admin = User(
            username="admin",
            email="admin@company.com",
            hashed_password=get_password_hash("admin123"),
            full_name="System Administrator",
            role=UserRole.ADMIN,
            is_active=True
        )
        session.add(admin)
        await session.flush()
        
        # Departments
        dept_assembly = Department(
            name="Assembly",
            description="Assembly line operations",
            created_by=admin.id
        )
        session.add(dept_assembly)
        
        dept_production = Department(
            name="Production",
            description="Production operations",
            created_by=admin.id
        )
        session.add(dept_production)
        await session.flush()
        
        # Managers
        manager1 = User(
            username="manager1",
            email="manager1@company.com",
            hashed_password=get_password_hash("manager123"),
            full_name="John Manager",
            role=UserRole.MANAGER,
            department_id=dept_assembly.id,
            is_active=True
        )
        session.add(manager1)
        
        manager2 = User(
            username="manager2",
            email="manager2@company.com",
            hashed_password=get_password_hash("manager123"),
            full_name="Sarah Manager",
            role=UserRole.MANAGER,
            department_id=dept_production.id,
            is_active=True
        )
        session.add(manager2)
        await session.flush()
        
        # Update department managers
        dept_assembly.manager_id = manager1.id
        dept_production.manager_id = manager2.id
        
        # Roles (Shift Types)
        role_day = Role(
            name="Day Shift",
            description="Morning shift for assembly line",
            department_id=dept_assembly.id,
            start_time="05:00",
            end_time="14:00",
            required_count=5,
            priority=70,
            required_skills=["assembly", "quality-control"],
            break_minutes=60,
            weekend_required=False,
            schedule_config={
                "Monday": {"enabled": True, "startTime": "05:00", "endTime": "14:00"},
                "Tuesday": {"enabled": True, "startTime": "05:00", "endTime": "14:00"},
                "Wednesday": {"enabled": True, "startTime": "05:00", "endTime": "14:00"},
                "Thursday": {"enabled": True, "startTime": "06:00", "endTime": "15:00"},
                "Friday": {"enabled": True, "startTime": "04:00", "endTime": "13:00"},
                "Saturday": {"enabled": False, "startTime": "09:00", "endTime": "17:00"},
                "Sunday": {"enabled": False, "startTime": "09:00", "endTime": "17:00"}
            }
        )
        session.add(role_day)

        role_night = Role(
            name="Night Shift",
            description="Evening shift for assembly line",
            department_id=dept_assembly.id,
            start_time="14:00",
            end_time="23:00",
            required_count=3,
            priority=30,
            required_skills=["assembly"],
            break_minutes=60,
            weekend_required=False,
            schedule_config={
                "Monday": {"enabled": True, "startTime": "14:00", "endTime": "23:00"},
                "Tuesday": {"enabled": True, "startTime": "14:00", "endTime": "23:00"},
                "Wednesday": {"enabled": True, "startTime": "14:00", "endTime": "23:00"},
                "Thursday": {"enabled": True, "startTime": "15:00", "endTime": "00:00"},
                "Friday": {"enabled": False, "startTime": "09:00", "endTime": "17:00"},
                "Saturday": {"enabled": False, "startTime": "09:00", "endTime": "17:00"},
                "Sunday": {"enabled": False, "startTime": "09:00", "endTime": "17:00"}
            }
        )
        session.add(role_night)

        role_prod = Role(
            name="Production Day",
            description="Standard production shift",
            department_id=dept_production.id,
            start_time="09:00",
            end_time="17:00",
            required_count=4,
            priority=100,
            required_skills=["machining"],
            break_minutes=60,
            weekend_required=False,
            schedule_config={
                "Monday": {"enabled": True, "startTime": "09:00", "endTime": "17:00"},
                "Tuesday": {"enabled": True, "startTime": "09:00", "endTime": "17:00"},
                "Wednesday": {"enabled": True, "startTime": "09:00", "endTime": "17:00"},
                "Thursday": {"enabled": True, "startTime": "09:00", "endTime": "17:00"},
                "Friday": {"enabled": True, "startTime": "09:00", "endTime": "17:00"},
                "Saturday": {"enabled": False, "startTime": "09:00", "endTime": "17:00"},
                "Sunday": {"enabled": False, "startTime": "09:00", "endTime": "17:00"}
            }
        )
        session.add(role_prod)
        await session.flush()
        
        # Employees with accounts
        employees = [
            {
                "first_name": "John", "last_name": "Smith",
                "email": "john.smith@company.com",
                "phone": "+1-555-0101", "address": "123 Main St, City",
                "department_id": dept_production.id,
                "role_id": role_prod.id, "weekly_hours": 40, "daily_max_hours": 8,
                "shifts_per_week": 5, "skills": ["machining", "quality-control"],
                "hire_date": date(2023, 1, 15)
            },
            {
                "first_name": "Sarah", "last_name": "Johnson",
                "email": "sarah.j@company.com",
                "phone": "+1-555-0102", "address": "456 Oak Ave, City",
                "department_id": dept_assembly.id,
                "role_id": role_day.id, "weekly_hours": 40, "daily_max_hours": 8,
                "shifts_per_week": 5, "skills": ["assembly", "machining"],
                "hire_date": date(2023, 2, 1)
            },
            {
                "first_name": "Michael", "last_name": "Chen",
                "email": "michael.c@company.com",
                "phone": "+1-555-0103", "address": "789 Pine Rd, City",
                "department_id": dept_assembly.id,
                "role_id": role_day.id, "weekly_hours": 48, "daily_max_hours": 8,
                "shifts_per_week": 6, "skills": ["supervision", "safety"],
                "hire_date": date(2022, 11, 10)
            }
        ]

        for emp_data in employees:
            emp = Employee(**emp_data)
            session.add(emp)
            await session.flush()

            # Create employee user account
            username = emp_data["email"].split("@")[0]
            full_name = f"{emp_data['first_name']} {emp_data['last_name']}"
            emp_user = User(
                username=username,
                email=emp_data["email"],
                hashed_password=get_password_hash("employee123"),
                full_name=full_name,
                role=UserRole.EMPLOYEE,
                department_id=emp_data["department_id"],
                employee_id=emp.id,
                is_active=True
            )
            session.add(emp_user)
        
        # Quick Actions - Admin
        actions = [
            QuickAction(role=UserRole.ADMIN, title="Create Manager", description="Add new manager",
                       icon="UserPlus", action_url="/admin/managers/new", color="blue", order=1),
            QuickAction(role=UserRole.ADMIN, title="Create Department", description="Add department",
                       icon="Building", action_url="/admin/departments/new", color="purple", order=2),
            QuickAction(role=UserRole.ADMIN, title="View Analytics", description="System analytics",
                       icon="BarChart", action_url="/admin/analytics", color="green", order=3),
            QuickAction(role=UserRole.ADMIN, title="All Messages", description="View messages",
                       icon="Mail", action_url="/messages", color="orange", order=4),
            
            # Manager
            QuickAction(role=UserRole.MANAGER, title="Add Employee", description="Add new employee",
                       icon="UserPlus", action_url="/employees/new", color="blue", order=1),
            QuickAction(role=UserRole.MANAGER, title="Generate Schedule", description="Create schedule",
                       icon="Calendar", action_url="/schedules/generate", color="green", order=2),
            QuickAction(role=UserRole.MANAGER, title="Pending Leaves", description="Review requests",
                       icon="Clock", action_url="/leaves/pending", color="yellow", order=3),
            QuickAction(role=UserRole.MANAGER, title="Today's Attendance", description="View attendance",
                       icon="UserCheck", action_url="/attendance/today", color="purple", order=4),
            QuickAction(role=UserRole.MANAGER, title="Send Message", description="Message employees",
                       icon="Send", action_url="/messages/new", color="orange", order=5),
            QuickAction(role=UserRole.MANAGER, title="View Reports", description="Department reports",
                       icon="FileText", action_url="/reports", color="indigo", order=6),
            
            # Employee
            QuickAction(role=UserRole.EMPLOYEE, title="Check In", description="Clock in for shift",
                       icon="LogIn", action_url="/check-in", color="green", order=1),
            QuickAction(role=UserRole.EMPLOYEE, title="Check Out", description="Clock out",
                       icon="LogOut", action_url="/check-out", color="red", order=2),
            QuickAction(role=UserRole.EMPLOYEE, title="My Schedule", description="View shifts",
                       icon="Calendar", action_url="/my-schedule", color="blue", order=3),
            QuickAction(role=UserRole.EMPLOYEE, title="Request Leave", description="Submit request",
                       icon="PlaneTakeoff", action_url="/leaves/new", color="purple", order=4),
            QuickAction(role=UserRole.EMPLOYEE, title="Message Manager", description="Send message",
                       icon="Mail", action_url="/messages/new", color="orange", order=5),
            QuickAction(role=UserRole.EMPLOYEE, title="My Attendance", description="View history",
                       icon="History", action_url="/my-attendance", color="indigo", order=6),
        ]
        
        for action in actions:
            session.add(action)
        
        await session.commit()
    
    print("✅ Database initialized!")
    print("\n📊 Created:")
    print("   - 1 Admin (admin/admin123)")
    print("   - 2 Managers (manager1/manager123, manager2/manager123)")
    print("   - 3 Employees (john.smith/employee123, etc.)")
    print("   - 2 Departments")
    print("   - 3 Shift Roles")
    print("   - Quick Actions for all roles")
    print("\n🚀 Ready!")
    
    await engine.dispose()

if __name__ == "__main__":
    asyncio.run(init_database())
