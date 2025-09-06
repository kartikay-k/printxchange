import React, { useEffect, useState, useRef } from 'react';
import axios from 'axios';

const UserDashboard = () => {
  const [file, setFile] = useState(null);
  const [orders, setOrders] = useState([]);
  const [aiData, setAiData] = useState(null); // Object to hold structured AI feedback
  const [loading, setLoading] = useState(false);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [error, setError] = useState('');

  const token = localStorage.getItem('token');
  const fileInputRef = useRef(null);

  // Upload file + get AI feedback from backend
  const handleFileUpload = async () => {
    if (!file) {
      setError('Please select a PDF file.');
      return;
    }

    setLoading(true);
    setError('');
    setAiData(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      // Use the combined AI + upload backend endpoint from your fileController
      const res = await axios.post(
        'http://localhost:5000/api/files/processPdfAndUpload',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
            Authorization: `Bearer ${token}`,
          },
        }
      );

      // Set AI response data
      setAiData(res.data.aiData || null);

      // Create order with uploaded file URL
      if (res.data.url) {
        await axios.post(
          'http://localhost:5000/api/orders/create',
          { fileUrl: res.data.url },
          { headers: { Authorization: `Bearer ${token}` } }
        );
      }

      fetchOrders(); // refresh order list
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          'Upload failed.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Fetch user orders
  const fetchOrders = async () => {
    if (!token) {
      setError('User not authenticated. Please login.');
      return;
    }
    setLoadingOrders(true);
    try {
      const res = await axios.get('http://localhost:5000/api/orders/my-orders', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setOrders(res.data);
    } catch (err) {
      console.error(err);
      setError('Failed to load orders.');
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [token]);

  return (
    <div className="p-6 max-w-2xl mx-auto bg-white shadow rounded">
      <h2 className="text-2xl font-bold mb-4">
        Hello, {localStorage.getItem('name')} (User)
      </h2>

      <div className="mb-6">
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf" // Restrict to PDF only as backend expects
          onChange={(e) => {
            setFile(e.target.files[0]);
            setError('');
            setAiData(null);
          }}
          className="w-full border px-3 py-2 rounded mb-2"
        />
        <button
          onClick={handleFileUpload}
          disabled={loading}
          className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50"
        >
          {loading ? 'Uploading & Processing...' : 'Upload & Analyze'}
        </button>

        {error && <p className="text-red-600 mt-2">{error}</p>}

        {/* AI Feedback Display */}
        {aiData && (
          <div className="mt-4 p-3 bg-gray-100 rounded space-y-4">
            <div>
              <h3 className="font-semibold">Summary:</h3>
              <p>{aiData.summary || 'No summary provided.'}</p>
            </div>
            <div>
              <h3 className="font-semibold">Clarity Suggestions:</h3>
              <p>{aiData.claritySuggestions || 'No suggestions provided.'}</p>
            </div>
            <div>
              <h3 className="font-semibold">Tags:</h3>
              {aiData.tags && aiData.tags.length > 0 ? (
                <ul className="list-disc list-inside">
                  {aiData.tags.map((tag, idx) => (
                    <li key={idx}>{tag}</li>
                  ))}
                </ul>
              ) : (
                <p>No tags provided.</p>
              )}
            </div>
            <div>
              <h3 className="font-semibold">Validation Feedback:</h3>
              <p>{aiData.validationFeedback || 'No validation feedback provided.'}</p>
            </div>
          </div>
        )}
      </div>

      <h3 className="text-xl font-semibold mb-2">Your Orders</h3>

      {loadingOrders ? (
        <p>Loading your orders...</p>
      ) : orders.length === 0 ? (
        <p className="text-gray-600">You have no orders yet.</p>
      ) : (
        <ul className="space-y-2">
          {orders.map((order) => (
            <li key={order._id} className="border p-3 rounded bg-gray-50">
              File:{' '}
              <a
                href={order.fileUrl}
                target="_blank"
                rel="noreferrer"
                className="text-blue-600 underline"
              >
                View File
              </a>
              <br />
              Status: <span className="font-medium text-green-700">{order.status}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default UserDashboard;
