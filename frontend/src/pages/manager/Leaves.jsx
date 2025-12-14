import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import Header from '../../components/layout/Header';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Table from '../../components/common/Table';
import { listLeaveRequests, approveLeave, rejectLeave } from '../../services/api';
import { CheckCircle, XCircle, Clock } from 'lucide-react';

const Leaves = ({ user }) => {
  const [leaves, setLeaves] = useState([]);
  const [selectedLeave, setSelectedLeave] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [reviewNotes, setReviewNotes] = useState('');
  const [action, setAction] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLeaves();
  }, []);

  const loadLeaves = async () => {
    try {
      const response = await listLeaveRequests();
      setLeaves(response.data);
    } catch (error) {
      console.error('Failed to load leave requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleReview = (leave, actionType) => {
    setSelectedLeave(leave);
    setAction(actionType);
    setShowModal(true);
  };

  const handleSubmitReview = async () => {
    try {
      if (action === 'approve') {
        await approveLeave(selectedLeave.id, reviewNotes);
      } else {
        await rejectLeave(selectedLeave.id, reviewNotes);
      }

      setShowModal(false);
      setReviewNotes('');
      setSelectedLeave(null);
      loadLeaves();
    } catch (error) {
      alert('Failed to process leave request');
    }
  };

  const getStatusBadge = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800'
    };

    return (
      <span className={`px-2 py-1 rounded-full text-xs ${colors[status] || 'bg-gray-100 text-gray-800'}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  const columns = [
    {
      header: 'Employee',
      render: (row) => `Employee #${row.employee_id}`
    },
    {
      header: 'Leave Type',
      accessor: 'leave_type'
    },
    {
      header: 'Start Date',
      render: (row) => format(new Date(row.start_date), 'MMM dd, yyyy')
    },
    {
      header: 'End Date',
      render: (row) => format(new Date(row.end_date), 'MMM dd, yyyy')
    },
    {
      header: 'Reason',
      accessor: 'reason'
    },
    {
      header: 'Status',
      render: (row) => getStatusBadge(row.status)
    },
    {
      header: 'Actions',
      render: (row) => (
        row.status === 'pending' ? (
          <div className="flex space-x-2">
            <button
              onClick={() => handleReview(row, 'approve')}
              className="text-green-600 hover:text-green-800"
              title="Approve"
            >
              <CheckCircle className="w-5 h-5" />
            </button>
            <button
              onClick={() => handleReview(row, 'reject')}
              className="text-red-600 hover:text-red-800"
              title="Reject"
            >
              <XCircle className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <span className="text-gray-400 text-sm">Reviewed</span>
        )
      )
    }
  ];

  if (loading) {
    return <div className="p-6">Loading...</div>;
  }

  const pendingCount = leaves.filter(l => l.status === 'pending').length;

  return (
    <div>
      <Header title="Leave Requests" subtitle="Review and manage leave requests" />

      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <Card padding={false}>
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 mb-1">Pending</p>
                  <p className="text-3xl font-bold text-yellow-600">{pendingCount}</p>
                </div>
                <Clock className="w-8 h-8 text-yellow-600" />
              </div>
            </div>
          </Card>

          <Card padding={false}>
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 mb-1">Approved</p>
                  <p className="text-3xl font-bold text-green-600">
                    {leaves.filter(l => l.status === 'approved').length}
                  </p>
                </div>
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
            </div>
          </Card>

          <Card padding={false}>
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 mb-1">Rejected</p>
                  <p className="text-3xl font-bold text-red-600">
                    {leaves.filter(l => l.status === 'rejected').length}
                  </p>
                </div>
                <XCircle className="w-8 h-8 text-red-600" />
              </div>
            </div>
          </Card>
        </div>

        <Card title="All Leave Requests" subtitle={`${leaves.length} total requests`}>
          <Table columns={columns} data={leaves} />
        </Card>

        <Modal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          title={`${action === 'approve' ? 'Approve' : 'Reject'} Leave Request`}
          footer={
            <div className="flex justify-end space-x-3">
              <Button variant="outline" onClick={() => setShowModal(false)}>
                Cancel
              </Button>
              <Button
                variant={action === 'approve' ? 'success' : 'danger'}
                onClick={handleSubmitReview}
              >
                {action === 'approve' ? 'Approve' : 'Reject'}
              </Button>
            </div>
          }
        >
          {selectedLeave && (
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-500">Employee</p>
                <p className="font-medium">Employee #{selectedLeave.employee_id}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Leave Period</p>
                <p className="font-medium">
                  {format(new Date(selectedLeave.start_date), 'MMM dd, yyyy')} -{' '}
                  {format(new Date(selectedLeave.end_date), 'MMM dd, yyyy')}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Reason</p>
                <p className="font-medium">{selectedLeave.reason}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Review Notes (Optional)
                </label>
                <textarea
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  rows="3"
                  placeholder="Add any notes about this decision..."
                />
              </div>
            </div>
          )}
        </Modal>
      </div>
    </div>
  );
};

export default Leaves;
