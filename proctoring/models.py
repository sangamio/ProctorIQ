from django.db import models
from django.contrib.auth.models import User
from exams.models import Exam, Question


class ExamAttempt(models.Model):
    student = models.ForeignKey(User, on_delete=models.CASCADE)
    exam = models.ForeignKey(Exam, on_delete=models.CASCADE)
    start_time = models.DateTimeField(auto_now_add=True)
    deadline = models.DateTimeField(null=True, blank=True)
    end_time = models.DateTimeField(null=True, blank=True)
    score = models.IntegerField(default=0)
    is_submitted = models.BooleanField(default=False)
    auto_submitted = models.BooleanField(default=False)

    def __str__(self):
        return f"{self.student.username} - {self.exam.title}"


class Answer(models.Model):
    attempt = models.ForeignKey(
        ExamAttempt, on_delete=models.CASCADE, related_name='answers'
    )
    question = models.ForeignKey(Question, on_delete=models.CASCADE)
    selected_option = models.CharField(max_length=1, blank=True)
    is_correct = models.BooleanField(null=True, blank=True)
    time_spent = models.PositiveIntegerField(default=0)

    def __str__(self):
        return f"{self.attempt} - Q{self.question.id}"


class CheatingEvent(models.Model):
    EVENT_TYPES = [
    ('face_absent', 'Face Absent'),
    ('multiple_faces', 'Multiple Faces'),
    ('looking_away', 'Looking Away'),
    ('tab_switch', 'Tab Switch'),
    ('fullscreen_exit', 'Fullscreen Exit'),
    ('copy_paste', 'Copy/Paste'),
    ('screen_share_stopped', 'Screen Sharing Stopped'),
    ('camera_stopped', 'Camera Stopped'),
    ('screen_snapshot', 'Screen Snapshot'),
]

    SCREENSHOT_TYPES = [
        ('webcam', 'Webcam'),
        ('screen', 'Screen'),
    ]

    attempt = models.ForeignKey(
        ExamAttempt, on_delete=models.CASCADE, related_name='events'
    )
    event_type = models.CharField(max_length=30, choices=EVENT_TYPES)
    timestamp = models.DateTimeField(auto_now_add=True)
    screenshot = models.ImageField(
        upload_to='screenshots/', null=True, blank=True
    )
    screenshot_type = models.CharField(
        max_length=10, choices=SCREENSHOT_TYPES, blank=True
    )

    def __str__(self):
        return f"{self.attempt} - {self.event_type}"