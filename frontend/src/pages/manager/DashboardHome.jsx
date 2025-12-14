import React, { useState, useEffect } from 'react';
import Header from '../../components/layout/Header';
import Card from '../../components/common/Card';
import QuickActions from '../../components/layout/QuickActions';
import { getQuickActions, listEmployees, listLeaveRequests, getSchedules } from '../../services/api';
import { Users, ClipboardList, CalendarDays, UserCheck } from 'lucide-react';

const DashboardHome = ({ user }) => {
  const [quickActions, setQuickActions] = useState([]);
  const [stats, setStats] = useState({
    totalEmployees: 0,
    pendingLeaves: 0,
    todayScheduled: 0,
    activeEmployees: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [actionsRes, employeesRes, leavesRes] = await Promise.all([
        getQuickActions(),
        listEmployees(),
        listLeaveRequests()
      ]);

      setQuickActions(actionsRes.data);

      const employees = employeesRes.data;
      const leaves = leavesRes.data;

      setStats({
        totalEmployees: employees.length,
        pendingLeaves: leaves.filter(l => l.status === 'pending').length,
        todayScheduled: 0,
        activeEmployees: employees.filter(e => e.is_active).length
      });
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { title: 'Total Employees', value: stats.totalEmployees, icon: Users, color: 'blue' },
    { title: 'Pending Leaves', value: stats.pendingLeaves, icon: ClipboardList, color: 'yellow' },
    { title: 'Active Employees', value: stats.activeEmployees, icon: UserCheck, color: 'green' },
    { title: "Today's Schedule", value: stats.todayScheduled, icon: CalendarDays, color: 'purple' }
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
      <Header title="Manager Dashboard" subtitle={`Welcome back, ${user.full_name}`} />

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

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="Department Overview">
            <div className="space-y-4">
              <p className="text-gray-600">
                You are managing {stats.totalEmployees} employees in your department.
              </p>
              <p className="text-gray-600">
                {stats.pendingLeaves > 0 ? (
                  <span className="text-yellow-600 font-semibold">
                    {stats.pendingLeaves} leave request{stats.pendingLeaves > 1 ? 's' : ''} pending review.
                  </span>
                ) : (
                  'No pending leave requests.'
                )}
              </p>
            </div>
          </Card>

          <Card title="Quick Tips">
            <div className="space-y-2 text-sm text-gray-600">
              <p>• Review and approve leave requests regularly</p>
              <p>• Check daily attendance for your team</p>
              <p>• Create schedules in advance</p>
              <p>• Keep employee information up to date</p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default DashboardHome;
