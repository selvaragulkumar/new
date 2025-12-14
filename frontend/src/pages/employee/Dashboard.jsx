import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from '../../components/layout/Sidebar';
import EmployeeDashboardHome from './DashboardHome';
import CheckIn from './CheckIn';
import Schedule from './Schedule';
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
            <Route path="/dashboard" element={<EmployeeDashboardHome user={user} />} />
            <Route path="/check-in" element={<CheckIn user={user} />} />
            <Route path="/schedule" element={<Schedule user={user} />} />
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
