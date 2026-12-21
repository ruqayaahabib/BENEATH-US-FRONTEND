import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router";import Navbar from "./components/Navbar";
import SignupPage from "./pages/SignupPage";
import Homepage from "./pages/Homepage";
import SignInPage from "./pages/SigninPage";
import Dashboard from "./pages/Dashboard";
import { logout } from "./services/authService";
import GamePage from "./pages/GamePage";
import AllTeams from "./pages/AllTeams";
import CreateTeam from "./pages/CreateTeam";
import AudioSystem from "./systems/AudioSystem";

function App() {
  function  getUserFromToken (){
    const location = useLocation();

useEffect(() => {
    if (location.pathname === "/game") {
        AudioSystem.stopMenuMusic();
        return;
    }

    AudioSystem.playMenuMusic();

    function handleInteraction() {
        AudioSystem.playMenuMusic();
    }

    function handleClick(event) {
        if (event.target.closest("button, a")) {
            AudioSystem.playButtonClick();
        }
    }

    document.addEventListener("pointerdown", handleInteraction);
    document.addEventListener("keydown", handleInteraction);
    document.addEventListener("click", handleClick, true);

    return () => {
        document.removeEventListener("pointerdown", handleInteraction);
        document.removeEventListener("keydown", handleInteraction);
        document.removeEventListener("click", handleClick, true);
    };
}, [location.pathname]);
    const token = localStorage.getItem("token");

    if (!token) return null;

    return JSON.parse(atob(token.split(".")[1]));
  };


  const [user, setUser] = useState(getUserFromToken());

  function handleLogout() {
    logout();
    setUser(null);
  }

  return (
    <div>
      <Navbar user={user} handleLogout={handleLogout} />
      <Routes>
        <Route path="/" element={<Homepage user={user} />} />
        <Route path="/sign-up" element={<SignupPage />} />
        <Route path="/sign-in" element={<SignInPage setUser={setUser} />} />
        <Route
          path="/dashboard"
          element={user ? <Dashboard user={user} /> : <Navigate to="/sign-in" />}
        />
         <Route
          path="/game"
          element={user ? <GamePage user={user} /> : <Navigate to="/sign-in" />}
        />
        <Route path="/teams" element={ user ? <AllTeams user={user} /> : <Navigate to="/sign-in" /> } />
<Route
    path="/create-team"
    element={ user ? <CreateTeam /> : <Navigate to="/sign-in" />}/>
      </Routes>
    </div>
  );
}

export default App;
