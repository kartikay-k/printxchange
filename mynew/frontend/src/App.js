import React from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink } from 'react-router-dom';

import UserRegister from './pages/UserRegister';
import UserLogin from './pages/UserLogin';
import AdminLogin from './pages/AdminLogin';
import UserDashboard from './pages/UserDashboard';
import AdminDashboard from './pages/AdminDashboard';

function App() {
  return (
    <Router>
      <div className="max-w-3xl mx-auto p-6">
        <h1 className="text-4xl font-bold text-center mb-8">Welcome to SimpleAuth MERN</h1>
        <nav className="flex justify-center space-x-8 mb-10">
          <NavLink
            to="/user/register"
            className={({ isActive }) =>
              isActive
                ? "text-blue-600 font-semibold border-b-2 border-blue-600"
                : "text-gray-600 hover:text-blue-600"
            }
          >
            User Register
          </NavLink>
          <NavLink
            to="/user/login"
            className={({ isActive }) =>
              isActive
                ? "text-blue-600 font-semibold border-b-2 border-blue-600"
                : "text-gray-600 hover:text-blue-600"
            }
          >
            User Login
          </NavLink>
          <NavLink
            to="/admin/login"
            className={({ isActive }) =>
              isActive
                ? "text-blue-600 font-semibold border-b-2 border-blue-600"
                : "text-gray-600 hover:text-blue-600"
            }
          >
            Admin Login
          </NavLink>
        </nav>

        <Routes>
          <Route path="/user/register" element={<UserRegister />} />
          <Route path="/user/login" element={<UserLogin />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/user/dashboard" element={<UserDashboard />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route
            path="/"
            element={
              <div className="text-center text-gray-700 text-xl mt-10">
                Please choose an option above to get started.
              </div>
            }
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
