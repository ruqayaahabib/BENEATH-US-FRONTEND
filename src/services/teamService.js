import api from './api'

// Create Team
async function createTeam(formData) {
    const response = await api.post('/teams', formData)
    return response.data
}

// Get All Teams
async function getAllTeams() {
    const response = await api.get('/teams')
    return response.data
}

// Get My Team
async function getMyTeam() {
    const response = await api.get('/teams/my-team')
    return response.data
}

// Get Team Details
async function getTeamDetails(teamId) {
    const response = await api.get(`/teams/${teamId}`)
    return response.data
}

// Update Team
async function updateTeam(teamId, formData) {
    const response = await api.put(`/teams/${teamId}`, formData)
    return response.data
}

// Delete Team
async function deleteTeam(teamId) {
    const response = await api.delete(`/teams/${teamId}`)
    return response.data
}

// Join Team
async function joinTeam(teamId) {
    const response = await api.post(`/teams/${teamId}/join`)
    return response.data
}

// Leave Team
async function leaveTeam(teamId) {
    const response = await api.post(`/teams/${teamId}/leave`)
    return response.data
}

export {
    createTeam,
    getAllTeams,
    getMyTeam,
    getTeamDetails,
    updateTeam,
    deleteTeam,
    joinTeam,
    leaveTeam
}
