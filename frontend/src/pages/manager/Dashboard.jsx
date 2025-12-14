import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from '../../components/layout/Sidebar';
import ManagerDashboardHome from './DashboardHome';
import Employees from './Employees';
import Roles from './Roles';
import Schedules from './Schedules';
import Leaves from './Leaves';
import Attendance from './Attendance';
import Messages from './Messages';

const Dashboard = ({ user, onLogout }) => {
  return (
    <div className="flex h-screen bg-gray-100">
      <Sidebar user={user} onLogout={onLogout} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          <Routes>
            <Route path="/dashboard" element={<ManagerDashboardHome user={user} />} />
            <Route path="/employees" element={<Employees user={user} />} />
            <Route path="/roles" element={<Roles user={user} />} />
            <Route path="/schedules" element={<Schedules user={user} />} />
            <Route path="/leaves" element={<Leaves user={user} />} />
            <Route path="/attendance" element={<Attendance user={user} />} />
            <Route path="/messages" element={<Messages user={user} />} />
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
