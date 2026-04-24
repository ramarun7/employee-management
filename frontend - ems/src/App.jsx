// =============================================
//  Employee Management System - React Frontend
//  Stack: React + Vite + Fetch API
// =============================================

import { useState, useEffect } from "react";
import "./App.css";

// ── API Base URL ──────────────────────────────
// All fetch calls will use this base URL
const API_URL = "http://localhost:5000/employees";

// ── Allowed Roles ─────────────────────────────
// Must match the backend schema's enum values
const ROLES = ["Admin", "Manager", "Developer", "Designer", "Intern"];

// ── Empty form template ───────────────────────
// Reused to reset form fields after submit
const EMPTY_FORM = { name: "", email: "", role: "" };


// ══════════════════════════════════════════════
//  MAIN APP COMPONENT
// ══════════════════════════════════════════════
function App() {
  // ── State ─────────────────────────────────
  const [employees, setEmployees]   = useState([]);   // List of all employees from DB
  const [formData, setFormData]     = useState(EMPTY_FORM); // Controlled form input values
  const [editingId, setEditingId]   = useState(null); // ID of the employee being edited (null = add mode)
  const [loading, setLoading]       = useState(false); // Show loading state during fetch
  const [error, setError]           = useState("");    // Display error messages
  const [success, setSuccess]       = useState("");    // Display success messages


  // ── Fetch All Employees on Mount ───────────
  // useEffect with [] runs ONCE when the component first loads
  useEffect(() => {
    fetchEmployees();
  }, []);

  // ── Auto-clear messages after 3 seconds ───
  useEffect(() => {
    if (error || success) {
      const timer = setTimeout(() => {
        setError("");
        setSuccess("");
      }, 3000);
      return () => clearTimeout(timer); // Cleanup on unmount
    }
  }, [error, success]);


  // ══════════════════════════════════════════
  //  API FUNCTIONS
  // ══════════════════════════════════════════

  // GET all employees
  async function fetchEmployees() {
    setLoading(true);
    try {
      const res = await fetch(API_URL);
      const data = await res.json();
      setEmployees(data.employees || []);
    } catch (err) {
      setError("Failed to fetch employees. Is your backend running?");
    } finally {
      setLoading(false); // Always stop loading, even if error occurs
    }
  }

  // POST — Add a new employee
  async function addEmployee() {
    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData), // Send form data as JSON
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message);

      setSuccess("Employee added successfully!");
      setFormData(EMPTY_FORM); // Clear the form
      fetchEmployees();        // Refresh the list
    } catch (err) {
      setError(err.message || "Failed to add employee.");
    }
  }

  // PUT — Update an existing employee
  async function updateEmployee() {
    try {
      const res = await fetch(`${API_URL}/${editingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message);

      setSuccess("Employee updated successfully!");
      setFormData(EMPTY_FORM); // Clear form
      setEditingId(null);      // Exit edit mode
      fetchEmployees();        // Refresh the list
    } catch (err) {
      setError(err.message || "Failed to update employee.");
    }
  }

  // DELETE — Remove an employee
  async function deleteEmployee(id) {
    // Simple confirmation dialog before deleting
    if (!window.confirm("Are you sure you want to delete this employee?")) return;

    try {
      const res = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message);

      setSuccess("Employee deleted.");
      fetchEmployees(); // Refresh the list
    } catch (err) {
      setError(err.message || "Failed to delete employee.");
    }
  }


  // ══════════════════════════════════════════
  //  EVENT HANDLERS
  // ══════════════════════════════════════════

  // Handles all form input changes in one function
  // [e.target.name] is a computed property key — works for name, email, and role
  function handleChange(e) {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  }

  // Called when the form is submitted (both add and update)
  function handleSubmit(e) {
    e.preventDefault(); // Prevent page reload on form submit

    // Basic client-side validation
    if (!formData.name || !formData.email || !formData.role) {
      setError("All fields are required.");
      return;
    }

    // Decide whether to add or update based on editingId
    editingId ? updateEmployee() : addEmployee();
  }

  // Pre-fill the form with the employee's current data for editing
  function handleEdit(emp) {
    setEditingId(emp._id);
    setFormData({ name: emp.name, email: emp.email, role: emp.role });
    // Scroll to form so user can see it filled in
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Cancel editing: reset form and exit edit mode
  function handleCancelEdit() {
    setEditingId(null);
    setFormData(EMPTY_FORM);
  }


  // ══════════════════════════════════════════
  //  RENDER
  // ══════════════════════════════════════════
  return (
    <div className="app">

      {/* ── Page Header ── */}
      <header className="app-header">
        <h1>Employee Management</h1>
        <p>Manage your team with ease</p>
      </header>

      <main className="app-main">

        {/* ── Toast Notifications ── */}
        {error   && <div className="toast toast-error">⚠ {error}</div>}
        {success && <div className="toast toast-success">✓ {success}</div>}

        {/* ── Add / Edit Form ── */}
        <section className="card form-card">
          <h2>{editingId ? "✏️ Edit Employee" : "➕ Add New Employee"}</h2>

          <form onSubmit={handleSubmit} className="emp-form">

            {/* Name Field */}
            <div className="field">
              <label htmlFor="name">Full Name</label>
              <input
                id="name"
                name="name"
                type="text"
                placeholder="e.g. Jane Doe"
                value={formData.name}
                onChange={handleChange}
              />
            </div>

            {/* Email Field */}
            <div className="field">
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="e.g. jane@company.com"
                value={formData.email}
                onChange={handleChange}
              />
            </div>

            {/* Role Dropdown */}
            <div className="field">
              <label htmlFor="role">Role</label>
              <select
                id="role"
                name="role"
                value={formData.role}
                onChange={handleChange}
              >
                <option value="">— Select a role —</option>
                {ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            {/* Form Buttons */}
            <div className="form-actions">
              <button type="submit" className="btn btn-primary">
                {editingId ? "Update Employee" : "Add Employee"}
              </button>
              {/* Show Cancel only when in edit mode */}
              {editingId && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={handleCancelEdit}
                >
                  Cancel
                </button>
              )}
            </div>

          </form>
        </section>

        {/* ── Employee List ── */}
        <section className="card list-card">
          <div className="list-header">
            <h2>👥 All Employees</h2>
            <span className="badge">{employees.length} total</span>
          </div>

          {/* Loading state */}
          {loading && <p className="status-msg">Loading employees…</p>}

          {/* Empty state */}
          {!loading && employees.length === 0 && (
            <p className="status-msg">No employees yet. Add one above!</p>
          )}

          {/* Employee cards */}
          <ul className="emp-list">
            {employees.map((emp) => (
              <li key={emp._id} className={`emp-item ${editingId === emp._id ? "emp-item--editing" : ""}`}>
                <div className="emp-info">
                  {/* Avatar: first letter of name */}
                  <div className="emp-avatar">{emp.name.charAt(0).toUpperCase()}</div>
                  <div>
                    <p className="emp-name">{emp.name}</p>
                    <p className="emp-email">{emp.email}</p>
                  </div>
                </div>

                <div className="emp-meta">
                  <span className={`role-tag role-${emp.role.toLowerCase()}`}>
                    {emp.role}
                  </span>
                  <div className="emp-actions">
                    <button
                      className="btn btn-edit"
                      onClick={() => handleEdit(emp)}
                    >
                      Edit
                    </button>
                    <button
                      className="btn btn-delete"
                      onClick={() => deleteEmployee(emp._id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>

      </main>
    </div>
  );
}

export default App;
