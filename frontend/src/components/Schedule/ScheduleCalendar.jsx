import React, { useState, useEffect } from 'react';
import './ScheduleCalendar.css';

const ScheduleCalendar = ({ schedules = [], onScheduleSelect }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);

  const getDaysInMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const getSchedulesForDate = (date) => {
    return schedules.filter(schedule => {
      const scheduleDate = new Date(schedule.date);
      return scheduleDate.toDateString() === date.toDateString();
    });
  };

  const renderCalendarDays = () => {
    const daysInMonth = getDaysInMonth(currentDate);
    const firstDay = getFirstDayOfMonth(currentDate);
    const days = [];

    // Empty cells for days before the first day of the month
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="calendar-day empty"></div>);
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
      const daySchedules = getSchedulesForDate(date);
      const isSelected = selectedDate && selectedDate.toDateString() === date.toDateString();
      const isToday = new Date().toDateString() === date.toDateString();

      days.push(
        <div
          key={day}
          className={`calendar-day ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''} ${daySchedules.length > 0 ? 'has-schedule' : ''}`}
          onClick={() => {
            setSelectedDate(date);
            if (onScheduleSelect && daySchedules.length > 0) {
              onScheduleSelect(daySchedules);
            }
          }}
        >
          <span className="day-number">{day}</span>
          {daySchedules.length > 0 && (
            <div className="schedule-indicators">
              {daySchedules.slice(0, 3).map((schedule, index) => (
                <div key={index} className="schedule-dot" title={schedule.subject}></div>
              ))}
              {daySchedules.length > 3 && <span className="more-indicator">+{daySchedules.length - 3}</span>}
            </div>
          )}
        </div>
      );
    }

    return days;
  };

  const navigateMonth = (direction) => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + direction, 1));
  };

  return (
    <div className="schedule-calendar">
      <div className="calendar-header">
        <button onClick={() => navigateMonth(-1)} className="nav-btn">‹</button>
        <h3>{currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h3>
        <button onClick={() => navigateMonth(1)} className="nav-btn">›</button>
      </div>

      <div className="calendar-weekdays">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="weekday">{day}</div>
        ))}
      </div>

      <div className="calendar-grid">
        {renderCalendarDays()}
      </div>

      {selectedDate && (
        <div className="selected-date-info">
          <h4>Schedules for {selectedDate.toLocaleDateString()}</h4>
          <div className="schedule-list">
            {getSchedulesForDate(selectedDate).map((schedule, index) => (
              <div key={index} className="schedule-box">
                <div className="schedule-header">
                  <span className="schedule-subject">{schedule.subject}</span>
                  <span className="schedule-time">{schedule.startTime} - {schedule.endTime}</span>
                </div>
                <div className="schedule-details">
                  <span className="schedule-room">📍 {schedule.room}</span>
                  {schedule.description && (
                    <span className="schedule-description">{schedule.description}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ScheduleCalendar;