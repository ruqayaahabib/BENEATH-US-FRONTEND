import { Link } from 'react-router'
import '../styles/Navbar.css'
import { useLocation } from "react-router";

function Navbar({ user, handleLogout }) {
  const location = useLocation();

  if (location.pathname === "/sign-in" || location.pathname === "/sign-up" || location.pathname === "/game") {
    return null;
}
  return (
    <nav className="navbar">
      {user ? (
        <>
          <Link to="/dashboard" className="nav-username">
            {user.username}
          </Link>

          <button className="nav-btn" onClick={handleLogout}>
            Sign Out
          </button>
        </>
      ) : (
        <>
          <Link to="/sign-in" className="nav-btn">
            Sign In
          </Link>

          <Link to="/sign-up" className="nav-btn">
            Sign Up
          </Link>
        </>
      )}
    </nav>
  )
}

export default Navbar