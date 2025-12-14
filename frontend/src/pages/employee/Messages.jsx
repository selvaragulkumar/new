import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import Header from '../../components/layout/Header';
import Card from '../../components/common/Card';
import { getMessages, deleteMessage } from '../../services/api';
import { Trash2, Mail, MailOpen } from 'lucide-react';

const Messages = ({ user }) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMessages();
  }, []);

  const loadMessages = async () => {
    try {
      const response = await getMessages();
      setMessages(response.data);
    } catch (error) {
      console.error('Failed to load messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this message?')) {
      try {
        await deleteMessage(id);
        loadMessages();
      } catch (error) {
        alert('Failed to delete message');
      }
    }
  };

  if (loading) {
    return <div className="p-6">Loading...</div>;
  }

  const unreadCount = messages.filter(m => !m.is_read).length;

  return (
    <div>
      <Header title="Messages" subtitle="Messages from your manager" />

      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <Card padding={false}>
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 mb-1">Unread Messages</p>
                  <p className="text-3xl font-bold text-blue-600">{unreadCount}</p>
                </div>
                <Mail className="w-8 h-8 text-blue-600" />
              </div>
            </div>
          </Card>

          <Card padding={false}>
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 mb-1">Total Messages</p>
                  <p className="text-3xl font-bold text-gray-900">{messages.length}</p>
                </div>
                <MailOpen className="w-8 h-8 text-gray-600" />
              </div>
            </div>
          </Card>
        </div>

        <Card title="All Messages" subtitle={`${messages.length} total messages`}>
          {messages.length === 0 ? (
            <div className="text-center py-12">
              <Mail className="w-16 h-16 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-500">No messages yet</p>
              <p className="text-sm text-gray-400 mt-2">Messages from your manager will appear here</p>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`border rounded-lg p-4 transition-colors ${
                    msg.is_read
                      ? 'border-gray-200 bg-white hover:border-gray-300'
                      : 'border-blue-200 bg-blue-50 hover:border-blue-300'
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        {!msg.is_read && (
                          <span className="px-2 py-1 rounded text-xs font-medium bg-yellow-200 text-yellow-800">
                            Unread
                          </span>
                        )}
                        <h4 className="font-semibold text-gray-900">{msg.subject}</h4>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
                        From: {msg.department_id ? 'Department Manager' : 'Manager'}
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
                  <p className="text-gray-700 mt-3 pl-2 border-l-2 border-gray-300 whitespace-pre-wrap">
                    {msg.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default Messages;
