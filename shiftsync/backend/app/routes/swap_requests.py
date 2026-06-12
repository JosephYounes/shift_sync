from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..models import SwapRequest, Shift, User
from .. import db

swap_bp = Blueprint("swaps", __name__)


def current_user():
    return User.query.get(int(get_jwt_identity()))


@swap_bp.route("/", methods=["POST"])
@jwt_required()
def create_swap():
    user = current_user()
    data = request.get_json()

    shift_id = data.get("shift_id")
    if not shift_id:
        return jsonify({"error": "shift_id required"}), 400

    shift = Shift.query.get_or_404(shift_id)

    if shift.owner_id == user.id:
        return jsonify({"error": "You cannot cover your own shift"}), 400

    if shift.status != "open":
        return jsonify({"error": "Shift is not open for coverage"}), 400

    if shift.location != user.location:
        return jsonify({"error": "Shift is not at your location"}), 403

    existing = SwapRequest.query.filter_by(shift_id=shift_id, requester_id=user.id).first()
    if existing:
        return jsonify({"error": "You already volunteered for this shift"}), 409

    swap = SwapRequest(shift_id=shift_id, requester_id=user.id)
    db.session.add(swap)
    db.session.commit()
    return jsonify({"swap_request": swap.to_dict()}), 201


@swap_bp.route("/mine", methods=["GET"])
@jwt_required()
def my_swaps():
    user = current_user()
    swaps = SwapRequest.query.filter_by(requester_id=user.id).order_by(SwapRequest.created_at.desc()).all()
    return jsonify({"swap_requests": [s.to_dict() for s in swaps]}), 200


@swap_bp.route("/pending", methods=["GET"])
@jwt_required()
def pending_swaps():
    """Manager-only: see all pending swap requests at their location."""
    user = current_user()
    if user.role != "manager":
        return jsonify({"error": "Managers only"}), 403

    swaps = (
        SwapRequest.query
        .join(Shift)
        .filter(Shift.location == user.location, SwapRequest.status == "pending")
        .order_by(SwapRequest.created_at.asc())
        .all()
    )
    return jsonify({"swap_requests": [s.to_dict() for s in swaps]}), 200


@swap_bp.route("/<int:swap_id>/approve", methods=["PATCH"])
@jwt_required()
def approve_swap(swap_id):
    user = current_user()
    if user.role != "manager":
        return jsonify({"error": "Managers only"}), 403

    swap = SwapRequest.query.get_or_404(swap_id)
    shift = swap.shift

    if shift.location != user.location:
        return jsonify({"error": "Not authorized for this location"}), 403

    if shift.status != "open":
        return jsonify({"error": "Shift is no longer open"}), 400

    data = request.get_json() or {}

    # Approve this one
    swap.status = "approved"
    swap.manager_note = data.get("manager_note", "")

    # Deny all other pending requests for the same shift
    others = SwapRequest.query.filter(
        SwapRequest.shift_id == shift.id,
        SwapRequest.id != swap.id,
        SwapRequest.status == "pending"
    ).all()
    for other in others:
        other.status = "denied"

    # Mark shift as covered
    shift.status = "covered"
    shift.covered_by_id = swap.requester_id

    db.session.commit()
    return jsonify({"swap_request": swap.to_dict()}), 200


@swap_bp.route("/<int:swap_id>/deny", methods=["PATCH"])
@jwt_required()
def deny_swap(swap_id):
    user = current_user()
    if user.role != "manager":
        return jsonify({"error": "Managers only"}), 403

    swap = SwapRequest.query.get_or_404(swap_id)
    if swap.shift.location != user.location:
        return jsonify({"error": "Not authorized for this location"}), 403

    data = request.get_json() or {}
    swap.status = "denied"
    swap.manager_note = data.get("manager_note", "")

    db.session.commit()
    return jsonify({"swap_request": swap.to_dict()}), 200
