import React from 'react';
import { useAuth } from '../../contexts/AuthContext';

const TestDashboard = ({ role }) => {
  const { user } = useAuth();

  console.log('TestDashboard rendering for role:', role);
  console.log('Current user:', user);

  return (
    <div style={{ padding: '20px', background: '#f0f0f0', minHeight: '100vh' }}>
      <h1>🎉 {role.toUpperCase()} DASHBOARD WORKING!</h1>
      <div style={{ background: 'white', padding: '20px', borderRadius: '8px', marginTop: '20px' }}>
        <h2>User Information:</h2>
        <p><strong>Name:</strong> {user?.name || 'Not available'}</p>
        <p><strong>Email:</strong> {user?.email || 'Not available'}</p>
        <p><strong>Role:</strong> {user?.role || 'Not available'}</p>
        <p><strong>ID:</strong> {user?.id || 'Not available'}</p>
      </div>
      <div style={{ background: 'lightgreen', padding: '15px', borderRadius: '8px', marginTop: '20px' }}>
        <h3>✅ Dashboard is rendering successfully!</h3>
        <p>If you can see this, the routing and authentication are working correctly.</p>
      </div>
    </div>
  );
};

export default TestDashboard;
