from collections import defaultdict
from datetime import date, datetime, timedelta
from flask import Blueprint, jsonify, redirect, render_template, request, url_for
from flask_login import current_user, login_required
from app import db
from app.models import Task

tasks_bp = Blueprint('tasks', __name__)


@tasks_bp.route('/')
@login_required
def get_tasks():
    tasks = (
        Task.query.filter_by(user_id=current_user.id)
        .order_by(Task.created_at.desc(), Task.id.desc())
        .all()
    )
    return render_template('tasks.html', tasks=tasks, today_iso=date.today().isoformat())


@tasks_bp.route('/add', methods=['POST'])
@login_required
def add_task():
    title = request.form.get('title')
    if title:
        new_task = Task(title=title.strip(), user_id=current_user.id)
        db.session.add(new_task)
        db.session.commit()
    return redirect(url_for('tasks.get_tasks'))


@tasks_bp.route('/toggle/<int:task_id>')
@login_required
def toggle_task(task_id):
    task = Task.query.get_or_404(task_id)
    if task.user_id == current_user.id:
        task.completed = not task.completed
        db.session.commit()
    return redirect(url_for('tasks.get_tasks'))


@tasks_bp.route('/delete/<int:task_id>')
@login_required
def delete_task(task_id):
    task = Task.query.get_or_404(task_id)
    if task.user_id == current_user.id:
        db.session.delete(task)
        db.session.commit()
    return redirect(url_for('tasks.get_tasks'))


@tasks_bp.route('/api/stats')
@login_required
def get_stats():
    try:
        days = int(request.args.get('days', 7))
    except (TypeError, ValueError):
        days = 7
    days = max(1, min(days, 3650))

    today = date.today()
    date_param = request.args.get('date')
    selected_date = today
    if date_param:
        try:
            selected_date = datetime.strptime(date_param, '%Y-%m-%d').date()
        except ValueError:
            selected_date = today

    tasks = Task.query.filter_by(user_id=current_user.id).all()

    daily_counts = defaultdict(lambda: {'completed': 0, 'pending': 0})
    for task in tasks:
        task_day = task.created_at.date() if task.created_at else today
        if task.completed:
            daily_counts[task_day]['completed'] += 1
        else:
            daily_counts[task_day]['pending'] += 1

    start_day = today - timedelta(days=days - 1)
    labels = []
    display_labels = []
    percentages = []
    completed_counts = []
    pending_counts = []
    totals = []

    date_fmt = '%b %d' if days <= 90 else '%b %d, %y'
    for offset in range(days):
        current_day = start_day + timedelta(days=offset)
        counts = daily_counts[current_day]
        completed = counts['completed']
        pending = counts['pending']
        total = completed + pending
        pct = round((completed / total) * 100, 1) if total > 0 else 0

        labels.append(current_day.isoformat())
        display_labels.append(current_day.strftime(date_fmt))
        percentages.append(pct)
        completed_counts.append(completed)
        pending_counts.append(pending)
        totals.append(total)

    sel_counts = daily_counts[selected_date]
    sel_completed = sel_counts['completed']
    sel_pending = sel_counts['pending']

    return jsonify(
        {
            'days': days,
            'selected_date': selected_date.isoformat(),
            'labels': labels,
            'display_labels': display_labels,
            'percentages': percentages,
            'completed_counts': completed_counts,
            'pending_counts': pending_counts,
            'totals': totals,
            'pie': {
                'date': selected_date.isoformat(),
                'completed': sel_completed,
                'pending': sel_pending,
                'total': sel_completed + sel_pending,
            },
        }
    )
