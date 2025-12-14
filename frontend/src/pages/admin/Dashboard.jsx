import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from '../../components/layout/Sidebar';
import Header from '../../components/layout/Header';
import Card from '../../components/common/Card';
import QuickActions from '../../components/layout/QuickActions';
import Managers from './Managers';
import Departments from './Departments';
import { getQuickActions, listUsers, listDepartments } from '../../services/api';
import { Users, Building2, UserCog, TrendingUp } from 'lucide-react';

const AdminDashboardHome = () => {
  const [quickActions, setQuickActions] = useState([]);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalDepartments: 0,
    totalManagers: 0,
    totalEmployees: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [actionsRes, usersRes, deptRes] = await Promise.all([
        getQuickActions(),
        listUsers(),
        listDepartments()
      ]);

      setQuickActions(actionsRes.data);

      const users = usersRes.data;
      setStats({
        totalUsers: users.length,
        totalDepartments: deptRes.data.length,
        totalManagers: users.filter(u => u.role === 'manager').length,
        totalEmployees: users.filter(u => u.role === 'employee').length
      });
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { title: 'Total Users', value: stats.totalUsers, icon: Users, color: 'blue' },
    { title: 'Departments', value: stats.totalDepartments, icon: Building2, color: 'green' },
    { title: 'Managers', value: stats.totalManagers, icon: UserCog, color: 'purple' },
    { title: 'Employees', value: stats.totalEmployees, icon: TrendingUp, color: 'orange' }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-xl text-gray-500">Loading...</div>
      </div>
    );
  }

  return (
    <div>
      <Header title="Admin Dashboard" subtitle="Manage your organization" />

      <div className="p-6">
        <QuickActions actions={quickActions} />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          {statCards.map((stat, index) => (
            <Card key={index} padding={false}>
              <div className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">{stat.title}</p>
                    <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
                  </div>
                  <div className={`p-3 bg-${stat.color}-100 rounded-lg`}>
                    <stat.icon className={`w-8 h-8 text-${stat.color}-600`} />
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>

        <Card title="System Overview">
          <div className="space-y-4">
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">Recent Activity</h4>
              <p className="text-gray-600">System is running smoothly. All services operational.</p>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">Quick Stats</h4>
              <p className="text-gray-600">
                Managing {stats.totalDepartments} departments with {stats.totalManagers} managers
                overseeing {stats.totalEmployees} employees.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

const Dashboard = ({ user, onLogout }) => {
  return (
    <div className="flex h-screen bg-gray-100">
      <Sidebar user={user} onLogout={onLogout} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          <Routes>
            <Route path="/dashboard" element={<AdminDashboardHome />} />
            <Route path="/managers" element={<Managers />} />
            <Route path="/departments" element={<Departments />} />
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
