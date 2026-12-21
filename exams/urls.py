from django.urls import path
from . import views

urlpatterns = [
    path('dashboard/', views.dashboard, name='dashboard'),
    path('exam/<int:exam_id>/', views.take_exam, name='take_exam'),
    path('save-answer/', views.save_answer, name='save_answer'),
    path('result/<int:attempt_id>/', views.result, name='result'),
    path('log-event/', views.log_event, name='log_event'),
    path('report/', views.report, name='report'),
    path('create/', views.create_exam, name='create_exam'),
    path('generate/', views.generate_questions, name='generate_questions'),
    path('report/<int:attempt_id>/', views.attempt_detail, name='attempt_detail'),
    path('event-screenshot/<int:event_id>/', views.event_screenshot, name='event_screenshot'),
]