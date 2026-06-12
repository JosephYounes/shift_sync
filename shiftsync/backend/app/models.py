from . import db
from datetime import datetime

class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(150), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(20), nullable=False, default="worker")  # "worker" | "manager"
    location = db.Column(db.String(100), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    shifts = db.relationship("Shift", backref="owner", lazy=True, foreign_keys="Shift.owner_id")
    swap_requests = db.relationship("SwapRequest", backref="requester", lazy=True)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "role": self.role,
            "location": self.location,
        }


class Shift(db.Model):
    __tablename__ = "shifts"

    id = db.Column(db.Integer, primary_key=True)
    date = db.Column(db.String(20), nullable=False)  # "YYYY-MM-DD"
    start_time = db.Column(db.String(10), nullable=False)  # "HH:MM"
    end_time = db.Column(db.String(10), nullable=False)
    note = db.Column(db.String(300))
    status = db.Column(db.String(20), default="open")  # open | covered | cancelled
    location = db.Column(db.String(100), nullable=False)
    owner_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    covered_by_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    swap_requests = db.relationship("SwapRequest", backref="shift", lazy=True, cascade="all, delete-orphan")

    def to_dict(self, include_owner=True):
        data = {
            "id": self.id,
            "date": self.date,
            "start_time": self.start_time,
            "end_time": self.end_time,
            "note": self.note,
            "status": self.status,
            "location": self.location,
            "owner_id": self.owner_id,
            "covered_by_id": self.covered_by_id,
            "created_at": self.created_at.isoformat(),
        }
        if include_owner and self.owner:
            data["owner"] = {"id": self.owner.id, "name": self.owner.name}
        return data


class SwapRequest(db.Model):
    __tablename__ = "swap_requests"

    id = db.Column(db.Integer, primary_key=True)
    shift_id = db.Column(db.Integer, db.ForeignKey("shifts.id"), nullable=False)
    requester_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    status = db.Column(db.String(20), default="pending")  # pending | approved | denied
    manager_note = db.Column(db.String(300))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "shift_id": self.shift_id,
            "requester_id": self.requester_id,
            "requester_name": self.requester.name if self.requester else None,
            "status": self.status,
            "manager_note": self.manager_note,
            "created_at": self.created_at.isoformat(),
            "shift": self.shift.to_dict() if self.shift else None,
        }
