# ProctorIQ

AI-Powered Examination and Intelligent Proctoring System.

ProctorIQ is a full-stack examination platform that combines
AI-generated assessments, real-time activity monitoring,
performance analytics, and role-based administration.

## Features

- Student and Admin Authentication
- Role-Based Access Control
- AI-Powered Question Generation
- Customizable Exam Difficulty and Duration
- MCQ, True/False and Mixed Assessments
- Real-Time Face and Eye Movement Detection
- Camera and Screen Monitoring
- Tab Switching Detection and Screenshots
- Automatic Answer Saving
- Exam Timer and Automatic Submission
- Detailed Results and Answer Explanations
- Admin Dashboard and Activity Reports
- Gmail Password Recovery
- Responsive User Interface

## Technology Stack

| Technology | Purpose |
|------------|---------|
| Python | Core Programming |
| Django | Backend Framework |
| MySQL | Database |
| HTML5 | Structure |
| CSS3 | Styling |
| JavaScript | Frontend Logic |
| Bootstrap | Responsive Design |
| Gemini API | AI Question Generation |
| MediaPipe | Face and Eye Tracking |
| Gmail SMTP | Password Recovery |

## Installation

```bash
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

## Environment Variables

Create a `.env` file in the project root.

```env
SECRET_KEY=
DEBUG=True
DB_NAME=
DB_USER=
DB_PASSWORD=
DB_HOST=localhost
DB_PORT=3306
GEMINI_API_KEY=
EMAIL_HOST_USER=
EMAIL_HOST_PASSWORD=
```

## Privacy

Camera and screen monitoring require user permission.
Activity alerts indicate suspicious behavior and are not
definitive proof of cheating.

## Developer

**Sangam Kumar Shah**

Full Stack Python Developer

GitHub: https://github.com/sangamio