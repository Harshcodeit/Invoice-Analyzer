# Invoice Analyser

End-to-end AP invoice processing system with FastAPI, SQLAlchemy, and React.

## Setup

```powershell
py -m venv .venv
\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload
```

In a second terminal:

```powershell
Set-Location frontend
npm.cmd install
npm.cmd run dev
```

- API: http://localhost:8000
- API docs: http://localhost:8000/docs
- Dashboard: http://localhost:5173

The database starts with seeded vendors and PO `PO-101`. Set `GROQ_API_KEY` in `.env` to enable the configured Groq models for invoice extraction and decision reasoning.

## Tests

```powershell
pytest -q
```
