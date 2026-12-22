# Qa3a Frontend

## Overview

Qa3a is a campus app where instructors reserve classrooms, students follow their classes, and admins manage rooms, accounts, and bookings. The React frontend connects to a separate backend API.

Visitors can browse classrooms and check availability. After signing in, students can read announcements, join video calls, and review their attendance. Instructors can take attendance or start a call for a class even when they haven't booked a physical room.

## Application Links

- **Frontend (local)** [Qa3a home page](http://localhost:5173)
- **Backend API (local)** [Classroom list](http://localhost:3000/classrooms)
- **Backend Repository** [Qa3a Backend](https://github.com/Sayed-2003/Qa3a-backend)

## Screenshots

### Home Page

![Qa3a home page with classroom browsing and booking options](assets/readme-pic/home.png)

### Sign In

![Qa3a sign-in page](assets/readme-pic/sign-in.png)

### Create an Account

![Qa3a student registration page](assets/readme-pic/sign-up.png)

## Technologies Used

- React
- Vite
- React Router
- Axios
- Socket.IO Client
- WebRTC
- Recharts
- Lucide React
- React Hot Toast
- CSS
- ESLint

## Features

- Student registration, sign-in, and sign-out with JWT authentication.
- Personal dashboards and protected pages for students, instructors, and admins.
- Classroom listings with photos, equipment, capacity, and availability.
- One-time and weekly booking requests, cancellations, and waitlists.
- Booking approvals, rejections, and notifications.
- Class rosters, instructor announcements, and daily attendance.
- Live video calls and chat.
- Admin tools for managing accounts, classes, and classroom maintenance.
- Analytics charts for room usage and booking activity.

## Project Structure

```text
src/
├── admin/
├── assets/
├── components/
├── pages/
├── records/
├── services/
├── styles/
├── utils/
├── App.jsx
├── App.css
├── index.css
└── main.jsx
```

## Getting Started

### Prerequisites

- Node.js 22.13 or later on the 22.x release line
- npm
- Git

Follow the [Qa3a backend setup](https://github.com/Sayed-2003/Qa3a-backend#getting-started) to connect MongoDB, create the first admin account, and start the API.

## Installation

### 1. Clone the repository

```bash
git clone https://github.com/Sayed-2003/Qa3a-frontend.git
cd Qa3a-frontend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Create the environment file

Create a `.env` file in the frontend root directory beside `vite.config.js`.

```env
VITE_BACK_END_SERVER_URL=http://localhost:3000
VITE_TIME_ZONE=Asia/Bahrain
```

The API and Socket.IO client use the same server URL. Match `VITE_TIME_ZONE` to the backend's `TIME_ZONE` and set the backend's `CLIENT_URL` to the frontend origin. Restart the affected server after changing its environment file.

### 4. Start the development server

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) or the URL shown in the terminal.

| Command | Purpose |
| --- | --- |
| `npm test` | Run the Node tests |
| `npm run lint` | Check the source with ESLint |
| `npm run build` | Create the production build in `dist/` |
| `npm run preview` | Serve the build locally after building |

For deployment, set the public API URL before building and configure the host to serve `index.html` for client-side routes. Set the backend’s `CLIENT_URL` to the deployed frontend origin.

## Application Routes

| Route | Page | Access |
| --- | --- | --- |
| `/` | Home | Public |
| `/sign-up` | Registration | Guests |
| `/sign-in` | Sign-in | Guests |
| `/dashboard` | Personal dashboard | Signed-in users |
| `/notifications` | Notifications | Signed-in users |
| `/classrooms` | Classroom directory | Guests, instructors, and admins |
| `/classrooms/:id` | Classroom details and availability | Guests, instructors, and admins |
| `/classrooms/:id/book` | Book a classroom | Instructors |
| `/my-bookings` | My Bookings | Instructors |
| `/classes` | My Classes | Students and instructors |
| `/classes/:classId` | Class details and announcements | Enrolled students and assigned instructors |
| `/calls` | Redirect to My Classes | Students and instructors |
| `/calls/:roomId` | Video call | Class participants |
| `/attendance/me` | My Attendance | Students |
| `/attendance` | Attendance Records | Instructors |
| `/admin/users` | Manage users | Admins |
| `/admin/classes` | Manage classes and rosters | Admins |
| `/admin/classrooms` | Manage classrooms | Admins |
| `/admin/bookings` | Booking approvals | Admins |
| `/admin/analytics` | Analytics | Admins |

Signed-in students who open the classroom directory or a room details page return to their dashboard.

## Testing the Main Workflows

1. **Set up a class.** Register two accounts. Both start as students. Sign in as the seeded admin, open Manage Users and promote one account to instructor. Create a class with that instructor and the remaining student.
2. **Reserve a room.** As admin, create a classroom. As instructor, choose a room, date and free time, then submit a request. Use a weekly repeat for a recurring session. Return as admin to approve or reject the request. The instructor can check My Bookings and Notifications for the decision.
3. **Take attendance.** As instructor, open My Classes, select the class and open Attendance. Save today’s marks. Sign in as the enrolled student and check My Attendance.
4. **Test a video call.** Open the same class as instructor and student in separate browser profiles. Start the call as instructor, then join as student. Allow microphone and camera access on localhost or HTTPS. Use headphones if both sessions are on one device.

## Known Limitations

- The instructor’s Attendance Records page requests `/classes/records/directory` and `/classes/:id/records`. The current backend lacks these report routes. For today’s roll, use **My Classes → select a class → Attendance**, which uses `/classes/:id/attendance`.
- Video calls use peer-to-peer WebRTC. Restarting the backend ends live calls. Some networks may require a TURN relay.

## User Stories

- As a visitor, I want to check room capacity and equipment so I can find a suitable space.
- As a student, I want to see announcements and join live calls from my class page.
- As a student, I want to review my attendance so I can spot missed sessions.
- As an instructor, I want to reserve the same room each week so I can plan a recurring class.
- As an instructor, I want to join a waitlist when my preferred slot is taken.
- As an instructor, I want to mark attendance from my class roster.
- As an admin, I want to assign instructors and students to classes.
- As an admin, I want to review booking requests and see which rooms are busiest.

## Future Enhancements

- Attendance reports across multiple class sessions.
- Calendar integration for approved bookings.
- Email reminders for upcoming sessions.

## Team Members

| Name | Responsibilities | GitHub |
| --- | --- | --- |
| Sayed Ali | Sign-in design, admin interface, and class pages | — |
| Sayed Baqer | Class announcements, video calls, and instructor attendance | [Sayed-2003](https://github.com/Sayed-2003) |
| Mohammed | Classroom booking, availability, and booking approvals | — |

## Credits

- [React](https://react.dev/), [Vite](https://vite.dev/), and [React Router](https://reactrouter.com/) for the frontend foundation.
- [Axios](https://axios-http.com/) for API requests and [Socket.IO](https://socket.io/) for real-time communication.
- [Recharts](https://recharts.org/) for analytics charts and [Lucide](https://lucide.dev/) for icons.
- Special thanks to Jameela, Sayed Hamed, and Omar for their help with the project.
