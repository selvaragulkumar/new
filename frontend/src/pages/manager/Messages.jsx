import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import Header from '../../components/layout/Header';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import { sendMessage, getMessages, deleteMessage, listEmployees } from '../../services/api';
import { Plus, Trash2, Send, AlertCircle } from 'lucide-react';

const Messages = ({ user }) => {
  const [messages, setMessages] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all'); // all, sent, received
  const [formData, setFormData] = useState({
    recipient_id: '',
    subject: '',
    message: '',
    sendToAll: false
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [messagesRes, employeesRes] = await Promise.all([
        getMessages(),
        listEmployees()
      ]);

      setMessages(messagesRes.data);
      setEmployees(employeesRes.data);
    } catch (error) {
      console.error('Failed to load messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      await sendMessage({
        recipient_id: formData.sendToAll ? null : parseInt(formData.recipient_id),
        department_id: formData.sendToAll ? user.department_id : null,
        subject: formData.subject,
        message: formData.message
      });

      setShowModal(false);
      setFormData({
        recipient_id: '',
        subject: '',
        message: '',
        sendToAll: false
      });
      loadData();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to send message');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this message?')) {
      try {
        await deleteMessage(id);
        loadData();
      } catch (error) {
        alert('Failed to delete message');
      }
    }
  };

  const getEmployeeName = (employeeId) => {
    const employee = employees.find(emp => emp.id === employeeId);
    return employee ? `${employee.first_name} ${employee.last_name}` : `Employee #${employeeId}`;
  };

  const getFilteredMessages = () => {
    if (filter === 'sent') {
      return messages.filter(msg => msg.sender_id === user.id);
    } else if (filter === 'received') {
      return messages.filter(msg => msg.recipient_id === user.id || msg.department_id);
    }
    return messages;
  };

  const filteredMessages = getFilteredMessages();

  if (loading) {
    return <div className="p-6">Loading...</div>;
  }

  return (
    <div>
      <Header title="Messages" subtitle="Communicate with your team" />

      <div className="p-6">
        <Card
          title="Messages"
          subtitle={`${filteredMessages.length} of ${messages.length} messages`}
          headerAction={
            <Button onClick={() => setShowModal(true)}>
              <Plus className="w-4 h-4 mr-2 inline" />
              New Message
            </Button>
          }
        >
          {/* Filter Tabs */}
          <div className="flex space-x-2 mb-4 border-b border-gray-200">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 font-medium text-sm transition-colors border-b-2 ${
                filter === 'all'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              All ({messages.length})
            </button>
            <button
              onClick={() => setFilter('sent')}
              className={`px-4 py-2 font-medium text-sm transition-colors border-b-2 ${
                filter === 'sent'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Sent ({messages.filter(m => m.sender_id === user.id).length})
            </button>
            <button
              onClick={() => setFilter('received')}
              className={`px-4 py-2 font-medium text-sm transition-colors border-b-2 ${
                filter === 'received'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Received ({messages.filter(m => m.recipient_id === user.id || m.department_id).length})
            </button>
          </div>

          {filteredMessages.length === 0 ? (
            <div className="text-center py-12">
              <Send className="w-16 h-16 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-500">No messages yet</p>
              <p className="text-sm text-gray-400 mt-2">Send your first message to get started</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredMessages.map((msg) => {
                const isSent = msg.sender_id === user.id;
                return (
                  <div
                    key={msg.id}
                    className={`border rounded-lg p-4 transition-all hover:shadow-md ${
                      isSent
                        ? 'border-blue-200 bg-blue-50'
                        : 'border-gray-200 bg-white'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-1">
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            isSent ? 'bg-blue-200 text-blue-800' : 'bg-green-200 text-green-800'
                          }`}>
                            {isSent ? 'Sent' : 'Received'}
                          </span>
                          {!msg.is_read && !isSent && (
                            <span className="px-2 py-1 rounded text-xs font-medium bg-yellow-200 text-yellow-800">
                              Unread
                            </span>
                          )}
                        </div>
                        <h4 className="font-semibold text-gray-900">{msg.subject}</h4>
                        <p className="text-sm text-gray-600 mt-1">
                          {isSent ? (
                            msg.recipient_id ? (
                              <>To: {getEmployeeName(msg.recipient_id)}</>
                            ) : (
                              'To: All Department'
                            )
                          ) : (
                            msg.sender_id ? (
                              <>From: {getEmployeeName(msg.sender_id)}</>
                            ) : (
                              'From: System'
                            )
                          )}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2 ml-4">
                        <span className="text-xs text-gray-500">
                          {format(new Date(msg.created_at), 'MMM dd, HH:mm')}
                        </span>
                        <button
                          onClick={() => handleDelete(msg.id)}
                          className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50"
                          title="Delete message"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-gray-700 mt-3 pl-2 border-l-2 border-gray-300">
                      {msg.message}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Modal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          title="Send New Message"
          footer={
            <div className="flex justify-end space-x-3">
              <Button variant="outline" onClick={() => setShowModal(false)}>
                Cancel
              </Button>
              <Button onClick={handleSubmit}>
                <Send className="w-4 h-4 mr-2 inline" />
                Send Message
              </Button>
            </div>
          }
        >
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start">
              <AlertCircle className="w-5 h-5 text-red-500 mr-2 flex-shrink-0 mt-0.5" />
              <span className="text-sm text-red-700">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={formData.sendToAll}
                  onChange={(e) => setFormData({ ...formData, sendToAll: e.target.checked })}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm font-medium text-gray-700">Send to all department employees</span>
              </label>
            </div>

            {!formData.sendToAll && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Recipient</label>
                <select
                  value={formData.recipient_id}
                  onChange={(e) => setFormData({ ...formData, recipient_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  required={!formData.sendToAll}
                >
                  <option value="">Select employee</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.first_name} {emp.last_name} ({emp.email})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
              <input
                type="text"
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                placeholder="Message subject"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
              <textarea
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                rows="5"
                placeholder="Type your message here..."
                required
              />
            </div>
          </form>
        </Modal>
      </div>
    </div>
  );
};

export default Messages;
