
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Login.css";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const handleLogin = (e) => {
    e.preventDefault();

    console.log("Email:", email);
    console.log("Password:", password);

    // Backend authentication will be connected here.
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

            <button type="submit" className="login-button">
              Login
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
