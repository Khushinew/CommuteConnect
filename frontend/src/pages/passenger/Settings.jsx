
import { useEffect, useState } from "react";
import "./PassengerPages.css";

function Settings({ user = {}, onProfileUpdate }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const [notifications, setNotifications] = useState(true);
  const [message, setMessage] = useState("");

  // Get registered phone number
  const getPhoneNumber = (userData = {}) => {
    const phoneValue =
      userData.mobile ??
      userData.phone ??
      userData.phone_number ??
      userData.mobile_number ??
      userData.phoneNumber ??
      userData.mobileNumber ??
      "";

    return String(phoneValue).trim();
  };

  // Load passenger details
  useEffect(() => {
    console.log("SETTINGS USER:", user);

    setFullName(
      user.full_name ||
      user.fullName ||
      user.name ||
      ""
    );

    setEmail(user.email || "");
    setPhone(getPhoneNumber(user));
  }, [user]);

  // Save profile changes
  const handleSave = (e) => {
    e.preventDefault();

    const updatedProfile = {
      ...user,
      full_name: fullName.trim(),
      email: email.trim(),
      mobile: phone.trim(),
    };

    if (onProfileUpdate) {
      onProfileUpdate(updatedProfile);
    }

    setMessage("Your profile changes have been saved.");
  };

  return (
    <div className="passenger-page-content">

      {/* PAGE HEADING */}
      <div className="passenger-page-heading">
        <span className="passenger-section-kicker">
          ACCOUNT PREFERENCES
        </span>

        <h1>Settings.</h1>

        <p>
          Manage your profile and personal preferences.
        </p>
      </div>

      {/* PERSONAL INFORMATION */}
      <div className="passenger-page-card">

        <div className="passenger-settings-heading">
          <div className="passenger-settings-avatar">
            {fullName
              ? fullName.charAt(0).toUpperCase()
              : "P"}
          </div>

          <div>
            <h2>Personal information</h2>
            <p>Update your passenger profile details.</p>
          </div>
        </div>

        <form onSubmit={handleSave}>
          <div className="passenger-page-form-grid">

            {/* FULL NAME */}
            <div>
              <label>Full name</label>

              <input
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  setMessage("");
                }}
                placeholder="Enter your full name"
                required
              />
            </div>

            {/* EMAIL */}
            <div>
              <label>Email address</label>

              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setMessage("");
                }}
                placeholder="Enter email address"
                required
              />
            </div>

            {/* PHONE NUMBER */}
            <div>
              <label>Phone number</label>

              <input
                type="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setMessage("");
                }}
                placeholder="Enter phone number"
                required
              />
            </div>

          </div>

          <button
            className="passenger-page-button"
            type="submit"
          >
            Save changes →
          </button>

          {message && (
            <p className="passenger-page-success">
              {message}
            </p>
          )}
        </form>
      </div>

      {/* PREFERENCES */}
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
              onChange={(e) =>
                setNotifications(e.target.checked)
              }
            />
            <span></span>
          </label>
        </div>
      </div>

      {/* SECURITY */}
      <div className="passenger-page-card">
        <h2>Security</h2>

        <p className="passenger-page-note">
          Password management will be connected to your
          account backend later.
        </p>

        <button
          type="button"
          className="passenger-secondary-button"
          onClick={() =>
            alert("Password settings will be available soon.")
          }
        >
          Change password
        </button>
      </div>

    </div>
  );
}

export default Settings;
