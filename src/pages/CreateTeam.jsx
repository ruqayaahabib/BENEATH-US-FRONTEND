
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { createTeam } from "../services/teamService";
import "../styles/CreateTeam.css";

function CreateTeam() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        name: "",
        description: ""
    });

    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    function handleChange(event) {
        setFormData({
            ...formData,
            [event.target.name]: event.target.value
        });

        setError("");
    }

    async function handleSubmit(event) {
        event.preventDefault();

        try {
            setSubmitting(true);
            setError("");

            await createTeam(formData);

            navigate("/dashboard");

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to create team."
            );
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <main className="create-team-page">

            <Link to="/" className="create-team-back">
                ← Main Menu
            </Link>

            <div className="create-team-panel">

                <header className="create-team-header">
                    <h1>CREATE GAME</h1>
                    <p>Your escape begins here.</p>
                </header>

                {error && (
                    <p className="create-team-error">
                        {error}
                    </p>
                )}

                <form
                    className="create-team-form"
                    onSubmit={handleSubmit}
                >

                    <div className="create-team-field">

                        <label htmlFor="name">
                            Team Name
                        </label>

                        <input
                            type="text"
                            id="name"
                            name="name"
                            placeholder="Enter team name..."
                            value={formData.name}
                            onChange={handleChange}
                            required
                        />

                    </div>

                    <div className="create-team-field">

                        <label htmlFor="description">
                            Description
                        </label>

                        <textarea
                            id="description"
                            name="description"
                            placeholder="Describe your team..."
                            value={formData.description}
                            onChange={handleChange}
                            rows={4}
                        />

                    </div>

                    <div className="create-team-capacity">
                        <span>Team Capacity</span>
                        <span>2 Players</span>
                    </div>

                    <button
                        type="submit"
                        className="create-team-submit"
                        disabled={
                            submitting ||
                            !formData.name.trim()
                        }
                    >
                        {submitting
                            ? "CREATING..."
                            : "CREATE GAME"}
                    </button>

                </form>

                <div className="create-team-footer">

                    <p>Looking for an existing team?</p>

                    <Link to="/teams">
                        Join Team
                    </Link>

                </div>

            </div>

        </main>
    );
}

export default CreateTeam;
