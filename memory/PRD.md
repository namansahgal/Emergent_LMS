# SchoolLMS - Learning Management System MVP

## Original Problem Statement
Build a Learning Management System (LMS) MVP for a school with:
- Grades 7-12, sections A-H per grade (48 classes total)
- 4 Roles: Admin, Head Teacher, Teacher, Student
- JWT-based authentication
- Video lectures with completion tracking
- Doubts Q&A system

## Architecture

### Tech Stack
- **Frontend**: React + Tailwind CSS + Shadcn/UI
- **Backend**: FastAPI (Python)
- **Database**: MongoDB
- **Video Storage**: Mocked Cloudinary (generates placeholder URLs)

### Database Collections
- `users` - All user accounts with roles
- `classes` - Grade/Section combinations (7A-12H)
- `subjects` - Subjects assigned to classes
- `teacher_subjects` - Teacher-subject assignments
- `lectures` - Video lectures with metadata
- `lecture_views` - Student watch records
- `doubts` - Q&A threads on lectures

## User Personas

### Admin
- Manages all users, classes, subjects
- Views system-wide statistics
- Can bulk import students via CSV

### Head Teacher
- Manages their assigned class
- Uploads lectures for class subjects
- Tracks student completion rates

### Teacher
- Uploads lectures for assigned subjects
- Answers student doubts
- Views completion tracking

### Student
- Watches lecture videos
- Gets completion badge at 80% watched
- Asks and views Q&A doubts

## Core Requirements (Static)
1. ✅ JWT Authentication with role-based access
2. ✅ Admin CRUD for users, classes, subjects
3. ✅ CSV bulk import for students
4. ✅ Head Teacher class roster view
5. ✅ Lecture upload with progress bar
6. ✅ Per-lecture completion tracking table
7. ✅ Student subject cards dashboard
8. ✅ Video player with 80% progress marking
9. ✅ Doubts Q&A with resolved/unresolved badges

## What's Been Implemented (Jan 2026)

### Backend (FastAPI)
- Complete authentication system with JWT
- Admin routes: users CRUD, classes CRUD, subjects CRUD
- Teacher subject assignments
- Lecture upload (mock Cloudinary)
- Lecture view tracking
- Doubts Q&A with answers
- Database seeding with demo data

### Frontend (React)
- Neo-brutalist UI design with pastel colors
- Role-based routing and navigation
- Admin: Dashboard, Users, Classes, Subjects management
- Head Teacher: Dashboard, Class Roster, Lectures
- Teacher: Dashboard, My Lectures
- Student: Subjects, Lecture player, My Doubts
- Toast notifications via Sonner
- Mobile responsive design

## Test Credentials
- Admin: admin@school.com / admin123
- Head Teacher: sarah.johnson@school.com / teacher123
- Teacher: john.smith@school.com / teacher123
- Student: alice.brown@student.school.com / student123

## Prioritized Backlog

### P0 (Critical) - DONE
- ✅ Authentication flow
- ✅ Admin user management
- ✅ Lecture upload/view
- ✅ Student video watching

### P1 (Important)
- [ ] Real Cloudinary integration (requires API keys)
- [ ] Server-side 80% watch validation
- [ ] Edit endpoints for classes/subjects
- [ ] Password reset flow

### P2 (Nice to Have)
- [ ] Email notifications
- [ ] Analytics dashboard
- [ ] Mobile app
- [ ] Video transcripts
- [ ] Search functionality

## Next Tasks
1. Integrate real Cloudinary for video storage
2. Add server-side 80% threshold enforcement
3. Implement edit functionality for classes/subjects
4. Add pagination to large lists
5. Add email notifications for new doubts/answers
