# Class attendance

My Classes and Attendance Records use the same ClassAttendance documents. Each sheet belongs to a Class ID and Bahrain date. The existing unique index permits one manual roll per academic class per day. Each embedded mark belongs to a student. No physical classroom, booking or meeting is required.

## Access

- Instructors take attendance in My Classes. The class report at /attendance supports session, matrix and student views. GET /classes/records/directory returns only the instructor's classes, counts and thumbnails. GET /classes/:id/records returns the selected roster and saved sessions after checking the assignment.
- Instructors can correct a saved mark through PATCH /classes/:id/records/:session. The server checks the class, session, student, status, notes length and sheet revision. A stale write returns 409. The daily attendance GET and PUT also carry the revision. Notes and the most recent correction details are stored separately from the original marker.
- Students use My Attendance. GET /attendance/me projects their own marks without instructor notes or other students' details.
- Admin analytics counts class marks only. Its attendance summary counts present and late marks as attended. No booking no-shows are inferred.

## Reporting

Matrix rows include previous participants and currently enrolled students. Missing marks do not count as absences. The distribution percentages describe recorded statuses. No historical enrollment intervals, semester dates or academic rate thresholds are inferred. The current week starts Sunday. CSV covers the full filtered result and escapes formula-like values.

## Retired functionality

Booking check-ins, QR pages, booking-based corrections, the associated booking chat and their public endpoints have been retired. Room bookings and live video chat remain independent. No historical records were deleted or matched to academic classes. Archived attendance and chat documents remain in MongoDB.

Deploy the frontend and backend together. The class mark schema additions require no backfill. Preserve a backup before reverting to an older server because older daily save handlers can replace embedded mark metadata.
