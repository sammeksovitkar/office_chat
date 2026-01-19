// office-chat-frontend/src/components/AdminRegisterModal.js

import React, { useState } from 'react';
import axios from 'axios';
import './AdminRegisterModal.css';

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:5000';
const API_URL = `${API_BASE_URL}/api/auth`; 

const AdminRegisterModal = ({ onClose, onUserRegistered }) => {
    const [formData, setFormData] = useState({
        name: '',
        staffId: '',
        email: '',
        mobileNumber: '', 
        password: '',
    });
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    
    const token = localStorage.getItem('token'); 

    const handleChange = (e) => {
        const { name, value } = e.target;

        // 🟢 RESTRICTION: Only allow digits and max 10 characters for mobile
        if (name === 'mobileNumber') {
            const onlyNums = value.replace(/[^0-9]/g, ''); // Removes non-digits
            if (onlyNums.length <= 10) {
                setFormData(prev => ({ ...prev, [name]: onlyNums }));
            }
            return;
        }

        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage('');
        setError('');

        // 🟢 VALIDATION: Exactly 10 digits required
        if (formData.mobileNumber.length !== 10) {
            setError('🛑 Mobile number must be exactly 10 digits.');
            return;
        }

        if (formData.password.length < 6) {
            setError('🛑 Password must be at least 6 characters.');
            return;
        }

        setLoading(true);
        try {
            const config = {
                headers: { 'x-auth-token': token }
            };
            
            const response = await axios.post(`${API_URL}/register`, formData, config);
            
            setMessage(`✅ ${response.data.msg || 'Staff registered successfully.'}`);
            setFormData({ name: '', staffId: '', email: '', mobileNumber: '', password: '' }); 
            
            if (onUserRegistered) onUserRegistered(); 

        } catch (err) {
            console.error('Registration Error:', err.response || err);
            setError(`🛑 ${err.response?.data?.msg || 'Registration failed. Check if details already exist.'}`);
        } finally {
             setLoading(false);
        }
    };

    return (
        <div className="modal-overlay">
            <div className="admin-register-container modal-content">
                <button className="modal-close-btn" onClick={onClose} disabled={loading}>&times;</button>
                
                <h2>👤 Create New Staff Account</h2>
                {message && <p className="success-message">{message}</p>}
                {error && <p className="error-message">{error}</p>}
                
                <form onSubmit={handleSubmit}>
                    
                    <div className="input-group">
                        <label>Staff Name</label>
                        <input type="text" name="name" placeholder="Full Name" value={formData.name} onChange={handleChange} required disabled={loading} />
                    </div>

                    <div className="input-group">
                        <label>Staff ID</label>
                        <input type="text" name="staffId" placeholder="e.g. S103" value={formData.staffId} onChange={handleChange} required disabled={loading} />
                    </div>

                    <div className="input-group">
                        <label>Mobile Number (10 Digits)</label>
                        <input 
                            type="text" 
                            name="mobileNumber" 
                            placeholder="Enter 10 digit number" 
                            value={formData.mobileNumber} 
                            onChange={handleChange} 
                            required 
                            disabled={loading} 
                        />
                        <div className="input-hint" style={{ fontSize: '0.8rem', marginTop: '4px', color: formData.mobileNumber.length === 10 ? 'green' : '#666' }}>
                            {formData.mobileNumber.length} / 10 digits
                        </div>
                    </div>
                    
                    <div className="input-group">
                        <label>Email</label>
                        <input type="email" name="email" placeholder="example@office.com" value={formData.email} onChange={handleChange} required disabled={loading} />
                    </div>
                    
                    <div className="input-group">
                        <label>Password (Min 6 chars)</label>
                        <input type="password" name="password" placeholder="********" value={formData.password} onChange={handleChange} required disabled={loading} />
                    </div>
                    
                    <button type="submit" className="register-button" disabled={loading}>
                        {loading ? 'Registering...' : 'Register User'}
                    </button>
                    
                    <button type="button" className="back-button" onClick={onClose} disabled={loading}>
                        Cancel
                    </button>
                </form>
            </div>
        </div>
    );
};

export default AdminRegisterModal;