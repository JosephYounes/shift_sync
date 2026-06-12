# ShiftSync

Shift coverage coordination for hourly workers. Workers post shifts they can't cover, colleagues volunteer, managers approve — all in one place.

## Stack

- **Backend:** Flask + SQLAlchemy + Flask-JWT-Extended (httpOnly cookies)
- **Frontend:** React + Vite + React Router + Axios + Tailwind CSS
- **Database:** SQLite (dev) / PostgreSQL (prod)

## Project Structure

```
shiftsync/
├── backend/
│   ├── app/
│   │   ├── __init__.py         # App factory
│   │   ├── models.py           # User, Shift, SwapRequest
│   │   └── routes/
│   │       ├── auth.py         # /api/auth/*
│   │       ├── shifts.py       # /api/shifts/*
│   │       └── swap_requests.py# /api/swaps/*
│   ├── tests/
│   │   └── test_api.py         # 15 Pytest tests (all passing)
│   ├── run.py
│   └── requirements.txt
└── frontend/
    └── src/
        ├── api.js              # Axios client
        ├── App.jsx             # Router + routes
        ├── context/
        │   └── AuthContext.jsx # Auth state + JWT
        ├── components/
        │   ├── Navbar.jsx
        │   └── RequireAuth.jsx # Role-based route guard
        └── pages/
            ├── Login.jsx
            ├── Signup.jsx
            ├── Dashboard.jsx   # Role-aware (worker vs manager)
            ├── MyShifts.jsx    # Worker: post/cancel/delete shifts
            ├── OpenShifts.jsx  # Worker: volunteer for coverage
            ├── AllShifts.jsx   # Manager: filterable shift log
            └── Approvals.jsx   # Manager: approve/deny swaps
```

## Running Locally

### Backend

```bash
cd backend
pip install -r requirements.txt
python run.py
# Runs on http://localhost:5000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
# Runs on http://localhost:5173
```

### Run Tests

```bash
cd backend
python -m pytest tests/ -v
```

## API Reference

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | /api/auth/signup | — | Register new user |
| POST | /api/auth/login | — | Login, sets JWT cookie |
| POST | /api/auth/logout | ✓ | Clear JWT cookie |
| GET | /api/auth/me | ✓ | Current user info |
| GET | /api/shifts/ | ✓ | Open shifts at user's location |
| POST | /api/shifts/ | ✓ | Post a shift for coverage |
| GET | /api/shifts/mine | ✓ | User's own shifts |
| GET | /api/shifts/all | Manager | All shifts at location |
| PATCH | /api/shifts/:id | ✓ | Update shift |
| DELETE | /api/shifts/:id | ✓ | Delete shift |
| POST | /api/swaps/ | Worker | Volunteer for a shift |
| GET | /api/swaps/mine | Worker | My swap requests |
| GET | /api/swaps/pending | Manager | Pending approvals |
| PATCH | /api/swaps/:id/approve | Manager | Approve swap (cascades denials) |
| PATCH | /api/swaps/:id/deny | Manager | Deny swap |

## Known Gaps (MVP → Final)

- [ ] Pagination on shift/swap lists
- [ ] Email notifications on approval/denial
- [ ] Manager can edit shifts directly
- [ ] Worker profile page
- [ ] Deploy configuration (Render + Vercel)
