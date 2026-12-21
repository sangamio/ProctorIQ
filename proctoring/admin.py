from django.contrib import admin
from .models import ExamAttempt, Answer, CheatingEvent
# Register your models here.
admin.site.register(ExamAttempt)
admin.site.register(Answer)
admin.site.register(CheatingEvent)