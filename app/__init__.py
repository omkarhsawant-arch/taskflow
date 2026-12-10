import os
from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager
from sqlalchemy import text

db = SQLAlchemy()
login_manager = LoginManager()


def _ensure_task_created_at_column():
    """Safely add created_at to existing SQLite task table if missing."""
    if db.engine.dialect.name != 'sqlite':
        return
    try:
        columns = [
            row[1]
            for row in db.session.execute(text("PRAGMA table_info(task)")).fetchall()
        ]
        if columns and "created_at" not in columns:
            db.session.execute(text("ALTER TABLE task ADD COLUMN created_at DATETIME"))
            db.session.execute(
                text(
                    "UPDATE task SET created_at = CURRENT_TIMESTAMP WHERE created_at IS NULL"
                )
            )
            db.session.commit()
    except Exception:
        db.session.rollback()


def _get_database_uri():
    database_url = os.environ.get('DATABASE_URL')
    if database_url:
        if database_url.startswith('postgres://'):
            database_url = database_url.replace('postgres://', 'postgresql+psycopg://', 1)
        elif database_url.startswith('postgresql://'):
            database_url = database_url.replace('postgresql://', 'postgresql+psycopg://', 1)
        return database_url
    return 'sqlite:///todo.db'


def create_app():
    app = Flask(__name__)
    app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'your-secret-key-here')
    app.config['SQLALCHEMY_DATABASE_URI'] = _get_database_uri()
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

    db.init_app(app)
    login_manager.init_app(app)
    login_manager.login_view = 'auth.login'

    from app.routes.auth import auth_bp
    from app.routes.tasks import tasks_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(tasks_bp)

    with app.app_context():
        db.create_all()
        _ensure_task_created_at_column()

    return app
