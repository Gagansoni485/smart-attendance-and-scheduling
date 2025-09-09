import React from 'react';
// import './Loader.css';

const Loader = ({ size = 'medium', message = 'Loading...' }) => {
  return (
    <div className={`loader-container ${size}`}>
      <div className="spinner"></div>
      {message && <p className="loader-message">{message}</p>}
    </div>
  );
};

export default Loader;