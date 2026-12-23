<p align="center">
  <img src="./public/assets/beneath-us-header.gif" width="100%" alt="BENEATH US">
</p>

<img src="./public/assets/headers/overview.svg" width="100%" alt="Overview">

BENEATH US is a two-player online cooperative horror escape room game set inside a mysterious underground facility.

Players must form a team, explore different rooms, solve interconnected puzzles, communicate with each other, and survive timed challenges to escape the facility.

The game combines psychological horror, puzzle-solving, exploration, and real-time multiplayer interaction across four unique levels.

Players can register an account, create or join a team, access their player dashboard, and begin or continue their escape journey together.

<img src="./public/assets/headers/live-application.svg" width="100%" alt="Live Application">

- **Frontend:** Coming soon
- **Backend API:** Coming soon
- **Backend Repository:** https://github.com/ruqayaahabib/BENEATH-US-BACKEND

<img src="./public/assets/headers/screenshots.svg" width="100%" alt="Screenshots">

### Home Page

<img src="./public/assets/screenshots/home.png" width="100%" alt="Home Page">

### Player Dashboard

<img src="./public/assets/screenshots/dashboard.png" width="100%" alt="Player Dashboard">

- React
- JavaScript
- Phaser
- Socket.IO Client
- HTML5
- CSS3
- Tiled Map Editor

<img src="./public/assets/headers/features.svg" width="100%" alt="Features">

### Authentication

- User registration, login, and logout.
- JWT-based authentication.
- Protected application routes.
- Persistent authentication using local storage.

### Team Management

- Create and join teams.
- Browse available teams.
- Search for teams.
- Maximum capacity of two players per team.
- Edit and delete teams as the team creator.
- Leave a team as a team member.

### Player Dashboard

- View player and team information.
- Manage team membership.
- View game progress and escape statistics.
- Access the multiplayer waiting lobby.
- Start a new game or continue an existing game.

### Multiplayer Gameplay

- Two-player online cooperative gameplay.
- Real-time player movement synchronization.
- Automatic player role assignment.
- Real-time team chat.
- Cooperative puzzle-solving.
- Shared countdown timers.
- Synchronized game progression.
- Persistent game progress.
- Multiplayer pause and resume functionality.
- Retry mechanisms for failed challenges.

### Game Levels

| Level | Name | Description |
| --- | --- | --- |
| Level 1 | Graveyard | Explore a mysterious graveyard and uncover hidden clues to unlock the exit. |
| Level 2 | Laboratory | Investigate an abandoned laboratory, analyze chemical samples, and solve scientific puzzles. |
| Level 3 | Blood Trial | Face cooperative survival challenges that require communication and difficult decisions. |
| Final Level | Maze | Navigate a dangerous maze, collect keys, avoid threats, and work together to escape. |

### Game Controls

| Control | Action |
| --- | --- |
| Z | Inspect and interact with supported objects |
| ESC | Open or close the pause menu |

### User Experience

- Horror-themed main menu and interface.
- Custom pixel-art environments.
- Interactive dialogue and puzzle interfaces.
- Background music and sound effects.
- Adjustable music and sound effect volume.
- Fullscreen mode.
- How to Play instructions.
- Game Over and retry screens.

<img src="./public/assets/headers/project-structure.svg" width="100%" alt="Project Structure">

```
BENEATH-US-FRONTEND/
├── assets/
│   ├── headers/
│   ├── screenshots/
│   └── beneath-us-header.gif
├── public/
│   └── assets/
├── src/
│   ├── assets/
│   ├── components/
│   ├── pages/
│   │   ├── AllTeams.jsx
│   │   ├── CreateTeam.jsx
│   │   ├── Dashboard.jsx
│   │   ├── GamePage.jsx
│   │   ├── Homepage.jsx
│   │   ├── SigninPage.jsx
│   │   └── SignupPage.jsx
│   ├── scenes/
│   │   ├── GameScene.js
│   │   ├── Hallway01Scene.js
│   │   ├── LaboratoryScene.js
│   │   ├── Hallway02Scene.js
│   │   ├── BloodRoomAScene.js
│   │   ├── BloodRoomBScene.js
│   │   ├── Hallway03Scene.js
│   │   ├── MazeScene.js
│   │   └── GameOverScene.js
│   ├── services/
│   │   ├── api.js
│   │   ├── authService.js
│   │   ├── socket.js
│   │   └── teamService.js
│   ├── styles/
│   ├── systems/
│   ├── App.css
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
└── README.md
```

### Folder Responsibilities

| Folder / File | Purpose |
| --- | --- |
| `assets/` | README banner, section headers, and screenshots |
| `public/assets/` | Game maps, sprites, audio, and other game assets |
| `src/assets/` | Frontend assets |
| `src/components/` | Reusable UI components and game overlays |
| `src/pages/` | Application pages |
| `src/scenes/` | Phaser game levels, hallways, and game over scenes |
| `src/services/` | API requests, authentication, team services, and Socket.IO connection |
| `src/styles/` | Application and component styling |
| `src/systems/` | Multiplayer, puzzles, timers, audio, dialogue, and gameplay mechanics |
| `App.jsx` | Application routes and authentication state |
| `main.jsx` | React application entry point |

<img src="./public/assets/headers/getting-started.svg" width="100%" alt="Getting Started">

### Prerequisites

Install the following before running the project:

- Node.js
- npm

The backend API must be running before starting the frontend application.

Backend repository:

https://github.com/ruqayaahabib/BENEATH-US-BACKEND

Follow the backend installation instructions before continuing.

<img src="./public/assets/headers/installation.svg" width="100%" alt="Installation">

### 1. Clone the repository

```bash
git clone https://github.com/ruqayaahabib/BENEATH-US-FRONTEND.git
cd BENEATH-US-FRONTEND
```

### 2. Install dependencies

```bash
npm install
```

### 3. Create the environment file

Create `.env` in the root directory:

```env
VITE_BACK_END_SERVER_URL=http://localhost:3000
```

### 4. Start the development server

```bash
npm run dev
```

Go to:

```
http://localhost:5173
```

<img src="./public/assets/headers/application-routes.svg" width="100%" alt="Application Routes">

| Route | Page | Access |
| --- | --- | --- |
| `/` | Home Page | Public |
| `/sign-up` | Sign Up | Public |
| `/sign-in` | Sign In | Public |
| `/dashboard` | Player Dashboard | Authenticated |
| `/teams` | All Teams | Authenticated |
| `/create-team` | Create Team | Authenticated |
| `/game` | Multiplayer Game | Authenticated |

Unauthenticated users attempting to access protected routes are redirected to the sign-in page.

<img src="./public/assets/headers/user-stories.svg" width="100%" alt="User Stories">

### Authentication

- As a visitor, I want to create an account so that I can play the game.
- As a registered user, I want to sign in so that I can access my dashboard.
- As a player, I want to sign out so that I can securely end my session.

### Team Management

- As a player, I want to create a team so that I can play with another player.
- As a player, I want to browse and search available teams so that I can find a teammate.
- As a player, I want to join an available team so that we can play together.
- As a team creator, I want to edit or delete my team so that I can manage it.
- As a team member, I want to leave my team so that I can join another team.

### Multiplayer Gameplay

- As a player, I want to see my teammate's movements in real time so that we can explore together.
- As a player, I want to communicate through team chat so that we can share clues.
- As a player, I want to inspect objects so that I can discover hidden information.
- As a player, I want to solve puzzles with my teammate so that we can unlock new areas.
- As a player, I want to see a shared countdown timer so that we can complete challenges before time runs out.
- As a player, I want to pause the game so that I can take a break.
- As a player, I want to retry failed challenges so that I can continue playing.
- As a player, I want my game progress to be saved so that I can continue later.
- As a player, I want to view my escape statistics so that I can track my achievements.

### User Experience

- As a new player, I want to access game instructions so that I can understand the controls.
- As a player, I want to adjust music and sound effects so that I can customize my experience.
- As a player, I want to enable fullscreen mode so that I can enjoy a more immersive experience.

<img src="./public/assets/headers/future-enhancements.svg" width="100%" alt="Future Enhancements">

- Introduce additional rooms, puzzles, and escape scenarios.
- Add different difficulty levels.
- Implement achievements and player leaderboards.
- Add real-time voice communication.
- Introduce customizable player characters.
- Improve accessibility and responsive design.
- Add customizable keyboard controls.
- Improve multiplayer reconnection and session recovery.
- Implement automated frontend and gameplay tests.

<img src="./public/assets/headers/team-members.svg" width="100%" alt="Team Members">

| Name | GitHub | Responsibilities |
| --- | --- | --- |
| Zainab | [zainabali98](https://github.com/zainabali98) | Team Leader, Frontend, Backend, Level 1 (Graveyard), Level 3 (Blood Trial) |
| Ruqaya | [ruqayaahabib](https://github.com/ruqayaahabib) | Frontend, Backend, Level 2 (Laboratory), UI Design |
| Nouf | [Noufmuhammed](https://github.com/Noufmuhammed) | Frontend, Backend, Final Level (Maze) |

<img src="./public/assets/headers/credits.svg" width="100%" alt="Credits">

Developed as part of the General Assembly Software Engineering Bootcamp Capstone Project.

- [Phaser](https://phaser.io/) — 2D game development.
- [Tiled Map Editor](https://www.mapeditor.org/) — Level and tilemap design.
- [Socket.IO](https://socket.io/) — Real-time multiplayer communication and synchronization.
- [VT323](https://fonts.google.com/specimen/VT323) — Retro pixel-style typography.
- [General Assembly](https://generalassemb.ly/) — Educational guidance and resources.
