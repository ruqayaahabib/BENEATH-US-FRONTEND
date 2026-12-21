import { useState, useEffect } from 'react'
import { Link } from 'react-router'
import { getMyTeam, updateTeam, deleteTeam, leaveTeam } from '../services/teamService'

import maleAvatar from '../assets/characters/male-avatar.png'
import femaleAvatar from '../assets/characters/female-avatar.png'

import '../styles/Dashboard.css'
import api from '../services/api'

function Dashboard({ user, progress }) {

  const [currentTeam, setCurrentTeam] = useState(null)
  const [loadingTeam, setLoadingTeam] = useState(true)
  const [teamError, setTeamError] = useState('')
  const [popup, setPopup] = useState(null)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [gameProgress, setGameProgress] = useState(null)

  const [formData, setFormData] = useState({
    name: '',
    description: ''
  })

  // Fetch Current Team

  useEffect(() => {

    async function fetchTeam() {
      try {
        setLoadingTeam(true)
        setTeamError('')

        const teamData = await getMyTeam()

        setCurrentTeam(teamData)

      } catch (err) {
        setCurrentTeam(null)

        if (err.response?.status !== 404) {
          setTeamError('Unable to load your team.')
          console.error('Error fetching team:', err)
        }

      } finally {
        setLoadingTeam(false)
      }
    }

    if (user) {
      fetchTeam()
    }

  }, [user])


  useEffect(() => {
    let cancelled = false

    setGameProgress(null)

    if (!user || !currentTeam?._id) return

    async function fetchProgress() {
      try {
        const response = await api.get('/teams/my-team/progress')

        if (!cancelled) {
          setGameProgress(response.data)
        }
      } catch (err) {
        console.error('Unable to load game progress:', err)
      }
    }

    fetchProgress()

    return () => {
      cancelled = true
    }

  }, [user, currentTeam?._id])

  if (!user) {
    return null
  }

  if (loadingTeam) {
    return (
      <div className="dashboard">
        <p className="dashboard-loading">
          Loading player profile...
        </p>
      </div>
    )
  }

  // Team Creator

  const isCreator = currentTeam &&
    String(currentTeam.createdBy?._id || currentTeam.createdBy) ===
    String(user._id)

  const characterImage = isCreator
    ? maleAvatar
    : femaleAvatar

  const memberSince = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric'
    })
    : null

  // Team Members

  const creator = currentTeam?.members.find(member =>
    String(member._id || member) ===
    String(currentTeam.createdBy?._id || currentTeam.createdBy)
  )

  const secondPlayer = currentTeam?.members.find(member =>
    String(member._id || member) !==
    String(currentTeam.createdBy?._id || currentTeam.createdBy)
  )

  // Popups

  function openPopup(type) {
    setError('')

    if (type === 'edit') {
      setFormData({
        name: currentTeam.name,
        description: currentTeam.description || ''
      })
    }

    setPopup(type)
  }

  function closePopup() {
    setPopup(null)
    setError('')
  }

  function handleChange(event) {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value
    })
  }

  // Edit Team

  async function handleEdit(event) {
    event.preventDefault()

    if (!isCreator) return

    try {
      setSubmitting(true)
      setError('')

      await updateTeam(
        currentTeam._id,
        formData
      )

      const updatedTeam = await getMyTeam()

      setCurrentTeam(updatedTeam)

      closePopup()

    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to update team.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  // Delete Team

  async function handleDelete() {

    if (!isCreator) return

    try {
      setSubmitting(true)
      setError('')

      await deleteTeam(currentTeam._id)

      setCurrentTeam(null)
      closePopup()

    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to delete team.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  // Leave Team

  async function handleLeave() {

    if (!currentTeam || isCreator) return

    try {
      setSubmitting(true)
      setError('')

      await leaveTeam(currentTeam._id)

      setCurrentTeam(null)
      closePopup()

    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to leave team.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="dashboard">

      <Link to="/" className="dashboard-back">
        ← Main Menu
      </Link>

      <div className="dashboard-container">

        <h1 className="dashboard-title">
          PLAYER PROFILE
        </h1>

        {/* Player Account */}

        <div className="dashboard-panel player-account">

          {currentTeam && (
            <div className="player-avatar">
              <img
                src={characterImage}
                alt="Player avatar"
              />
            </div>
          )}

          <div className="player-info">

            <h2>{user.username}</h2>

            <p>PLAYER ACCOUNT</p>

            {memberSince && (
              <p>Member since {memberSince}</p>
            )}

          </div>

        </div>

        {/* My Team */}

        <div className="dashboard-panel">

          <h2 className="dashboard-section-title">
            MY TEAM
          </h2>

          {teamError ? (

            <p className="dashboard-popup-error">
              {teamError}
            </p>

          ) : currentTeam ? (

            <div className="dashboard-team">

              {/* Team Details */}

              <div className="team-details">

                <div className="team-info">
                  <h3>{currentTeam.name}</h3>
                </div>

                <span className="dashboard-team-count">
                  {currentTeam.members.length}/2 Players
                </span>

              </div>

              {/* Team Members */}

              <div className="dashboard-members">

                {/* Player 1 */}

                <div className="dashboard-member">

                  <div className="team-member-avatar">
                    <img
                      src={maleAvatar}
                      alt="Player 1"
                    />
                  </div>

                  <div className="team-member-info">

                    <h3>
                      {creator?.username ||
                        currentTeam.createdBy?.username ||
                        'Player 1'}
                    </h3>

                    <p>TEAM LEADER</p>

                    <span>Player 01</span>

                  </div>

                </div>

                {/* Player 2 */}

                <div className="dashboard-member">

                  {secondPlayer ? (

                    <>
                      <div className="team-member-avatar">
                        <img
                          src={femaleAvatar}
                          alt="Player 2"
                        />
                      </div>

                      <div className="team-member-info">

                        <h3>
                          {secondPlayer.username || 'Player 2'}
                        </h3>

                        <p>TEAM MEMBER</p>

                        <span>Player 02</span>

                      </div>
                    </>

                  ) : (

                    <>
                      <div className="empty-player-avatar">
                        ?
                      </div>

                      <div className="team-member-info">

                        <h3>EMPTY SLOT</h3>

                        <span>Player 02</span>

                      </div>
                    </>

                  )}

                </div>

              </div>

              {/* Waiting Message */}

              {currentTeam.members.length < 2 && (
                <p className="dashboard-waiting">
                  Waiting for another player...
                </p>
              )}

              {/* Team Management */}

              <div className="dashboard-actions">

                {isCreator ? (

                  <>
                    <button
                      type="button"
                      className="dashboard-btn"
                      onClick={() => openPopup('edit')}
                    >
                      Edit Team
                    </button>

                    <button
                      type="button"
                      className="dashboard-btn dashboard-danger-btn"
                      onClick={() => openPopup('delete')}
                    >
                      Delete Team
                    </button>
                  </>

                ) : (

                  <button
                    type="button"
                    className="dashboard-btn dashboard-danger-btn"
                    onClick={() => openPopup('leave')}
                  >
                    Leave Team
                  </button>

                )}

              </div>

            </div>

          ) : (

            <div className="dashboard-empty">

              <h3>FIND YOUR PARTNER</h3>

              <p>
                You cannot escape alone.
                Create or join a team to begin.
              </p>

              <div className="dashboard-actions">

                <Link
                  to="/create-team"
                  className="dashboard-btn"
                >
                  Create Game
                </Link>

                <Link
                  to="/teams"
                  className="dashboard-btn"
                >
                  Join Game
                </Link>

              </div>

            </div>

          )}

        </div>

        {/* Game Progress */}

        <div className="dashboard-panel">

          <h2 className="dashboard-section-title">
            GAME PROGRESS
          </h2>

          <div className="progress-stats">

            <div className="progress-stat">
              <span className="stat-number">
                {gameProgress ? `${gameProgress.roomsCleared}/${gameProgress.totalRooms}` : '--'}
              </span>

              <span>Rooms Cleared</span>
            </div>

            <div className="progress-stat">
              <span className="stat-number">
                {gameProgress?.currentLevel
                  ? String(gameProgress.currentLevel).padStart(2, '0')
                  : '--'}
              </span>

              <span>Current Level</span>
            </div>

            <div className="progress-stat">
              <span className="stat-number">
                {gameProgress?.escapes ?? '--'}
              </span>

              <span>Escapes</span>
            </div>

          </div>

        </div>

      </div>

      {/* Team Popups */}

      {popup && (

        <div className="dashboard-popup-overlay">

          <div className="dashboard-popup">

            <button
              type="button"
              className="dashboard-popup-close"
              onClick={closePopup}
              disabled={submitting}
              aria-label="Close"
            >
              ×
            </button>

            <h2 className="dashboard-popup-title">

              {popup === 'edit' && 'EDIT TEAM'}
              {popup === 'delete' && 'DELETE TEAM'}
              {popup === 'leave' && 'LEAVE TEAM'}

            </h2>

            {error && (
              <p className="dashboard-popup-error">
                {error}
              </p>
            )}

            {/* Edit Team */}

            {popup === 'edit' && isCreator && (

              <form
                className="dashboard-popup-form"
                onSubmit={handleEdit}
              >

                <label htmlFor="edit-name">
                  Team Name
                </label>

                <input
                  id="edit-name"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />

                <label htmlFor="edit-description">
                  Description
                </label>

                <textarea
                  id="edit-description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows={4}
                />

                <div className="dashboard-actions">

                  <button
                    type="button"
                    className="dashboard-btn"
                    onClick={closePopup}
                    disabled={submitting}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="dashboard-btn"
                    disabled={
                      submitting ||
                      !formData.name.trim()
                    }
                  >
                    {submitting ? 'Saving...' : 'Save Changes'}
                  </button>

                </div>

              </form>

            )}

            {/* Delete Team */}

            {popup === 'delete' && isCreator && (

              <>
                <p className="dashboard-popup-message">
                  Are you sure you want to delete this team?
                  This action cannot be undone.
                </p>

                <div className="dashboard-actions">

                  <button
                    type="button"
                    className="dashboard-btn"
                    onClick={closePopup}
                    disabled={submitting}
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    className="dashboard-btn dashboard-danger-btn"
                    onClick={handleDelete}
                    disabled={submitting}
                  >
                    {submitting ? 'Deleting...' : 'Delete Team'}
                  </button>

                </div>
              </>

            )}

            {/* Leave Team */}

            {popup === 'leave' && !isCreator && (

              <>
                <p className="dashboard-popup-message">
                  Are you sure you want to leave this team?
                </p>

                <div className="dashboard-actions">

                  <button
                    type="button"
                    className="dashboard-btn"
                    onClick={closePopup}
                    disabled={submitting}
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    className="dashboard-btn dashboard-danger-btn"
                    onClick={handleLeave}
                    disabled={submitting}
                  >
                    {submitting ? 'Leaving...' : 'Leave Team'}
                  </button>

                </div>
              </>

            )}

          </div>

        </div>

      )}

    </div>
  )
}

export default Dashboard