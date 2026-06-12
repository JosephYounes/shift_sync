from flask import Blueprint, request, jsonify
from flask_jwt_extended import (
    create_access_token, set_access_cookies,
    unset_jwt_cookies, jwt_required, get_jwt_identity
)
import bcrypt
from ..models import User
from .. import db

auth_bp = Blueprint("auth", __name__)


@auth_bp.route("/signup", methods=["POST"])
def signup():
    data = request.get_json()
    required = ["name", "email", "password", "role", "location"]
    if not all(k in data for k in required):
        return jsonify({"error": "Missing required fields"}), 400

    if data["role"] not in ("worker", "manager"):
        return jsonify({"error": "Role must be 'worker' or 'manager'"}), 400

    if User.query.filter_by(email=data["email"].lower()).first():
        return jsonify({"error": "Email already registered"}), 409

    pw_hash = bcrypt.hashpw(data["password"].encode(), bcrypt.gensalt()).decode()
    user = User(
        name=data["name"].strip(),
        email=data["email"].lower().strip(),
        password_hash=pw_hash,
        role=data["role"],
        location=data["location"].strip(),
    )
    db.session.add(user)
    db.session.commit()

    token = create_access_token(identity=str(user.id))
    response = jsonify({"user": user.to_dict()})
    set_access_cookies(response, token)
    return response, 201


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json()
    user = User.query.filter_by(email=data.get("email", "").lower()).first()

    if not user or not bcrypt.checkpw(data.get("password", "").encode(), user.password_hash.encode()):
        return jsonify({"error": "Invalid email or password"}), 401

    token = create_access_token(identity=str(user.id))
    response = jsonify({"user": user.to_dict()})
    set_access_cookies(response, token)
    return response, 200


@auth_bp.route("/logout", methods=["POST"])
def logout():
    response = jsonify({"message": "Logged out"})
    unset_jwt_cookies(response)
    return response, 200


@auth_bp.route("/me", methods=["GET"])
@jwt_required()
def me():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if not user:
        return jsonify({"error": "User not found"}), 404
    return jsonify({"user": user.to_dict()}), 200
