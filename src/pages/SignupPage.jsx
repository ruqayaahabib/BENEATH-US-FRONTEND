
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { signUp } from "../services/authService";
import "../styles/Auth.css";

function Signup() {
  const navigate = useNavigate();
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    username: "",
    password: "",
    passwordConf: "",
  });

  const [submitting, setSubmitting] = useState(false);

  const { username, password, passwordConf } = formData;

  function handleChange(event) {
    setError("");
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();

    try {
      setSubmitting(true);
      await signUp(formData);
      navigate("/sign-in");
    } catch (err) {
      setError(err.response?.data?.message || "Sign up failed.");
      setSubmitting(false);
    }
  }

  function isFormInvalid() {
    return !(username && password && password === passwordConf);
  }

  return (
    <main className="auth-page">

      <Link to="/" className="auth-back">
        ← Main Menu
      </Link>

      <div className="auth-panel">

        <h1 className="auth-title">SIGN UP</h1>

        {error && (
          <p className="auth-error">{error}</p>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>

          <div className="auth-field">
            <label htmlFor="username">Username</label>

            <input
              type="text"
              id="username"
              value={username}
              name="username"
              onChange={handleChange}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="password">Password</label>

            <input
              type="password"
              id="password"
              value={password}
              name="password"
              onChange={handleChange}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="confirm">Confirm Password</label>

            <input
              type="password"
              id="confirm"
              value={passwordConf}
              name="passwordConf"
              onChange={handleChange}
              required
            />
          </div>

          <button
            type="submit"
            className="auth-btn"
            disabled={isFormInvalid() || submitting}
          >
            {submitting ? "Signing up..." : "Sign Up"}
          </button>

        </form>

        <div className="auth-footer">
          <span>Already have an account?</span>

          <Link to="/sign-in">Sign In</Link>
        </div>

      </div>

    </main>
  );
}

export default Signup;
