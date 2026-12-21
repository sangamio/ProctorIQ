from django.shortcuts import render, redirect
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import IntegrityError
from django.contrib import messages
from django.views.decorators.http import require_POST

# Student Registration

def register_view(request):
    if request.method == 'POST':
        username = request.POST.get('username', '').strip()
        email = request.POST.get('email', '').strip()
        password = request.POST.get('password', '')
        confirm_password = request.POST.get('confirm_password', '')

        if not username or not email or not password or not confirm_password:
            messages.error(request, 'All fields are required')
            return redirect('register')

        if password != confirm_password:
            messages.error(request, 'Passwords do not match')
            return redirect('register')

        if User.objects.filter(username__iexact=username).exists():
            messages.error(request, 'Username already exists')
            return redirect('register')

        if User.objects.filter(email__iexact=email).exists():
            messages.error(request, 'Email already registered')
            return redirect('register')

        user = User(
            username=username,
            email=email,
            is_staff=False,
            is_superuser=False
        )

        try:
            validate_email(email)
            user.full_clean(exclude=['password'])
            validate_password(password, user)

            user.set_password(password)
            user.save()

        except ValidationError as error:
            for message in error.messages:
                messages.error(request, message)
            return redirect('register')

        except IntegrityError:
            messages.error(request, 'Unable to create account')
            return redirect('register')

        messages.success(request, 'Account created successfully')
        return redirect('student_login')

    return render(request, 'accounts/register.html')


# Student, Admin and Super Admin Login

def login_view(request):
    role = (
        'admin'
        if request.resolver_match.url_name == 'admin_login'
        else 'student'
    )

    if request.method == 'POST':
        username = request.POST.get('username', '').strip()
        password = request.POST.get('password', '')

        user = authenticate(
            request,
            username=username,
            password=password
        )

        if user is None:
            messages.error(request, 'Invalid username or password')

        elif role == 'admin' and not user.is_staff:
            messages.error(request, 'Admin access denied')

        elif role == 'student' and user.is_staff:
            messages.error(request, 'Please login as Admin')

        else:
            login(request, user)

            if user.is_superuser:
                return redirect('/admin/')

            elif user.is_staff:
                return redirect('report')

            return redirect('dashboard')

    return render(request, 'accounts/login.html', {'role': role})


# Logout
@require_POST
def logout_view(request):
    logout(request)
    return redirect('login')