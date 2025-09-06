import React, { useEffect, useState } from 'react';
import axios from 'axios';

const AdminDashboard = () => {
  const [orders, setOrders] = useState([]);
  const [statusUpdate, setStatusUpdate] = useState({});
  const [updatingId, setUpdatingId] = useState(null);

  const token = localStorage.getItem('token');

  const fetchAllOrders = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/orders/all', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setOrders(res.data);
    } catch (err) {
      console.error(err);
      alert('Failed to fetch orders');
    }
  };

  const updateStatus = async (id) => {
    if (!window.confirm('Are you sure you want to update the status?')) return;

    setUpdatingId(id);
    try {
      await axios.put(
        `http://localhost:5000/api/orders/update/${id}`,
        { status: statusUpdate[id] },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      alert('Status updated');
      fetchAllOrders();
    } catch (err) {
      console.error(err);
      alert('Failed to update status');
    } finally {
      setUpdatingId(null);
    }
  };

  useEffect(() => {
    fetchAllOrders();
  }, []);

  return (
    <div className="p-6 max-w-3xl mx-auto bg-white shadow rounded">
      <h2 className="text-2xl font-bold mb-6">Hello, {localStorage.getItem('name')} (Admin)</h2>

      <h3 className="text-xl font-semibold mb-4">All Print Orders</h3>

      {orders.length === 0 && <p>No print orders available.</p>}

      <ul className="space-y-4">
        {orders.map(order => (
          <li key={order._id} className="border p-4 rounded bg-gray-50">
            <div>
              <strong>User:</strong> {order.userId.name} ({order.userId.email})
            </div>
            <div>
              <strong>File:</strong>{' '}
              <a
                href={order.fileUrl}
                className="text-blue-600 underline"
                target="_blank"
                rel="noreferrer"
              >
                View File
              </a>
            </div>
            <div>
              <strong>Status:</strong> {order.status}
            </div>
            <div className="mt-2 flex space-x-2">
              <select
                value={statusUpdate[order._id] || order.status}
                onChange={e => setStatusUpdate({ ...statusUpdate, [order._id]: e.target.value })}
                className="border px-2 py-1 rounded"
                disabled={updatingId === order._id}
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
              <button
                onClick={() => updateStatus(order._id)}
                disabled={updatingId === order._id}
                className={`px-3 py-1 rounded text-white ${
                  updatingId === order._id
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-green-600 hover:bg-green-700'
                }`}
              >
                {updatingId === order._id ? 'Updating...' : 'Update'}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default AdminDashboard;
