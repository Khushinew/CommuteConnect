
import { useEffect, useState } from "react";
import {
  UserRound,
  LockKeyhole,
  Eye,
  EyeOff,
  ShieldCheck
} from "lucide-react";
import "./PassengerPages.css";

function Settings({ user = {}, onProfileUpdate }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const [notifications, setNotifications] = useState(true);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordMessageType, setPasswordMessageType] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);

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

  useEffect(() => {
    setFullName(
      user.full_name ||
      user.fullName ||
      user.name ||
      ""
    );

    setEmail(user.email || "");
    setPhone(getPhoneNumber(user));
  }, [user]);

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
    setMessageType("success");
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();

    setPasswordMessage("");
    setPasswordMessageType("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordMessage("Please fill in all password fields.");
      setPasswordMessageType("error");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordMessage("New password must contain at least 8 characters.");
      setPasswordMessageType("error");
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordMessage("Your new password must be different from your current password.");
      setPasswordMessageType("error");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordMessage("New password and confirm password do not match.");
      setPasswordMessageType("error");
      return;
    }

    if (!user.shareway_id) {
      setPasswordMessage("Unable to identify your account. Please log in again.");
      setPasswordMessageType("error");
      return;
    }

    try {
      setPasswordLoading(true);

      const response = await fetch(
        `http://127.0.0.1:8000/api/profile/${encodeURIComponent(user.shareway_id)}/change-password`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            current_password: currentPassword,
            new_password: newPassword
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to update password.");
      }

      setPasswordMessage("Your password has been changed successfully.");
      setPasswordMessageType("success");

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

    } catch (error) {
      setPasswordMessage(
        error.message || "Something went wrong. Please try again."
      );
      setPasswordMessageType("error");
    } finally {
      setPasswordLoading(false);
    }
  };

  const passwordField = (
    label,
    value,
    setValue,
    visible,
    setVisible,
    placeholder
  ) => (
    <div className="settings-password-field">
      <label>{label}</label>

      <div className="settings-password-input">
        <input
          type={visible ? "text" : "password"}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setPasswordMessage("");
          }}
          placeholder={placeholder}
          autoComplete="new-password"
          required
        />

        <button
          type="button"
          onClick={() => setVisible(!visible)}
          aria-label={visible ? "Hide password" : "Show password"}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );

  return (
    <div className="passenger-page-content">

      <div className="passenger-page-heading">
        <span className="passenger-section-kicker">
          ACCOUNT PREFERENCES
        </span>

        <h1>Settings.</h1>

        <p>
          Manage your profile and personal preferences.
        </p>
      </div>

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

      <div className="passenger-page-card settings-security-card">

        <div className="settings-security-heading">
          <div className="settings-security-icon">
            <ShieldCheck size={22} />
          </div>

          <div>
            <h2>Change password</h2>
            <p>Keep your ShareWay account secure by updating your password.</p>
          </div>
        </div>

        <form onSubmit={handlePasswordChange} className="settings-password-form">

          {passwordField(
            "Current password",
            currentPassword,
            setCurrentPassword,
            showCurrentPassword,
            setShowCurrentPassword,
            "Enter your current password"
          )}

          {passwordField(
            "New password",
            newPassword,
            setNewPassword,
            showNewPassword,
            setShowNewPassword,
            "Enter your new password"
          )}

          {passwordField(
            "Confirm new password",
            confirmPassword,
            setConfirmPassword,
            showConfirmPassword,
            setShowConfirmPassword,
            "Re-enter your new password"
          )}

          <p className="settings-password-hint">
            Use at least 8 characters for your new password.
          </p>

          <button
            type="submit"
            className="passenger-page-button settings-password-button"
            disabled={passwordLoading}
          >
            <LockKeyhole size={16} />
            {passwordLoading ? "Updating..." : "Update password"}
          </button>

          {passwordMessage && (
            <p className={`settings-password-message ${passwordMessageType}`}>
              {passwordMessage}
            </p>
          )}

        </form>
      </div>

    </div>
  );
}

export default Settings;
