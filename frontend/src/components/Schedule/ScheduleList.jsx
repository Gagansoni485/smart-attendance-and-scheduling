import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getTeacherSchedule } from '../../services/api';
import './ScheduleList.css';

const ScheduleList = ({ onScheduleSelect, onScheduleEdit, onScheduleDelete }) => {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, today, upcoming, past
  const [sortBy, setSortBy] = useState('date'); // date, subject, time

  const navigate = useNavigate();

  useEffect(() => {
    fetchSchedules();
  }, []);

  const fetchSchedules = async () => {
    try {
      setLoading(true);
      const response = await getTeacherSchedule();
      setSchedules(response.data);
    } catch (error) {
      console.error('Error fetching schedules:', error);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredSchedules = () => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    let filtered = schedules.filter(schedule => {
      const scheduleDate = new Date(schedule.date);
      
      switch (filter) {
        case 'today':
          return scheduleDate.toDateString() === today.toDateString();
        case 'upcoming':
          return scheduleDate >= today;
        case 'past':
          return scheduleDate < today;
        default:
          return true;
      }
    });

    // Sort schedules
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'subject':
          return a.subject.localeCompare(b.subject);
        case 'time':
          return a.startTime.localeCompare(b.startTime);
        case 'date':
        default:
          return new Date(a.date) - new Date(b.date);
      }
    });

    return filtered;
  };

  const getScheduleStatus = (schedule) => {
    const now = new Date();
    const scheduleDate = new Date(schedule.date);
    const startTime = new Date(`${schedule.date} ${schedule.startTime}`);
    const endTime = new Date(`${schedule.date} ${schedule.endTime}`);

    if (now < startTime) return 'upcoming';
    if (now >= startTime && now <= endTime) return 'active';
    return 'completed';
  };

  if (loading) {
    return <div className="schedule-list loading">Loading schedules...</div>;
  }

  const filteredSchedules = getFilteredSchedules();

  return (
    <div className="schedule-list">
      <div className="schedule-list-header">
        <h3>My Schedules</h3>
        
        <div className="schedule-controls">
          <div className="filter-controls">
            <label>Filter:</label>
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">All</option>
              <option value="today">Today</option>
              <option value="upcoming">Upcoming</option>
              <option value="past">Past</option>
            </select>
          </div>
          
          <div className="sort-controls">
            <label>Sort by:</label>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="date">Date</option>
              <option value="subject">Subject</option>
              <option value="time">Time</option>
            </select>
          </div>
        </div>
      </div>

      {filteredSchedules.length === 0 ? (
        <div className="no-schedules">
          <p>No schedules found for the selected filter.</p>
        </div>
      ) : (
        <div className="schedules-grid">
          {filteredSchedules.map((schedule) => {
            const status = getScheduleStatus(schedule);
            
            return (
              <div
                key={schedule.id}
                className={`schedule-card ${status}`}
                onClick={() => onScheduleSelect && onScheduleSelect(schedule)}
              >
                <div className="schedule-card-header">
                  <h4 className="schedule-subject">{schedule.subject}</h4>
                  <span className={`schedule-status ${status}`}>
                    {status === 'active' ? '🟢 Live' : 
                     status === 'upcoming' ? '🟡 Upcoming' : '✅ Completed'}
                  </span>
                </div>
                
                <div className="schedule-card-body">
                  <div className="schedule-info">
                    <span className="schedule-date">
                      📅 {new Date(schedule.date).toLocaleDateString()}
                    </span>
                    <span className="schedule-time">
                      🕐 {schedule.startTime} - {schedule.endTime}
                    </span>
                    <span className="schedule-room">
                      📍 {schedule.room}
                    </span>
                  </div>
                  
                  {schedule.description && (
                    <p className="schedule-description">{schedule.description}</p>
                  )}
                </div>
                
                <div className="schedule-card-actions">
                  {status === 'active' && (
                    <button 
                      className="action-btn primary"
                      onClick={(e) => {
                        e.stopPropagation();
                        // Prefer navigating to the QR Generator page with preselected schedule
                        navigate(`/teacher/qr/generator?sid=${schedule._id}`);
                      }}
                    >
                      Generate QR
                    </button>
                  )}
                  
                  {status === 'upcoming' && onScheduleEdit && (
                    <button 
                      className="action-btn secondary"
                      onClick={(e) => {
                        e.stopPropagation();
                        onScheduleEdit(schedule);
                      }}
                    >
                      Edit
                    </button>
                  )}
                  
                  {onScheduleDelete && (
                    <button 
                      className="action-btn danger"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (window.confirm('Are you sure you want to delete this schedule?')) {
                          onScheduleDelete(schedule);
                        }
                      }}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ScheduleList;