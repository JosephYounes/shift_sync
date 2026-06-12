from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..models import Shift, User
from .. import db

shifts_bp = Blueprint("shifts", __name__)


def current_user():
    return User.query.get(int(get_jwt_identity()))


@shifts_bp.route("/", methods=["GET"])
@jwt_required()
def get_shifts():
    user = current_user()
    # Return open shifts at the same location (excluding own shifts for workers)
    shifts = Shift.query.filter_by(location=user.location, status="open").all()
    return jsonify({"shifts": [s.to_dict() for s in shifts]}), 200


@shifts_bp.route("/mine", methods=["GET"])
@jwt_required()
def my_shifts():
    user = current_user()
    shifts = Shift.query.filter_by(owner_id=user.id).order_by(Shift.date.desc()).all()
    return jsonify({"shifts": [s.to_dict() for s in shifts]}), 200


@shifts_bp.route("/", methods=["POST"])
@jwt_required()
def create_shift():
    user = current_user()
    data = request.get_json()
    required = ["date", "start_time", "end_time"]
    if not all(k in data for k in required):
        return jsonify({"error": "Missing required fields"}), 400

    shift = Shift(
        date=data["date"],
        start_time=data["start_time"],
        end_time=data["end_time"],
        note=data.get("note", ""),
        location=user.location,
        owner_id=user.id,
        status="open",
    )
    db.session.add(shift)
    db.session.commit()
    return jsonify({"shift": shift.to_dict()}), 201


@shifts_bp.route("/<int:shift_id>", methods=["GET"])
@jwt_required()
def get_shift(shift_id):
    user = current_user()
    shift = Shift.query.get_or_404(shift_id)
    if shift.location != user.location:
        return jsonify({"error": "Not authorized"}), 403
    return jsonify({"shift": shift.to_dict()}), 200


@shifts_bp.route("/<int:shift_id>", methods=["PATCH"])
@jwt_required()
def update_shift(shift_id):
    user = current_user()
    shift = Shift.query.get_or_404(shift_id)

    if shift.owner_id != user.id and user.role != "manager":
        return jsonify({"error": "Not authorized"}), 403

    data = request.get_json()
    for field in ["date", "start_time", "end_time", "note", "status"]:
        if field in data:
            setattr(shift, field, data[field])

    db.session.commit()
    return jsonify({"shift": shift.to_dict()}), 200


@shifts_bp.route("/<int:shift_id>", methods=["DELETE"])
@jwt_required()
def delete_shift(shift_id):
    user = current_user()
    shift = Shift.query.get_or_404(shift_id)

    if shift.owner_id != user.id and user.role != "manager":
        return jsonify({"error": "Not authorized"}), 403

    db.session.delete(shift)
    db.session.commit()
    return jsonify({"message": "Shift deleted"}), 200


@shifts_bp.route("/all", methods=["GET"])
@jwt_required()
def all_shifts():
    """Manager-only: see all shifts at their location."""
    user = current_user()
    if user.role != "manager":
        return jsonify({"error": "Managers only"}), 403
    shifts = Shift.query.filter_by(location=user.location).order_by(Shift.date.desc()).all()
    return jsonify({"shifts": [s.to_dict() for s in shifts]}), 200
