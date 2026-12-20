
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router";
import { getAllTeams, joinTeam } from "../services/teamService";
import "../styles/AllTeams.css";

function AllTeams({ user }) {
    const navigate = useNavigate();

    const [teams, setTeams] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [joining, setJoining] = useState(false);

    async function fetchTeams() {
        try {
            setLoading(true);
            setError("");

            const data = await getAllTeams();
            setTeams(data);
        } catch (err) {
            setError("Unable to load teams.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchTeams();
    }, []);

    function isMyTeam(team) {
        return team.members.some(member =>
            (member._id || member) === user?._id
        );
    }

    const hasTeam = teams.some(team => isMyTeam(team));

    async function handleJoin(teamId) {
        try {
            setJoining(true);
            setError("");

            await joinTeam(teamId);

            navigate("/dashboard");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to join team."
            );
        } finally {
            setJoining(false);
        }
    }

    const filteredTeams = teams
        .filter(team =>
            team.name.toLowerCase().includes(search.toLowerCase())
        )
        .sort((a, b) => a.members.length - b.members.length);

    return (
        <main className="all-teams-page">

            <Link to="/" className="teams-back">
                ← Main Menu
            </Link>

            <div className="teams-container">

                <header className="teams-header">
                    <h1>JOIN GAME</h1>
                    <p>Find your partner. Escape together.</p>
                </header>

                <div className="teams-toolbar">

                    <input
                        type="text"
                        className="teams-search"
                        placeholder="Search teams..."
                        value={search}
                        onChange={(event) =>
                            setSearch(event.target.value)
                        }
                    />

                    <Link
                        to="/create-team"
                        className="teams-new-btn"
                    >
                        + Create Game
                    </Link>

                </div>

                <div className="teams-list-header">
                    <h2>ALL TEAMS</h2>

                    <span>
                        {filteredTeams.length}{" "}
                        {filteredTeams.length === 1 ? "Team" : "Teams"}
                    </span>
                </div>

                {error && (
                    <p className="teams-error">{error}</p>
                )}

                <div className="teams-list">

                    {loading ? (
                        <p className="teams-empty">
                            Loading teams...
                        </p>
                    ) : filteredTeams.length === 0 ? (
                        <p className="teams-empty">
                            No teams found.
                        </p>
                    ) : (
                        filteredTeams.map(team => {

                            const isFull = team.members.length >= 2;
                            const myTeam = isMyTeam(team);

                            return (
                                <div
                                    className="team-row"
                                    key={team._id}
                                >

                                    <div className="team-info">

                                        <h3>{team.name}</h3>

                                        <p>
                                            {team.description ||
                                                "No description."}
                                        </p>

                                        <span className="team-owner">
                                            Created by:{" "}
                                            {team.createdBy?.username ||
                                                "Unknown"}
                                        </span>

                                    </div>

                                    <div className="team-capacity">

                                        <span className="team-count">
                                            {team.members.length}/2
                                        </span>

                                        <span
                                            className={`team-status ${
                                                isFull
                                                    ? "team-full"
                                                    : "team-waiting"
                                            }`}
                                        >
                                            {isFull ? "Full" : "Waiting"}
                                        </span>

                                    </div>

                                    <button
                                        className="team-join-btn"
                                        disabled={
                                            !user ||
                                            isFull ||
                                            hasTeam ||
                                            joining
                                        }
                                        onClick={() =>
                                            handleJoin(team._id)
                                        }
                                    >
                                        {myTeam
                                            ? "MY TEAM"
                                            : isFull
                                                ? "FULL"
                                                : "JOIN"}
                                    </button>

                                </div>
                            );
                        })
                    )}

                </div>

            </div>

        </main>
    );
}

export default AllTeams;
