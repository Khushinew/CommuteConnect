
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Login.css";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await fetch("http://127.0.0.1:8000/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password: password,
        }),
      });

      const data = await response.json();
      console.log("LOGIN USER DATA:", data.user);
      
      if (!response.ok) {
        setError(data.detail || "Invalid email or password");
        return;
      }

      if (data.user.role === "passenger") {
        navigate("/passenger-dashboard", {
          state: { user: data.user },
        });
      } else if (data.user.role === "driver") {
        navigate("/driver-dashboard", {
          state: { user: data.user },
        });
      } else {
        setError("Invalid user role");
      }

    } catch {
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">

      <div className="mobile-brand">
        <div className="brand-icon">SW</div>
        <span>ShareWay</span>
      </div>

      <div className="login-container">

        <div className="login-card">

          <div className="login-icon">
            SW
          </div>

          <div className="login-heading">
            <span className="eyebrow">WELCOME TO SHAREWAY</span>
            <h2>Welcome Back!</h2>
            <p>Login to continue your journey.</p>
          </div>

          <form onSubmit={handleLogin}>

            <div className="login-fields">

              <div className="login-field">
                <label>Email Address</label>
                <input
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="login-field">
                <label>Password</label>
                <input
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

            </div>

            {error && (
              <p style={{ color: "red", marginTop: "12px" }}>
                {error}
              </p>
            )}

            <button
              type="submit"
              className="login-button"
              disabled={loading}
            >
              {loading ? "Logging in..." : "Login"}
              <span>→</span>
            </button>

          </form>

          <div className="login-bottom">
            Don't have an account?{" "}
            <a
              href="/register"
              onClick={(e) => {
                e.preventDefault();
                navigate("/register");
              }}
            >
              Create Account
            </a>
          </div>

        </div>

      </div>

    </div>
  );
}

export default Login;
