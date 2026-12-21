from django.db import models
from django.contrib.auth.models import User


class Exam(models.Model):

    DIFFICULTY_CHOICES = [
        ('easy', 'Easy'),
        ('medium', 'Medium'),
        ('hard', 'Hard'),
    ]

    QUESTION_TYPE_CHOICES = [
        ('mcq', 'Multiple Choice'),
        ('true_false', 'True / False'),
        ('mixed', 'Mixed'),
    ]

    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)

    subject = models.CharField(max_length=100, blank=True)
    topic = models.CharField(max_length=100, blank=True)
    subtopic = models.CharField(max_length=100, blank=True)

    difficulty = models.CharField(
        max_length=10,
        choices=DIFFICULTY_CHOICES,
        default='medium'
    )

    question_type = models.CharField(
        max_length=15,
        choices=QUESTION_TYPE_CHOICES,
        default='mcq'
    )

    duration_minutes = models.IntegerField(default=30)

    start_time = models.DateTimeField()
    end_time = models.DateTimeField()

    created_by = models.ForeignKey(
        User,
        on_delete=models.CASCADE
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title


class Question(models.Model):

    QUESTION_TYPE_CHOICES = [
        ('mcq', 'Multiple Choice'),
        ('true_false', 'True / False'),
    ]

    exam = models.ForeignKey(
        Exam,
        on_delete=models.CASCADE,
        related_name='questions'
    )

    text = models.TextField()

    question_type = models.CharField(
        max_length=15,
        choices=QUESTION_TYPE_CHOICES,
        default='mcq'
    )

    option_a = models.CharField(max_length=200)
    option_b = models.CharField(max_length=200)
    option_c = models.CharField(max_length=200, blank=True)
    option_d = models.CharField(max_length=200, blank=True)

    correct_option = models.CharField(max_length=1)

    explanation = models.TextField(blank=True)

    marks = models.IntegerField(default=1)

    def __str__(self):
        return self.text[:50]