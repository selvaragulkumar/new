import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import Header from '../../components/layout/Header';
import Card from '../../components/common/Card';
import QuickActions from '../../components/layout/QuickActions';
import Button from '../../components/common/Button';
import { getQuickActions, getSchedules } from '../../services/api';
import { CalendarDays, Clock, MessageSquare, UserCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const DashboardHome = ({ user }) => {
  const [quickActions, setQuickActions] = useState([]);
  const [todaySchedule, setTodaySchedule] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const today = format(new Date(), 'yyyy-MM-dd');
      const [actionsRes, schedulesRes] = await Promise.all([
        getQuickActions(),
        getSchedules(today, today)
      ]);

      setQuickActions(actionsRes.data);
      setTodaySchedule(schedulesRes.data[0] || null);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-xl text-gray-500">Loading...</div>
      </div>
    );
  }

  return (
    <div>
      <Header title="Employee Dashboard" subtitle={`Welcome back, ${user.full_name}`} />

      <div className="p-6">
        <QuickActions actions={quickActions} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <Card title={`Today's Schedule - ${format(new Date(), 'MMM dd, yyyy')}`}>
            {todaySchedule ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                  <div>
                    <p className="text-sm text-gray-600">Shift Time</p>
                    <p className="text-lg font-semibold text-blue-900">
                      {todaySchedule.start_time} - {todaySchedule.end_time}
                    </p>
                  </div>
                  <Clock className="w-8 h-8 text-blue-600" />
                </div>
                <div className="pt-4">
                  <Button
                    variant="primary"
                    fullWidth
                    onClick={() => navigate('/check-in')}
                  >
                    <UserCheck className="w-5 h-5 mr-2 inline" />
                    Go to Check-In
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <CalendarDays className="w-12 h-12 mx-auto text-gray-400 mb-3" />
                <p className="text-gray-500">No shift scheduled for today</p>
                <p className="text-sm text-gray-400 mt-1">Enjoy your day off!</p>
              </div>
            )}
          </Card>

          <Card title="Quick Access">
            <div className="space-y-3">
              <Button
                variant="outline"
                fullWidth
                onClick={() => navigate('/schedule')}
                className="justify-start"
              >
                <CalendarDays className="w-5 h-5 mr-3" />
                View My Schedule
              </Button>
              <Button
                variant="outline"
                fullWidth
                onClick={() => navigate('/leaves')}
                className="justify-start"
              >
                <Clock className="w-5 h-5 mr-3" />
                Request Leave
              </Button>
              <Button
                variant="outline"
                fullWidth
                onClick={() => navigate('/messages')}
                className="justify-start"
              >
                <MessageSquare className="w-5 h-5 mr-3" />
                Messages
              </Button>
              <Button
                variant="outline"
                fullWidth
                onClick={() => navigate('/attendance')}
                className="justify-start"
              >
                <UserCheck className="w-5 h-5 mr-3" />
                View Attendance History
              </Button>
            </div>
          </Card>
        </div>

        <Card title="Important Information">
          <div className="space-y-2 text-sm text-gray-600">
            <p>• Remember to check in when you arrive for your shift</p>
            <p>• Check your schedule regularly for any updates</p>
            <p>• Submit leave requests in advance</p>
            <p>• Contact your manager if you have any questions</p>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default DashboardHome;
