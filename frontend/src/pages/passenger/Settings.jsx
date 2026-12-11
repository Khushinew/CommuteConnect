
import { useEffect, useState } from "react";
import {
  LockKeyhole,
  Eye,
  EyeOff,
  ShieldCheck
} from "lucide-react";

import "./PassengerPages.css";

const API_URL = "http://127.0.0.1:8000/api";

function Settings({ user = {}, onProfileUpdate }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const [notifications, setNotifications] = useState(true);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [profileLoading, setProfileLoading] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordMessageType, setPasswordMessageType] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);

  useEffect(() => {
    setFullName(
      user.full_name ||
      user.fullName ||
      user.name ||
      ""
    );

    setEmail(user.email || "");

    setPhone(
      String(
        user.mobile ??
        user.phone ??
        user.phone_number ??
        user.mobile_number ??
        ""
      ).trim()
    );
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();

    setMessage("");
    setMessageType("");

    if (!user.shareway_id) {
      setMessage("Unable to identify your account. Please log in again.");
      setMessageType("error");
      return;
    }

    if (fullName.trim().length < 2) {
      setMessage("Please enter a valid full name.");
      setMessageType("error");
      return;
    }

    if (!phone.trim()) {
      setMessage("Please enter your mobile number.");
      setMessageType("error");
      return;
    }

    try {
      setProfileLoading(true);

      const response = await fetch(
        `${API_URL}/profile/${encodeURIComponent(user.shareway_id)}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            full_name: fullName.trim(),
            mobile: phone.trim()
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to update your profile.");
      }

      if (onProfileUpdate) {
        onProfileUpdate(data.user);
      }

      setFullName(data.user.full_name || "");
      setPhone(data.user.mobile || "");

      setMessage("Your profile has been updated successfully.");
      setMessageType("success");

    } catch (error) {
      setMessage(
        error.message || "Something went wrong. Please try again."
      );
      setMessageType("error");
    } finally {
      setProfileLoading(false);
    }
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
      setPasswordMessage(
        "Your new password must be different from your current password."
      );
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
        `${API_URL}/profile/${encodeURIComponent(user.shareway_id)}/change-password`,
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
    placeholder,
    autoComplete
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
          autoComplete={autoComplete}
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
                readOnly
                disabled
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
            disabled={profileLoading}
          >
            {profileLoading ? "Saving..." : "Save changes →"}
          </button>

          {message && (
            <p className={`settings-password-message ${messageType}`}>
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
            <p>
              Keep your ShareWay account secure by updating your password.
            </p>
          </div>
        </div>

        <form
          onSubmit={handlePasswordChange}
          className="settings-password-form"
        >

          {passwordField(
            "Current password",
            currentPassword,
            setCurrentPassword,
            showCurrentPassword,
            setShowCurrentPassword,
            "Enter your current password",
            "current-password"
          )}

          {passwordField(
            "New password",
            newPassword,
            setNewPassword,
            showNewPassword,
            setShowNewPassword,
            "Enter your new password",
            "new-password"
          )}

          {passwordField(
            "Confirm new password",
            confirmPassword,
            setConfirmPassword,
            showConfirmPassword,
            setShowConfirmPassword,
            "Re-enter your new password",
            "new-password"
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
