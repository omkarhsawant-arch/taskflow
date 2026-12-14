# TaskFlow

A feature-rich task manager built to organize daily workflows and visualize productivity trends over time using interactive completion graphs.

**Live demo:** [taskflow-1-0p4m.onrender.com](https://taskflow-1-0p4m.onrender.com/))

## Features

- **Task management**: create, edit, complete, and delete tasks to organize your day
- **Productivity analytics**: interactive graphs showing task completion trends over time
- **Persistent storage**: tasks and history are saved in a local database
- **Live deployment**: available online on Render, or run locally in a few commands

## Tech Stack

- **Language:** Python
- **Backend:** Flask
- **Database:** SQLite
- **Hosting:** Render

## Project Structure

```
taskflow/
├── app/               # Application package (routes, models, templates, static files)
├── instance/          # Instance-specific files such as the local database
├── requirements.txt   # Python dependencies
└── run.py             # Application entry point
```

## Clone the Repo

```bash
git clone https://github.com/omkarhsawant-arch/taskflow.git
cd taskflow
```

Create a virtual environment (recommended) and install dependencies:

```bash
python -m venv venv

# macOS / Linux
source venv/bin/activate

# Windows
venv\Scripts\activate

pip install -r requirements.txt
```

## Usage

Start the app:

```bash
python run.py
```

Then open `http://127.0.0.1:5000` in your browser.

1. Add tasks for the day from the main dashboard.
2. Mark tasks as complete as you finish them.
3. Open the analytics view to see how your completions trend over time.
