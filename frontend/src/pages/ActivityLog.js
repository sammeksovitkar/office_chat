// src/components/ActivityLog.js
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './ActivityLog.css';

const ActivityLog = ({url}) => {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(false); // Added loading state
    const token = localStorage.getItem('token');
    
    const API_URL =url;

    const fetchLogs = async () => {
        setLoading(true); // Start loading
        try {
            const res = await axios.get(API_URL, {
                headers: { 'x-auth-token': token }
            });
            setLogs(res.data);
        } catch (err) {
            console.error("Failed to fetch logs:", err);
            alert("Error refreshing logs. Please check connection.");
        } finally {
            setLoading(false); // Stop loading regardless of success/fail
        }
    };

    useEffect(() => {
        fetchLogs();
    }, []);

    return (
        <div className="activity-log-container">
            <div className="log-header">
                <h3>System Activity Logs</h3>
                {/* Button text changes based on loading state */}
                <button 
                    onClick={fetchLogs} 
                    className="refresh-btn" 
                    disabled={loading}
                >
                    {loading ? "Refreshing..." : "Refresh"}
                </button>
            </div>

            {loading && logs.length === 0 ? (
                <div className="loader">Loading Logs...</div>
            ) : (
                <div className="table-wrapper">
                    <table className="log-table">
                        <thead>
                            <tr>
                                <th>Staff ID</th>
                                <th>Name</th>
                                <th>Action</th>
                                <th>Details</th>
                                <th>Receiver</th>
                                <th>IP Address</th>
                                <th>Time</th>
                            </tr>
                        </thead>
                        <tbody>
                            {logs.length > 0 ? (
                                logs.map(log => (
                                    <tr key={log._id}>
                                        <td><strong>{log.staffId}</strong></td>
                                        <td>{log.userName}</td>
                                        <td>
                                            <span className={`badge ${log.action.toLowerCase()}`}>
                                                {log.action}
                                            </span>
                                        </td>
                                        <td className="details-cell">{log.details}</td>
                                         <td><code>{log.receiver}</code></td>
                                        <td><code>{log.ipAddress}</code></td>
                                        <td>{log.time}</td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="6" style={{ textAlign: 'center' }}>No logs found.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default ActivityLog;