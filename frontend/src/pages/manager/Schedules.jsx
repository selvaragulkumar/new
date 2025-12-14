import React, { useState, useEffect } from 'react';
import { format, startOfMonth, endOfMonth, addMonths, subMonths } from 'date-fns';
import Header from '../../components/layout/Header';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import { getSchedules, generateSchedule, listEmployees, listRoles } from '../../services/api';
import { ChevronLeft, ChevronRight, Calendar, Sparkles } from 'lucide-react';

const Schedules = ({ user }) => {
  const [schedules, setSchedules] = useState([]);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [roles, setRoles] = useState([]);
  const [generateForm, setGenerateForm] = useState({
    startDate: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
    endDate: format(endOfMonth(new Date()), 'yyyy-MM-dd'),
  });

  useEffect(() => {
    loadSchedules();
  }, [currentMonth]);

  useEffect(() => {
    loadEmployeesAndRoles();
  }, []);

  const loadSchedules = async () => {
    try {
      const start = format(startOfMonth(currentMonth), 'yyyy-MM-dd');
      const end = format(endOfMonth(currentMonth), 'yyyy-MM-dd');

      const response = await getSchedules(start, end);
      setSchedules(response.data);
    } catch (error) {
      console.error('Failed to load schedules:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadEmployeesAndRoles = async () => {
    try {
      const [empResponse, roleResponse] = await Promise.all([
        listEmployees(),
        listRoles(),
      ]);
      setEmployees(empResponse.data);
      setRoles(roleResponse.data);
    } catch (error) {
      console.error('Failed to load employees and roles:', error);
    }
  };

  const handleGenerate = async () => {
    try {
      setGenerating(true);
      await generateSchedule(generateForm.startDate, generateForm.endDate);
      setShowGenerateModal(false);
      loadSchedules(); // Reload schedules after generation
      alert('Schedules generated successfully!');
    } catch (error) {
      console.error('Failed to generate schedules:', error);
      alert('Failed to generate schedules: ' + (error.response?.data?.detail || error.message));
    } finally {
      setGenerating(false);
    }
  };

  const handlePrevMonth = () => {
    setCurrentMonth(subMonths(currentMonth, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(addMonths(currentMonth, 1));
  };

  const getEmployeeName = (employeeId) => {
    const employee = employees.find(emp => emp.id === employeeId);
    return employee ? `${employee.first_name} ${employee.last_name}` : `Employee #${employeeId}`;
  };

  const getRoleName = (roleId) => {
    const role = roles.find(r => r.id === roleId);
    return role ? role.name : `Role #${roleId}`;
  };

  if (loading) {
    return <div className="p-6">Loading...</div>;
  }

  return (
    <div>
      <Header title="Schedules" subtitle="Manage employee shifts and schedules" />

      <div className="p-6">
        <Card>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-4">
              <Button variant="outline" size="sm" onClick={handlePrevMonth}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <h2 className="text-xl font-semibold">
                {format(currentMonth, 'MMMM yyyy')}
              </h2>
              <Button variant="outline" size="sm" onClick={handleNextMonth}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
            <Button onClick={() => setShowGenerateModal(true)}>
              <Sparkles className="w-4 h-4 mr-2 inline" />
              Generate Schedule
            </Button>
          </div>

          {schedules.length === 0 ? (
            <div className="text-center py-12">
              <Calendar className="w-16 h-16 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-500">No schedules found for this month</p>
              <p className="text-sm text-gray-400 mt-2">Create a new schedule to get started</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Employee</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Time</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {schedules.map((schedule) => (
                    <tr key={schedule.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {format(new Date(schedule.date), 'MMM dd, yyyy')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        {getEmployeeName(schedule.employee_id)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {getRoleName(schedule.role_id)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {schedule.start_time} - {schedule.end_time}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800">
                          Scheduled
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <Modal
        isOpen={showGenerateModal}
        onClose={() => setShowGenerateModal(false)}
        title="Generate Optimized Schedule"
        size="md"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Use our AI-powered OR-Tools constraint solver to automatically generate optimized schedules
            based on employee skills, availability, and role requirements.
          </p>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Start Date
            </label>
            <input
              type="date"
              value={generateForm.startDate}
              onChange={(e) => setGenerateForm({ ...generateForm, startDate: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              End Date
            </label>
            <input
              type="date"
              value={generateForm.endDate}
              onChange={(e) => setGenerateForm({ ...generateForm, endDate: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="text-sm font-semibold text-blue-900 mb-2">The system will:</h4>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Match employees to roles based on their skills</li>
              <li>• Respect employee weekly hour limits</li>
              <li>• Consider approved leave requests</li>
              <li>• Ensure role coverage requirements are met</li>
              <li>• Balance shift distribution across employees</li>
            </ul>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <Button
              variant="outline"
              onClick={() => setShowGenerateModal(false)}
              disabled={generating}
            >
              Cancel
            </Button>
            <Button
              onClick={handleGenerate}
              disabled={generating}
            >
              {generating ? (
                <>
                  <span className="animate-spin mr-2">⚙️</span>
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2 inline" />
                  Generate Schedule
                </>
              )}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Schedules;
