# Qa3a Frontend

Qa3a is a campus app for finding rooms, managing classes and attending online sessions. Instructors can check room availability and request a weekly reservation. Students can open their classes, read announcements, join calls and review attendance. Admins manage accounts, class rosters, physical rooms and booking approvals.

A **class** is a group of students and their instructor. A **classroom** is a physical space. You can run a class online or take attendance without a classroom booking.

## Getting started

Use Git, npm and Node.js 22.13+ on the 22.x line. Follow the [Qa3a backend setup](https://github.com/Sayed-2003/Qa3a-backend#getting-started) to start the API and create the first admin.

```bash
git clone https://github.com/Sayed-2003/Qa3a-frontend.git
cd Qa3a-frontend
npm i
```

Create `.env` beside `vite.config.js`.

```dotenv
VITE_BACK_END_SERVER_URL=http://localhost:3000
VITE_TIME_ZONE=Asia/Bahrain
```

The API and Socket.IO client use the same server URL. Match `VITE_TIME_ZONE` to the backend’s `TIME_ZONE` so both sides agree on the campus date. Vite exposes these values to browsers. Keep database credentials, JWT secrets and Cloudinary keys on the backend.

```bash
npm run dev
```

Open the URL printed by Vite, usually [localhost:5173](http://localhost:5173). If Vite chooses a different port, update the backend’s `CLIENT_URL` to match the browser origin. Restart the affected server after editing its environment file.

## Try the main workflows

1. **Set up a class.** Register two accounts. Both start as students. Sign in as the seeded admin, open Manage Users and promote one account to instructor. Create a class with that instructor and the remaining student.
2. **Reserve a room.** As admin, create a classroom. As instructor, choose a room, date and free time, then submit a request. Use a weekly repeat for a recurring session. Return as admin to approve or reject the request. The instructor can check My Bookings and Notifications for the decision.
3. **Take attendance.** As instructor, open My Classes, select the class and open Attendance. Save today’s marks. Sign in as the enrolled student and check My Attendance.
4. **Test a video call.** Open the same class as instructor and student in separate browser profiles. Start the call as instructor, then join as student. Allow microphone and camera access on localhost or HTTPS. Use headphones if both sessions are on one device.

## Pages and permissions

| Route | Page | Access |
| --- | --- | --- |
| `/` | Home | Everyone |
| `/sign-up`, `/sign-in` | Registration and sign-in | Guests |
| `/dashboard`, `/notifications` | Personal dashboard and alerts | Signed-in users |
| `/classrooms`, `/classrooms/:id` | Room directory and details | Guests, instructors and admins |
| `/classrooms/:id/book`, `/my-bookings` | Request a room and manage reservations | Instructors |
| `/classes`, `/classes/:classId` | My Classes and individual class pages | Students and instructors |
| `/calls/:roomId` | Live video room | Students and instructors in the class |
| `/attendance/me` | My Attendance | Students |
| `/attendance` | Attendance Records | Instructors |
| `/admin/users`, `/admin/classes` | Accounts, roles and class rosters | Admins |
| `/admin/classrooms`, `/admin/bookings` | Rooms, maintenance and booking approvals | Admins |
| `/admin/analytics` | Usage and attendance charts | Admins |

Signed-in students visiting the room directory or room details return to their dashboard. `/calls` redirects to `/classes` so participants can choose a class first.

## Known limitations

- The instructor’s Attendance Records page requests `/classes/records/directory` and `/classes/:id/records`. The current backend lacks these report routes. For today’s roll, use **My Classes → select a class → Attendance**, which uses `/classes/:id/attendance`.
- Video calls use peer-to-peer WebRTC. Restarting the backend ends live calls. Some networks may require a TURN relay.

## Technologies and project structure

React 19 and React Router render the pages. Vite handles development and builds. Axios communicates with the REST API, Socket.IO handles real-time events, and WebRTC carries audio and video. The interface uses Recharts, Lucide React, React Hot Toast and CSS.

| Location | Purpose |
| --- | --- |
| `src/App.jsx` | Routes and role checks |
| `src/pages/` and `src/admin/` | User and administration screens |
| `src/components/` | Shared controls and class features |
| `src/services/` | API requests and socket connections |
| `src/records/` | Attendance reporting components |
| `src/utils/` | Booking slots, campus time, call media and other helpers |
| `tests/` | Node test suite |

## Development commands

| Command | Purpose |
| --- | --- |
| `npm test` | Run the Node tests |
| `npm run lint` | Check the source with ESLint |
| `npm run build` | Create the production build in `dist/` |
| `npm run preview` | Serve the build locally after building |

For deployment, set the public API URL before building and configure the host to serve `index.html` for client-side routes. Set the backend’s `CLIENT_URL` to the deployed frontend origin.
