import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import Header from '../../components/layout/Header';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { checkIn, checkOut, getSchedules } from '../../services/api';
import { UserCheck, LogOut, Clock, MapPin, AlertCircle, CheckCircle } from 'lucide-react';

const CheckIn = ({ user }) => {
  const [todaySchedule, setTodaySchedule] = useState(null);
  const [checkedIn, setCheckedIn] = useState(false);
  const [checkInTime, setCheckInTime] = useState(null);
  const [location, setLocation] = useState('Office');
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSchedule();
  }, []);

  const loadSchedule = async () => {
    try {
      const today = format(new Date(), 'yyyy-MM-dd');
      const response = await getSchedules(today, today);
      setTodaySchedule(response.data[0] || null);
    } catch (error) {
      console.error('Failed to load schedule:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async () => {
    setMessage({ type: '', text: '' });
    try {
      await checkIn(location);
      setCheckedIn(true);
      setCheckInTime(new Date());
      setMessage({ type: 'success', text: 'Successfully checked in!' });
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.detail || 'Failed to check in. Please try again.'
      });
    }
  };

  const handleCheckOut = async () => {
    setMessage({ type: '', text: '' });
    try {
      await checkOut(notes);
      setCheckedIn(false);
      setMessage({ type: 'success', text: 'Successfully checked out!' });
      setTimeout(() => {
        setCheckInTime(null);
        setNotes('');
      }, 2000);
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.detail || 'Failed to check out. Please try again.'
      });
    }
  };

  if (loading) {
    return <div className="p-6">Loading...</div>;
  }

  if (!todaySchedule) {
    return (
      <div>
        <Header title="Check In/Out" subtitle="Record your attendance" />
        <div className="p-6">
          <Card>
            <div className="text-center py-12">
              <Clock className="w-16 h-16 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-500 text-lg">No shift scheduled for today</p>
              <p className="text-sm text-gray-400 mt-2">You don't need to check in today</p>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Header title="Check In/Out" subtitle="Record your attendance" />

      <div className="p-6">
        {message.text && (
          <div className={`mb-6 p-4 rounded-lg flex items-start ${
            message.type === 'success' ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
          }`}>
            {message.type === 'success' ? (
              <CheckCircle className="w-5 h-5 text-green-500 mr-2 flex-shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-500 mr-2 flex-shrink-0 mt-0.5" />
            )}
            <span className={`text-sm ${message.type === 'success' ? 'text-green-700' : 'text-red-700'}`}>
              {message.text}
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title={`Today's Shift - ${format(new Date(), 'MMMM dd, yyyy')}`}>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                <div>
                  <p className="text-sm text-gray-600">Scheduled Time</p>
                  <p className="text-lg font-semibold text-blue-900">
                    {todaySchedule.start_time} - {todaySchedule.end_time}
                  </p>
                </div>
                <Clock className="w-8 h-8 text-blue-600" />
              </div>

              {checkedIn && checkInTime && (
                <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
                  <div>
                    <p className="text-sm text-gray-600">Checked In At</p>
                    <p className="text-lg font-semibold text-green-900">
                      {format(checkInTime, 'HH:mm:ss')}
                    </p>
                  </div>
                  <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
              )}

              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-sm text-gray-600">Current Time</p>
                  <p className="text-lg font-semibold text-gray-900">
                    {format(new Date(), 'HH:mm:ss')}
                  </p>
                </div>
                <Clock className="w-8 h-8 text-gray-600" />
              </div>
            </div>
          </Card>

          <Card title={checkedIn ? 'Check Out' : 'Check In'}>
            {!checkedIn ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <MapPin className="w-4 h-4 inline mr-1" />
                    Location
                  </label>
                  <select
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  >
                    <option value="Office">Office</option>
                    <option value="Remote">Remote</option>
                    <option value="Client Site">Client Site</option>
                  </select>
                </div>

                <Button
                  variant="success"
                  fullWidth
                  onClick={handleCheckIn}
                  className="h-14 text-lg"
                >
                  <UserCheck className="w-6 h-6 mr-2 inline" />
                  Check In Now
                </Button>

                <p className="text-xs text-gray-500 text-center">
                  Click the button above when you arrive at your shift location
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-4 bg-green-50 rounded-lg text-center">
                  <CheckCircle className="w-12 h-12 mx-auto text-green-600 mb-2" />
                  <p className="text-green-800 font-semibold">You are checked in</p>
                  <p className="text-sm text-green-600 mt-1">
                    Since {checkInTime && format(checkInTime, 'HH:mm:ss')}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Notes (Optional)
                  </label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    rows="3"
                    placeholder="Add any notes about your shift..."
                  />
                </div>

                <Button
                  variant="danger"
                  fullWidth
                  onClick={handleCheckOut}
                  className="h-14 text-lg"
                >
                  <LogOut className="w-6 h-6 mr-2 inline" />
                  Check Out Now
                </Button>

                <p className="text-xs text-gray-500 text-center">
                  Click the button above when you're leaving
                </p>
              </div>
            )}
          </Card>
        </div>

        <Card title="Tips" className="mt-6">
          <ul className="space-y-2 text-sm text-gray-600">
            <li>• Check in when you arrive at your scheduled shift</li>
            <li>• Make sure to check out when you leave</li>
            <li>• Late check-ins may be flagged for review</li>
            <li>• Contact your manager if you have any issues</li>
          </ul>
        </Card>
      </div>
    </div>
  );
};

export default CheckIn;
