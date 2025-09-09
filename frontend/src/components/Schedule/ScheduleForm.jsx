import React, { useState, useEffect } from 'react';
import { createSchedule, getSubjects } from '../../services/api';
import './ScheduleForm.css';

const parseManualSubjects = () => {
  // Fixed subjects list as requested
  return [
    { code: 'DSA', label: 'Data Structures and Algorithms' },
    { code: 'CN', label: 'Computer Networks' },
    { code: 'MATH', label: 'Mathematics' },
    { code: 'IP', label: 'Image Processing' },
    { code: 'PYTHON', label: 'Python Programming' }
  ];
};

const ScheduleForm = ({ onScheduleCreated, onCancel }) => {
  const [formData, setFormData] = useState({
    subject: '', // subjectId
    date: '',
    startTime: '',
    endTime: '',
    room: '',
    lat: '',
    lng: '',
    description: ''
  });
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [subjectsLoading, setSubjectsLoading] = useState(false);
  const [subjectsError, setSubjectsError] = useState('');
  const manualSubjects = parseManualSubjects();
  const [useManual, setUseManual] = useState(true); // Always use manual subjects

  useEffect(() => {
    fetchSubjects();
  }, []);

  const fetchSubjects = async () => {
    setSubjectsLoading(true);
    setSubjectsError('');
    try {
      const response = await getSubjects();
      const list = Array.isArray(response?.data?.data) ? response.data.data : response.data;
      setSubjects(list || []);
    } catch (error) {
      console.error('Error fetching subjects:', error);
      setSubjectsError(error?.response?.data?.message || error?.message || 'Failed to load subjects');
    } finally {
      setSubjectsLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when field is edited
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.subject) newErrors.subject = 'Subject is required';
    if (!formData.date) newErrors.date = 'Date is required';
    if (!formData.startTime) newErrors.startTime = 'Start time is required';
    if (!formData.endTime) newErrors.endTime = 'End time is required';
    if (!formData.room) newErrors.room = 'Room is required';

    // Validate time logic
    if (formData.startTime && formData.endTime) {
      if (formData.startTime >= formData.endTime) {
        newErrors.endTime = 'End time must be after start time';
      }
    }

    // Validate date is not in the past
    if (formData.date) {
      const selectedDate = new Date(formData.date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (selectedDate < today) {
        newErrors.date = 'Date cannot be in the past';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setLoading(true);
    try {
      const payload = {
        date: formData.date,
        startTime: formData.startTime,
        endTime: formData.endTime,
        location: { building: 'Main', room: formData.room, lat: formData.lat ? Number(formData.lat) : undefined, lng: formData.lng ? Number(formData.lng) : undefined },
        description: formData.description,
      };

      payload.subjectCode = formData.subject; // Always send code since we're using manual subjects

      const response = await createSchedule(payload);
      if (onScheduleCreated) {
        onScheduleCreated(response.data);
      }
      // Reset form
      setFormData({
        subject: '',
        date: '',
        startTime: '',
        endTime: '',
        room: '',
        description: ''
      });
    } catch (error) {
      setErrors({
        submit: error.response?.data?.message || 'Failed to create schedule'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="schedule-form">
      <h3>Create New Schedule</h3>
      
      {errors.submit && (
        <div className="error-message">
          {errors.submit}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="subject">Subject</label>
          {subjectsError && (
            <div className="error-message" style={{ marginBottom: 8 }}>{subjectsError}</div>
          )}
          <select
            id="subject"
            name="subject"
            value={formData.subject}
            onChange={handleChange}
            className={errors.subject ? 'error' : ''}
          >
            <option value="">Select a subject</option>
            {manualSubjects.map(item => (
              <option key={item.code} value={item.code}>{item.label}</option>
            ))}
          </select>
          {errors.subject && <span className="error-text">{errors.subject}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="date">Date</label>
          <input
            type="date"
            id="date"
            name="date"
            value={formData.date}
            onChange={handleChange}
            className={errors.date ? 'error' : ''}
          />
          {errors.date && <span className="error-text">{errors.date}</span>}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="startTime">Start Time</label>
            <input
              type="time"
              id="startTime"
              name="startTime"
              value={formData.startTime}
              onChange={handleChange}
              className={errors.startTime ? 'error' : ''}
            />
            {errors.startTime && <span className="error-text">{errors.startTime}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="endTime">End Time</label>
            <input
              type="time"
              id="endTime"
              name="endTime"
              value={formData.endTime}
              onChange={handleChange}
              className={errors.endTime ? 'error' : ''}
            />
            {errors.endTime && <span className="error-text">{errors.endTime}</span>}
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="room">Room</label>
          <input
            type="text"
            id="room"
            name="room"
            value={formData.room}
            onChange={handleChange}
            placeholder="e.g., Room 101, Lab A"
            className={errors.room ? 'error' : ''}
          />
          {errors.room && <span className="error-text">{errors.room}</span>}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="lat">Latitude (optional)</label>
            <input type="number" step="any" id="lat" name="lat" value={formData.lat} onChange={handleChange} placeholder="e.g., 21.251" />
          </div>
          <div className="form-group">
            <label htmlFor="lng">Longitude (optional)</label>
            <input type="number" step="any" id="lng" name="lng" value={formData.lng} onChange={handleChange} placeholder="e.g., 81.620" />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="description">Description (Optional)</label>
          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            placeholder="Additional notes about the class"
            rows="3"
          />
        </div>

        <div className="form-actions">
          <button type="submit" disabled={loading} className="submit-btn">
            {loading ? 'Creating...' : 'Create Schedule'}
          </button>
          {onCancel && (
            <button type="button" onClick={onCancel} className="cancel-btn">
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default ScheduleForm;