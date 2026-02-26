"""
routes/feed.py — Blueprint pour /api/feed/*
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.services import feed_service

feed_bp = Blueprint('feed', __name__, url_prefix='/api/feed')


@feed_bp.route('/posts', methods=['POST'])
@jwt_required()
def create_post():
    """
    Créer un nouveau post.
    """
    user_id = get_jwt_identity()
    data = request.get_json()
    # Validation basique
    required = ['type', 'thematique', 'titre', 'contenu']
    if not all(k in data for k in required):
        return jsonify({"message": "Champs manquants"}), 400

    try:
        post = feed_service.create_post(user_id, data)
        return jsonify(post.to_dict()), 201
    except Exception as e:
        return jsonify({"message": str(e)}), 500

@feed_bp.route('/posts', methods=['GET'])
@jwt_required()
def get_feed():
    """
    Récupérer les posts pour le swipe (découverte).
    """
    user_id = get_jwt_identity()
    posts = feed_service.get_feed_posts(user_id)
    return jsonify([p.to_dict() for p in posts]), 200


@feed_bp.route('/swipe', methods=['POST'])
@jwt_required()
def swipe():
    """
    Liker ou ignorer un post.
    """
    user_id = get_jwt_identity()
    data = request.get_json()
    if not data or 'post_id' not in data or 'direction' not in data:
        return jsonify({
            "message": "post_id et direction (LIKE/SKIP) requis"
        }), 400

    try:
        swipe, match = feed_service.handle_swipe(
            user_id, data['post_id'], data['direction']
        )
        return jsonify({
            "swipe": swipe.to_dict(),
            "match": match.to_dict() if match else None
        }), 201
    except Exception as e:
        return jsonify({"message": str(e)}), 400

@feed_bp.route('/users/<string:user_id>', methods=['GET'])
@jwt_required()
def get_user_posts(user_id):
    """
    Récupérer les posts d'un utilisateur spécifique.
    """
    posts = feed_service.get_user_posts(user_id)
    return jsonify([p.to_dict() for p in posts]), 200


@feed_bp.route('/posts/<string:post_id>', methods=['GET'])
@jwt_required()
def get_post(post_id):
    """
    Récupérer le détail d'un post avec statut du match.
    """
    user_id = get_jwt_identity()
    post, match_status, conversation_id = feed_service.get_post_by_id(post_id, user_id)
    data = post.to_dict()
    data['match_status'] = match_status
    data['conversation_id'] = conversation_id
    return jsonify(data), 200
@feed_bp.route('/posts/<string:post_id>/connect', methods=['POST'])
@jwt_required()
def connect_to_post(post_id):
    """
    Se connecter à un post (crée une demande PENDING).
    """
    user_id = get_jwt_identity()
    try:
        match = feed_service.connect_to_post(user_id, post_id)
        return jsonify({
            "message": "Demande de connexion envoyée !",
            "match": match.to_dict()
        }), 201
    except Exception as e:
        return jsonify({"message": str(e)}), 400

@feed_bp.route('/requests', methods=['GET'])
@jwt_required()
def get_requests():
    """
    Récupérer les demandes de connexion reçues.
    """
    user_id = get_jwt_identity()
    requests = feed_service.get_received_requests(user_id)
    return jsonify([r.to_dict() for r in requests]), 200


@feed_bp.route('/matches/<string:match_id>/respond', methods=['POST'])
@jwt_required()
def respond_to_match(match_id):
    """
    Accepter ou refuser une demande de connexion.
    """
    user_id = get_jwt_identity()
    data = request.get_json()
    if not data or 'status' not in data:
        return jsonify({"message": "status (ACCEPTED/REJECTED) requis"}), 400

    try:
        match = feed_service.update_match_status(
            match_id, user_id, data['status']
        )
        return jsonify({
            "message": (
                f"Demande {'acceptée' if data['status'] == 'ACCEPTED' else 'refusée'}."
            ),
            "match": match.to_dict()
        }), 200
    except Exception as e:
        return jsonify({"message": str(e)}), 400


@feed_bp.route('/matches/accepted', methods=['GET'])
@jwt_required()
def get_accepted_matches():
    """
    Récupérer les matchs acceptés (pour suggestions de groupe).
    """
    user_id = get_jwt_identity()
    users = feed_service.get_accepted_matches(user_id)
    return jsonify([u.to_dict() for u in users]), 200
