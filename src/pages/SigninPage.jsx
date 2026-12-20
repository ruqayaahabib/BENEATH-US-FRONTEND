
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { signIn } from '../services/authService';
import '../styles/Auth.css';

const SignInForm = ({ setUser }) => {
  const navigate = useNavigate();

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    username: '',
    password: '',
  });

  function handleChange(event) {
    setError('');
    setFormData({
      ...formData,
      [event.target.name]: event.target.value
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();

    try {
      setSubmitting(true);

      const signedInUser = await signIn(formData);

      setUser(signedInUser);
      navigate('/');

    } catch (err) {
      setError(
        err?.response?.data?.message ||
        'Unable to sign in. Please try again.'
      );

      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">

      <Link to="/" className="auth-back">
        ← Main Menu
      </Link>

      <div className="auth-panel">

        <h1 className="auth-title">SIGN IN</h1>

        {error && (
          <p className="auth-error">{error}</p>
        )}

        <form
          className="auth-form"
          autoComplete="off"
          onSubmit={handleSubmit}
        >

          <div className="auth-field">

            <label htmlFor="username">Username</label>

            <input
              type="text"
              id="username"
              name="username"
              value={formData.username}
              onChange={handleChange}
              required
            />

          </div>

          <div className="auth-field">

            <label htmlFor="password">Password</label>

            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
            />

          </div>

          <button
            type="submit"
            className="auth-btn"
            disabled={
              !formData.username ||
              !formData.password ||
              submitting
            }
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>

        </form>

        <div className="auth-footer">

          <span>Don't have an account?</span>

          <Link to="/sign-up">Sign Up</Link>

        </div>

      </div>

    </main>
  );
};

export default SignInForm;
