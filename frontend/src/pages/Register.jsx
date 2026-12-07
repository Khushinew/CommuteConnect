
import { useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = "http://127.0.0.1:8000/api/register";

const initialForm = {
  role: "passenger",
  fullName: "",
  email: "",
  mobile: "",
  vehicleType: "",
  vehicleNumber: "",
  capacity: "",
  password: "",
  confirmPassword: "",
};

function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const isDriver = form.role === "driver";

  const steps = [
    { key: "role", label: "Choose your role" },
    { key: "fullName", label: "Full name" },
    { key: "email", label: "Email address" },
    { key: "mobile", label: "Mobile number" },
    ...(isDriver
      ? [
          { key: "vehicleType", label: "Vehicle type" },
          { key: "vehicleNumber", label: "Vehicle registration" },
          { key: "capacity", label: "Passenger capacity" },
        ]
      : []),
    { key: "password", label: "Password" },
    { key: "confirmPassword", label: "Confirm password" },
  ];

  const updateField = (key, value) => {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));

    setMessage("");
  };

  const validateField = (key) => {
    const value = form[key]?.trim() || "";

    if (key === "role") return true;

    if (!value) return false;

    if (key === "email") {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    }

    if (key === "mobile") {
      return /^[6-9]\d{9}$/.test(value);
    }

    if (key === "password") {
      return form.password.length >= 8;
    }

    if (key === "confirmPassword") {
      return form.password === form.confirmPassword;
    }

    if (key === "capacity") {
      return Number(value) >= 1 && Number(value) <= 20;
    }

    if (key === "vehicleNumber") {
      return value.length >= 4;
    }

    return true;
  };

  const completeStep = (key) => {
    const index = steps.findIndex(
      (step) => step.key === key
    );

    if (validateField(key)) {
      setProgress((current) =>
        Math.max(current, index + 1)
      );
    }
  };

  const handleRole = (role) => {
    setForm((prev) => ({
      ...prev,
      role,
    }));

    setProgress(1);
    setMessage("");
  };

  // Registration API integration
  const handleSubmit = async (e) => {
    e.preventDefault();

    const invalidStep = steps.find(
      (step) => !validateField(step.key)
    );

    if (invalidStep) {
      setMessage(`Please check: ${invalidStep.label}`);
      return;
    }

    setLoading(true);
    setMessage("");

    const registrationData = {
      full_name: form.fullName.trim(),
      email: form.email.trim().toLowerCase(),
      mobile: form.mobile.trim(),
      password: form.password,
      role: form.role,

      vehicle_type: isDriver
        ? form.vehicleType
        : null,

      vehicle_number: isDriver
        ? form.vehicleNumber.trim().toUpperCase()
        : null,

      passenger_capacity: isDriver
        ? Number(form.capacity)
        : null,
    };

    try {
      const response = await fetch(API_URL, {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify(registrationData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof result.detail === "string"
            ? result.detail
            : "Registration failed. Please check your details."
        );
      }

      // Registration successful
      setProgress(steps.length);

      // Redirect to Login
      navigate("/login", {
        state: {
          registered: true,
        },
      });

    } catch (error) {
      setMessage(
        error.message || "Unable to connect to the server."
      );

    } finally {
      setLoading(false);
    }
  };

  // Reusable input component
  const renderInput = (
    key,
    label,
    placeholder,
    type = "text",
    extra = {}
  ) => (
    <div className="field-card" key={key}>
      <label htmlFor={key}>{label}</label>

      <input
        id={key}
        type={type}
        placeholder={placeholder}
        value={form[key]}
        onChange={(e) =>
          updateField(key, e.target.value)
        }
        onBlur={() => completeStep(key)}
        required
        {...extra}
      />

      {key === "password" && (
        <button
          type="button"
          className="password-toggle"
          onClick={() =>
            setShowPassword(!showPassword)
          }
        >
          {showPassword ? "Hide" : "Show"}
        </button>
      )}

      {key === "confirmPassword" &&
        form.confirmPassword &&
        form.password !== form.confirmPassword && (
          <small className="field-error">
            Passwords do not match.
          </small>
        )}
    </div>
  );

  return (
    <div className="register-page">

      {/* Mobile Brand */}
      <header className="mobile-brand">
        <span className="brand-icon">↗</span>
        ShareWay
      </header>

      <main className="register-container">

        {/* Left Journey Panel */}
        <section className="journey-panel">

          <div className="brand">
            <span className="brand-icon">↗</span>
            ShareWay
          </div>

          <div className="journey-heading">
            <span className="eyebrow">
              YOUR JOURNEY STARTS HERE
            </span>

            <h1>
              One route.
              <br />
              <span>Shared journey.</span>
            </h1>

            <p>
              Create your account and travel smarter with
              people going in the same direction.
            </p>
          </div>

          <div className="journey-progress">

            <div className="progress-label">
              <span>YOUR JOURNEY</span>

              <strong>
                {Math.min(
                  Math.round(
                    (progress / steps.length) * 100
                  ),
                  100
                )}%
              </strong>
            </div>

            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{
                  width: `${Math.min(
                    (progress / steps.length) * 100,
                    100
                  )}%`,
                }}
              />
            </div>

          </div>

          <div className="journey-note">
            <span>🚗</span>

            <div>
              <strong>
                Every journey begins with one step.
              </strong>

              <p>
                Complete your details to move forward.
              </p>
            </div>
          </div>

          <div className="journey-footer">
            <span>Smart route matching</span>
            <span>Fair distance-based fares</span>
            <span>Shared journeys</span>
          </div>

        </section>

        {/* Right Registration Form */}
        <section className="form-panel">

          <div className="form-heading">
            <span className="eyebrow">
              LET'S GET YOU STARTED
            </span>

            <h2>Create your account</h2>

            <p>
              Follow the road and complete your registration.
            </p>
          </div>

          <form onSubmit={handleSubmit}>

            <div
              className="form-journey"
              style={{
                "--progress": progress,
              }}
            >

              <div className="road-track">

                <div className="road-line" />

                {/* Moving Car */}
                <div
                  className="moving-car"
                  style={{
                    top: `calc(var(--progress) * 112px)`,
                  }}
                >
                  🚗
                </div>

                {/* Road Stops */}
                {steps.map((step, index) => (
                  <div
                    className={`road-stop ${
                      index < progress ? "completed" : ""
                    } ${
                      index === progress ? "active" : ""
                    }`}
                    style={{
                      top: `${index * 112 + 13}px`,
                    }}
                    key={step.key}
                  >
                    <span />
                  </div>
                ))}

              </div>

              {/* Form Fields */}
              <div className="form-fields">

                {/* Role Selection */}
                <div className="field-card role-card">

                  <label>
                    How would you like to use ShareWay?
                  </label>

                  <div className="role-options">

                    <button
                      type="button"
                      className={
                        form.role === "passenger"
                          ? "selected"
                          : ""
                      }
                      onClick={() =>
                        handleRole("passenger")
                      }
                    >
                      <span>🧑</span>
                      <strong>Passenger</strong>
                      <small>Find a shared ride</small>
                    </button>

                    <button
                      type="button"
                      className={
                        form.role === "driver"
                          ? "selected"
                          : ""
                      }
                      onClick={() =>
                        handleRole("driver")
                      }
                    >
                      <span>🚕</span>
                      <strong>Driver</strong>
                      <small>Share your journey</small>
                    </button>

                  </div>
                </div>

                {/* Personal Details */}
                {renderInput(
                  "fullName",
                  "Full name",
                  "Enter your full name",
                  "text",
                  {
                    autoComplete: "name",
                    minLength: 2,
                  }
                )}

                {renderInput(
                  "email",
                  "Email address",
                  "you@example.com",
                  "email",
                  {
                    autoComplete: "email",
                  }
                )}

                {renderInput(
                  "mobile",
                  "Mobile number",
                  "10-digit mobile number",
                  "tel",
                  {
                    maxLength: 10,
                    inputMode: "numeric",
                    pattern: "[6-9][0-9]{9}",
                  }
                )}

                {/* Driver Details */}
                {isDriver && (
                  <>
                    <div className="section-label">
                      <span>DRIVER DETAILS</span>
                    </div>

                    <div className="field-card">
                      <label htmlFor="vehicleType">
                        Vehicle type
                      </label>

                      <select
                        id="vehicleType"
                        value={form.vehicleType}
                        onChange={(e) =>
                          updateField(
                            "vehicleType",
                            e.target.value
                          )
                        }
                        onBlur={() =>
                          completeStep("vehicleType")
                        }
                        required
                      >
                        <option value="">
                          Select vehicle type
                        </option>

                        <option value="Auto Rickshaw">
                          Auto Rickshaw
                        </option>

                        <option value="Car">
                          Car
                        </option>

                        <option value="Taxi">
                          Taxi
                        </option>

                      </select>
                    </div>

                    {renderInput(
                      "vehicleNumber",
                      "Vehicle registration number",
                      "e.g. GJ06AB1234",
                      "text"
                    )}

                    {renderInput(
                      "capacity",
                      "Passenger capacity",
                      "Available passenger seats",
                      "number",
                      {
                        min: 1,
                        max: 20,
                      }
                    )}

                  </>
                )}

                {/* Account Security */}
                <div className="section-label">
                  <span>ACCOUNT SECURITY</span>
                </div>

                {renderInput(
                  "password",
                  "Password",
                  "Create a password (min. 8 characters)",
                  showPassword ? "text" : "password",
                  {
                    autoComplete: "new-password",
                    minLength: 8,
                  }
                )}

                {renderInput(
                  "confirmPassword",
                  "Confirm password",
                  "Enter your password again",
                  showPassword ? "text" : "password",
                  {
                    autoComplete: "new-password",
                  }
                )}

              </div>
            </div>

            {/* Error Message */}
            {message && (
              <div
                className="error-message"
                role="alert"
              >
                {message}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              className="submit-button"
              disabled={loading}
            >
              {loading
                ? "Creating account..."
                : "Complete registration"}

              {!loading && <span> →</span>}
            </button>

            <p className="form-bottom">
              By continuing, you agree to use ShareWay responsibly.
            </p>

          </form>
        </section>

      </main>
    </div>
  );
}

export default Register;
