"""
feed_service.py — Logique métier pour le Feed (Posts, Swipes, Matches).
"""

from app import db
from app.models.post import Post, PostStatusEnum
from app.models.swipe import Swipe, SwipeDirectionEnum
from app.models.match import Match
from app.services import conversation_service
from sqlalchemy import or_

def create_post(author_id, data):
    """
    Crée un nouveau post dans le feed.
    """
    post = Post(
        author_id=author_id,
        type=data['type'],
        thematique=data['thematique'],
        titre=data['titre'],
        contenu=data['contenu'],
        tags=data.get('tags', []),
        status=PostStatusEnum.ACTIF
    )
    db.session.add(post)
    db.session.commit()
    return post

def get_feed_posts(user_id):
    """
    Récupère les posts à afficher dans le feed Tinder pour un utilisateur donné.
    Exclut :
      - Ses propres posts
      - Les posts sur lesquels il a déjà swipé
    """
    # Récupérer les IDs des posts déjà swipés
    swiped_post_ids = [s.post_id for s in Swipe.query.filter_by(swiper_id=user_id).all()]
    
    # Filtrer les posts
    query = Post.query.filter(
        Post.author_id != user_id,
        Post.status == PostStatusEnum.ACTIF,
        Post.id.notin_(swiped_post_ids) if swiped_post_ids else True
    ).order_by(Post.created_at.desc())
    
    return query.all()

def handle_swipe(swiper_id, post_id, direction):
    """
    Enregistre un swipe et vérifie s'il y a un match.
    """
    post = Post.query.get_or_404(post_id)
    
    # Créer le swipe
    swipe = Swipe(
        swiper_id=swiper_id,
        post_id=post_id,
        post_author_id=post.author_id,
        direction=SwipeDirectionEnum(direction)
    )
    db.session.add(swipe)
    
    match = None
    # Si c'est un LIKE, vérifier le match réciproque
    if direction == SwipeDirectionEnum.LIKE.value:
        # Existe-t-il un post de 'swiper_id' que 'post.author_id' a déjà LIKÉ ?
        reciprocal_swipe = Swipe.query.filter_by(
            swiper_id=post.author_id,
            post_author_id=swiper_id,
            direction=SwipeDirectionEnum.LIKE
        ).first()
        
        if reciprocal_swipe:
            # Match !
            match = Match(
                user1_id=swiper_id,
                user2_id=post.author_id,
                post_id=post_id
            )
            
            # Créer la conversation privée (M3)
            conv = conversation_service.create_private_conversation(swiper_id, post.author_id)
            match.conversation_id = str(conv.id)
            db.session.add(match)
            
    db.session.commit()
    return swipe, match

def get_user_posts(author_id):
    """
    Récupère tous les posts créés par un utilisateur spécifique.
    """
    return Post.query.filter_by(
        author_id=author_id,
        status=PostStatusEnum.ACTIF
    ).order_by(Post.created_at.desc()).all()

def get_post_by_id(post_id):
    """
    Récupère un post via son ID.
    """
    return Post.query.get_or_404(post_id)

def connect_to_post(user_id, post_id):
    """
    Connecte immédiatement un utilisateur à un post (LIKE direct)
    et crée une conversation avec l'auteur.
    """
    post = Post.query.get_or_404(post_id)
    if post.author_id == user_id:
        raise Exception("Vous ne pouvez pas vous connecter à votre propre poste.")

    # 1. Créer le swipe LIKE s'il n'existe pas
    existing_swipe = Swipe.query.filter_by(swiper_id=user_id, post_id=post_id).first()
    if not existing_swipe:
        swipe = Swipe(
            swiper_id=user_id,
            post_id=post_id,
            post_author_id=post.author_id,
            direction=SwipeDirectionEnum.LIKE
        )
        db.session.add(swipe)
    
    # 2. Créer le Match s'il n'existe pas
    match = Match.query.filter(
        Match.post_id == post_id,
        ((Match.user1_id == user_id) & (Match.user2_id == post.author_id)) |
        ((Match.user1_id == post.author_id) & (Match.user2_id == user_id))
    ).first()

    if not match:
        match = Match(
            user1_id=user_id,
            user2_id=post.author_id,
            post_id=post_id
        )
        db.session.add(match)
    
    # 3. Créer la conversation (M3)
    conv = conversation_service.create_private_conversation(user_id, post.author_id)
    match.conversation_id = str(conv.id)

    # 4. Ajouter un premier message automatique si la conversation est nouvelle
    from app.models.message import Message, MessageType
    from app.models.user import User
    me = User.query.get(user_id)
    
    # Vérifier s'il y a déjà des messages
    existing_msg = Message.query.filter_by(conversation_id=conv.id).first()
    if not existing_msg:
        intro = f"Bonjour ! {me.prenom} est intéressé(e) par votre annonce : \"{post.titre}\"."
        system_msg = Message(
            conversation_id=conv.id,
            sender_id=user_id,
            contenu=intro,
            type_message=MessageType.TEXTE
        )
        db.session.add(system_msg)
    
    db.session.commit()
    return conv
