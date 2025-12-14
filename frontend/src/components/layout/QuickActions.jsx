import React from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../common/Card';
import Button from '../common/Button';

const QuickActions = ({ actions }) => {
  const navigate = useNavigate();

  if (!actions || actions.length === 0) return null;

  return (
    <Card title="Quick Actions" className="mb-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {actions.map((action) => (
          <Button
            key={action.id}
            variant={action.variant || 'primary'}
            onClick={() => action.action_url && navigate(action.action_url)}
            className="h-auto py-4"
          >
            <div className="text-left">
              <div className="font-semibold">{action.title}</div>
              {action.description && (
                <div className="text-sm opacity-90 mt-1">{action.description}</div>
              )}
            </div>
          </Button>
        ))}
      </div>
    </Card>
  );
};

export default QuickActions;
