import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import "./App.css";
import {
  Activity,
  AlertTriangle,
  DollarSign,
  LayoutDashboard,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";

const API_URL = "http://127.0.0.1:8000";

const emptyCustomer = {
  customer_id: "",
  gender: "Female",
  tenure: 0,
  contract: "Month-to-month",
  monthly_charges: 0,
  churn: "No",
};

function App() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptyCustomer);

  const [activeNav, setActiveNav] = useState("Dashboard");
  const [prediction, setPrediction] = useState(null);
const [predictingId, setPredictingId] = useState(null);

  const fetchCustomers = async () => {
  try {
    setLoading(true);
    setError("");

    const response = await axios.get(`${API_URL}/customers`);

    const normalizedCustomers = response.data.map((customer) => ({
      ...customer,
      monthly_charges: Number(customer.MonthlyCharges ?? customer.monthly_charges ?? 0),
      total_charges: Number(customer.TotalCharges ?? customer.total_charges ?? 0),
    }));

    setCustomers(normalizedCustomers);
  } catch (err) {
    console.error(err);
    setError("Unable to connect to the FastAPI server.");
  } finally {
    setLoading(false);
  }
};

  useEffect(() => {
    fetchCustomers();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]:
        name === "tenure" || name === "monthly_charges"
          ? Number(value)
          : value,
    }));
  };

  const openCreateForm = () => {
    setEditingId(null);
    setFormData({ ...emptyCustomer });
    setShowForm(true);
    setError("");
  };

  const openEditForm = (customer) => {
    setEditingId(customer.id);

    setFormData({
      customer_id: customer.customer_id || "",
      gender: customer.gender || "Female",
      tenure: Number(customer.tenure) || 0,
      contract: customer.contract || "Month-to-month",
      monthly_charges: Number(customer.monthly_charges) || 0,
      churn: customer.churn || "No",
    });

    setShowForm(true);
    setError("");
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData({ ...emptyCustomer });
  };

 const handleSubmit = async (event) => {
  event.preventDefault();

  try {
    setError("");

    const monthlyCharges = Number(formData.monthly_charges) || 0;
    const tenure = Number(formData.tenure) || 0;

    const payload = {
      ...formData,

      tenure: tenure,

      MonthlyCharges: monthlyCharges,
      TotalCharges: monthlyCharges * tenure,

      monthly_charges: monthlyCharges,
    };

    if (editingId) {
      await axios.put(
        `${API_URL}/customers/${editingId}`,
        payload
      );
    } else {
      await axios.post(
        `${API_URL}/customers`,
        payload
      );
    }

    closeForm();
    await fetchCustomers();

  } catch (err) {
    console.error(err);

    if (err.response?.data?.detail) {
      setError(
        typeof err.response.data.detail === "string"
          ? err.response.data.detail
          : JSON.stringify(err.response.data.detail)
      );
    } else {
      setError("Unable to save customer.");
    }
  }
};


  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this customer?"
    );

    if (!confirmed) {
      return;
    }

    try {
      setError("");

      await axios.delete(`${API_URL}/customers/${id}`);

      await fetchCustomers();
    } catch (err) {
      console.error(err);
      setError("Unable to delete customer.");
    }
  };

  const totalCustomers = customers.length;

  const churnedCustomers = customers.filter(
    (customer) => customer.churn === "Yes"
  ).length;

  const churnRate =
    totalCustomers > 0
      ? ((churnedCustomers / totalCustomers) * 100).toFixed(1)
      : "0.0";

  const revenueAtRisk = customers
    .filter((customer) => customer.churn === "Yes")
    .reduce(
      (total, customer) =>
        total + (Number(customer.monthly_charges) || 0),
      0
    );

  const filteredCustomers = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();

    if (!term) {
      return customers;
    }

    return customers.filter((customer) =>
      String(customer.customer_id)
        .toLowerCase()
        .includes(term)
    );
  }, [customers, searchTerm]);
  const handlePredict = async (customer) => {
  try {
    setError("");
    setPredictingId(customer.id);
    setPrediction(null);

    const tenure = Number(customer.tenure ?? 0);

    const monthlyCharges = Number(
      customer.MonthlyCharges ??
      customer.monthly_charges ??
      0
    );

    const totalCharges = Number(
      customer.TotalCharges ??
      customer.total_charges ??
      0
    );

    const payload = {
      customer_id: customer.customer_id,

      gender: customer.gender ?? "Female",
      SeniorCitizen: Number(customer.SeniorCitizen ?? 0),
      Partner: customer.Partner ?? "No",
      Dependents: customer.Dependents ?? "No",

      tenure,

      PhoneService: customer.PhoneService ?? "Yes",
      MultipleLines: customer.MultipleLines ?? "No",
      InternetService: customer.InternetService ?? "DSL",
      OnlineSecurity: customer.OnlineSecurity ?? "No",
      OnlineBackup: customer.OnlineBackup ?? "No",
      DeviceProtection: customer.DeviceProtection ?? "No",
      TechSupport: customer.TechSupport ?? "No",
      StreamingTV: customer.StreamingTV ?? "No",
      StreamingMovies: customer.StreamingMovies ?? "No",

      Contract:
        customer.Contract ??
        customer.contract ??
        "Month-to-month",

      PaperlessBilling:
        customer.PaperlessBilling ?? "Yes",

      PaymentMethod:
        customer.PaymentMethod ?? "Electronic check",

      MonthlyCharges: monthlyCharges,
      TotalCharges: totalCharges,
    };

    console.log("Prediction payload:", payload);

    const response = await axios.post(
      `${API_URL}/predict`,
      payload
    );

    console.log("Prediction response:", response.data);

    setPrediction(response.data);
  } catch (err) {
    console.error("Prediction error:", err);

    if (err.response?.data?.detail) {
      setError(
        typeof err.response.data.detail === "string"
          ? err.response.data.detail
          : JSON.stringify(err.response.data.detail)
      );
    } else {
      setError("Unable to generate churn prediction.");
    }
  } finally {
    setPredictingId(null);
  }
};

  const handleNavigation = (item) => {
    setActiveNav(item);

    if (item === "Customers") {
      document
        .getElementById("customer-management")
        ?.scrollIntoView({ behavior: "smooth" });
    }

    if (item === "Dashboard") {
      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    }

    if (item === "Churn Analysis") {
      document
        .getElementById("churn-summary")
        ?.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="app">

      {/* SIDEBAR */}

      <aside className="sidebar">

        <div className="brand">
          <div className="brand-icon">
            <Activity size={22} />
          </div>

          <div>
            <h2>ChurnIQ</h2>
            <span>Business Intelligence</span>
          </div>
        </div>

        <nav>

          <button
            className={`nav-item ${
              activeNav === "Dashboard" ? "active" : ""
            }`}
            onClick={() => handleNavigation("Dashboard")}
          >
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </button>

          <button
            className={`nav-item ${
              activeNav === "Customers" ? "active" : ""
            }`}
            onClick={() => handleNavigation("Customers")}
          >
            <Users size={18} />
            <span>Customers</span>
          </button>

          <button
            className={`nav-item ${
              activeNav === "Churn Analysis" ? "active" : ""
            }`}
            onClick={() => handleNavigation("Churn Analysis")}
          >
            <AlertTriangle size={18} />
            <span>Churn Analysis</span>
          </button>

        </nav>

        <div className="sidebar-bottom">
          <div className="api-status">
            <span></span>
            API Connected
          </div>
        </div>

      </aside>


      {/* MAIN */}

      <main className="main">

        {/* TOP BAR */}

        <header className="topbar">

          <div>
            <p className="eyebrow">
              CUSTOMER INTELLIGENCE
            </p>

            <h1>
              Customer Churn Dashboard
            </h1>

            <p className="subtitle">
              Monitor customer retention and manage churn risk.
            </p>
          </div>

          <button
            className="primary-button"
            onClick={openCreateForm}
          >
            <UserPlus size={18} />
            Add Customer
          </button>

        </header>


        {/* STATISTICS */}

        <section className="stats">

          <div className="stat-card">

            <div className="stat-icon blue">
              <Users size={22} />
            </div>

            <div>
              <span>Total Customers</span>

              <strong>
                {totalCustomers}
              </strong>

              <small>
                Active customer records
              </small>
            </div>

          </div>


          <div className="stat-card">

            <div className="stat-icon red">
              <Activity size={22} />
            </div>

            <div>
              <span>Churn Rate</span>

              <strong>
                {churnRate}%
              </strong>

              <small>
                {churnedCustomers} customers churned
              </small>
            </div>

          </div>


          <div className="stat-card">

            <div className="stat-icon orange">
              <AlertTriangle size={22} />
            </div>

            <div>
              <span>Churned Customers</span>

              <strong>
                {churnedCustomers}
              </strong>

              <small>
                Requires attention
              </small>
            </div>

          </div>


          <div className="stat-card">

            <div className="stat-icon green">
              <DollarSign size={22} />
            </div>

            <div>
              <span>Revenue at Risk</span>

              <strong>
                ${revenueAtRisk.toFixed(2)}
              </strong>

              <small>
                Monthly revenue
              </small>
            </div>

          </div>

        </section>


        {/* ERROR */}

        {error && (
          <div
            style={{
              background: "#fef3f2",
              color: "#b42318",
              border: "1px solid #fecdca",
              borderRadius: "8px",
              padding: "12px 16px",
              marginBottom: "18px",
              fontSize: "13px",
            }}
          >
            {error}
          </div>
        )}
        {/* PREDICTION RESULT */}

{prediction && (
  <section
    className="content-card"
    style={{ marginBottom: "24px" }}
  >
    <div className="section-header">
      <div>
        <h2>Churn Prediction</h2>
        <p>
          Prediction result for {prediction.customer_id}
        </p>
      </div>

      <button
        className="secondary-button"
        onClick={() => setPrediction(null)}
      >
        Close
      </button>
    </div>

    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(3, 1fr)",
        gap: "18px",
        padding: "24px",
      }}
    >
      <div className="stat-card">
        <div className="stat-icon blue">
          <Activity size={22} />
        </div>

        <div>
          <span>Prediction</span>
          <strong>{prediction.churn_prediction}</strong>
          <small>Model prediction</small>
        </div>
      </div>

      <div className="stat-card">
        <div className="stat-icon orange">
          <AlertTriangle size={22} />
        </div>

        <div>
          <span>Churn Probability</span>
          <strong>{prediction.churn_percentage}%</strong>
          <small>
            Probability: {prediction.churn_probability}
          </small>
        </div>
      </div>

      <div className="stat-card">
        <div className="stat-icon red">
          <Activity size={22} />
        </div>

        <div>
          <span>Risk Level</span>
          <strong>{prediction.risk_level}</strong>
          <small>Current customer risk</small>
        </div>
      </div>
    </div>
  </section>
)}


        {/* CUSTOMER MANAGEMENT */}

        <section
          className="content-card"
          id="customer-management"
        >

          <div className="section-header">

            <div>
              <h2>
                Customer Management
              </h2>

              <p>
                Create, view, update and delete customer records.
              </p>
            </div>


            <div className="search-box">

              <Search size={17} />

              <input
                type="text"
                placeholder="Search customer ID..."
                value={searchTerm}
                onChange={(event) =>
                  setSearchTerm(event.target.value)
                }
              />

            </div>

          </div>


          {/* TABLE */}

          {loading ? (

            <div className="empty-state">
              Loading customers...
            </div>

          ) : filteredCustomers.length === 0 ? (

            <div className="empty-state">
              No customers found.
            </div>

          ) : (

            <div className="table-container">

              <table>

                <thead>

                  <tr>
                    <th>Customer</th>
                    <th>Gender</th>
                    <th>Tenure</th>
                    <th>Contract</th>
                    <th>Monthly Charges</th>
                    <th>Churn</th>
                    <th>Actions</th>
                  </tr>

                </thead>


                <tbody>

                  {filteredCustomers.map((customer, index) => {

                    const monthlyCharges =
                      Number(customer.monthly_charges);

                    return (
                      <tr key={customer.id}>

                        <td>

                          <div className="customer-cell">

                            <div className="avatar">
                              {String(index + 1).padStart(2, "0")}
                            </div>

                            <div>

                              <strong>
                                {customer.customer_id}
                              </strong>

                              <small>
                                ID #{customer.id}
                              </small>

                            </div>

                          </div>

                        </td>


                        <td>
                          {customer.gender}
                        </td>


                        <td>
                          {customer.tenure} months
                        </td>


                        <td>

                          <span className="contract-badge">
                            {customer.contract}
                          </span>

                        </td>


                        <td>
                          $
                          {Number.isFinite(monthlyCharges)
                            ? monthlyCharges.toFixed(2)
                            : "0.00"}
                        </td>


                        <td>

                          <span
                            className={`status ${
                              customer.churn === "Yes"
                                ? "danger"
                                : "success"
                            }`}
                          >
                            {customer.churn === "Yes"
                              ? "Churned"
                              : "Active"}
                          </span>

                        </td>


                        <td>

                          <div className="actions">

                                                        <button
                              className="icon-button edit"
                              title="Edit customer"
                              onClick={() =>
                                openEditForm(customer)
                              }
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              className="icon-button"
                              title="Predict churn"
                              onClick={() =>
                                handlePredict(customer)
                              }
                              disabled={predictingId === customer.id}
                            >
                              <Activity size={16} />
                            </button>

                            <button
                              className="icon-button delete"
                              title="Delete customer"
                              onClick={() =>
                                handleDelete(customer.id)
                              }
                            >
                              <Trash2 size={16} />
                            </button>

                          </div>

                        </td>

                      </tr>
                    );
                  })}

                </tbody>

              </table>

            </div>

          )}

        </section>


        {/* CHURN SUMMARY */}

        <section
          id="churn-summary"
          className="content-card"
          style={{ marginTop: "24px" }}
        >

          <div className="section-header">

            <div>
              <h2>
                Churn Analysis
              </h2>

              <p>
                Current customer churn overview.
              </p>
            </div>

          </div>


          <div
            style={{
              padding: "25px",
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "20px",
            }}
          >

            <div>
              <span
                style={{
                  color: "#667085",
                  fontSize: "12px",
                }}
              >
                Active Customers
              </span>

              <strong
                style={{
                  display: "block",
                  fontSize: "24px",
                  marginTop: "5px",
                }}
              >
                {totalCustomers - churnedCustomers}
              </strong>
            </div>


            <div>
              <span
                style={{
                  color: "#667085",
                  fontSize: "12px",
                }}
              >
                Churned Customers
              </span>

              <strong
                style={{
                  display: "block",
                  fontSize: "24px",
                  marginTop: "5px",
                  color: "#dc2626",
                }}
              >
                {churnedCustomers}
              </strong>
            </div>


            <div>
              <span
                style={{
                  color: "#667085",
                  fontSize: "12px",
                }}
              >
                Revenue at Risk
              </span>

              <strong
                style={{
                  display: "block",
                  fontSize: "24px",
                  marginTop: "5px",
                }}
              >
                ${revenueAtRisk.toFixed(2)}
              </strong>
            </div>

          </div>

        </section>

      </main>


      {/* ADD / EDIT MODAL */}

      {showForm && (

        <div className="modal-overlay">

          <div className="modal">

            <div className="modal-header">

              <div>

                <p className="eyebrow">
                  {editingId
                    ? "UPDATE CUSTOMER"
                    : "NEW CUSTOMER"}
                </p>

                <h2>
                  {editingId
                    ? "Edit Customer"
                    : "Add Customer"}
                </h2>

              </div>


              <button
                className="close-button"
                onClick={closeForm}
              >
                <X size={20} />
              </button>

            </div>


            <form onSubmit={handleSubmit}>

              <div className="form-grid">

                <div className="form-group">

                  <label>
                    Customer ID
                  </label>

                  <input
                    type="text"
                    name="customer_id"
                    value={formData.customer_id}
                    onChange={handleChange}
                    placeholder="CUST-1003"
                    required
                  />

                </div>


                <div className="form-group">

                  <label>
                    Gender
                  </label>

                  <select
                    name="gender"
                    value={formData.gender}
                    onChange={handleChange}
                  >
                    <option value="Female">
                      Female
                    </option>

                    <option value="Male">
                      Male
                    </option>
                  </select>

                </div>


                <div className="form-group">

                  <label>
                    Tenure
                  </label>

                  <input
                    type="number"
                    name="tenure"
                    min="0"
                    value={formData.tenure}
                    onChange={handleChange}
                    required
                  />

                </div>


                <div className="form-group">

                  <label>
                    Contract
                  </label>

                  <select
                    name="contract"
                    value={formData.contract}
                    onChange={handleChange}
                  >

                    <option value="Month-to-month">
                      Month-to-month
                    </option>

                    <option value="One year">
                      One year
                    </option>

                    <option value="Two year">
                      Two year
                    </option>

                  </select>

                </div>


                <div className="form-group">

                  <label>
                    Monthly Charges
                  </label>

                  <input
                    type="number"
                    name="monthly_charges"
                    min="0"
                    step="0.01"
                    value={formData.monthly_charges}
                    onChange={handleChange}
                    required
                  />

                </div>


                <div className="form-group">

                  <label>
                    Churn
                  </label>

                  <select
                    name="churn"
                    value={formData.churn}
                    onChange={handleChange}
                  >

                    <option value="No">
                      No
                    </option>

                    <option value="Yes">
                      Yes
                    </option>

                  </select>

                </div>

              </div>


              <div className="modal-actions">

                <button
                  type="button"
                  className="secondary-button"
                  onClick={closeForm}
                >
                  Cancel
                </button>


                <button
                  type="submit"
                  className="primary-button"
                >

                  {editingId
                    ? "Update Customer"
                    : "Create Customer"}

                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </div>
  );
}

export default App;