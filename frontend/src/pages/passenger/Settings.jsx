
import { useState } from "react";
import "./PassengerPages.css";

function Settings() {
  const [fullName, setFullName] = useState("Passenger");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notifications, setNotifications] = useState(true);
  const [message, setMessage] = useState("");

  const handleSave = (e) => {
    e.preventDefault();
    setMessage("Your profile changes are saved for this demo session.");
  };

  return (
    <div className="passenger-page-content">
      <div className="passenger-page-heading">
        <span className="passenger-section-kicker">ACCOUNT PREFERENCES</span>
        <h1>Settings.</h1>
        <p>Manage your profile and personal preferences.</p>
      </div>

      <div className="passenger-page-card">
        <div className="passenger-settings-heading">
          <div className="passenger-settings-avatar">
            {fullName.charAt(0).toUpperCase() || "P"}
          </div>
          <div>
            <h2>Personal information</h2>
            <p>Update your passenger profile details.</p>
          </div>
        </div>

        <form onSubmit={handleSave}>
          <div className="passenger-page-form-grid">
            <div>
              <label>Full name</label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div>
              <label>Email address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter email address"
              />
            </div>

            <div>
              <label>Phone number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter phone number"
              />
            </div>
          </div>

          <button className="passenger-page-button" type="submit">
            Save changes →
          </button>

          {message && <p className="passenger-page-success">{message}</p>}
        </form>
      </div>

      <div className="passenger-page-card passenger-preferences">
        <h2>Preferences</h2>
        <div className="passenger-preference-row">
          <div>
            <h3>Notifications</h3>
            <p>Receive updates about your journeys.</p>
          </div>

          <label className="passenger-switch">
            <input
              type="checkbox"
              checked={notifications}
              onChange={(e) => setNotifications(e.target.checked)}
            />
            <span></span>
          </label>
        </div>
      </div>

      <div className="passenger-page-card">
        <h2>Security</h2>
        <p className="passenger-page-note">
          Password management will be connected to your account backend later.
        </p>
        <button
          className="passenger-secondary-button"
          onClick={() => alert("Password settings will be available soon.")}
        >
          Change password
        </button>
      </div>
    </div>
  );
}

export default Settings;
