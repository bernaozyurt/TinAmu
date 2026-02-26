import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import './PostDetail.css';

const PostDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user: currentUser } = useSelector(state => state.auth);
    const [post, setPost] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [connecting, setConnecting] = useState(false);
    const [connected, setConnected] = useState(false);
    const [matchStatus, setMatchStatus] = useState(null); // 'PENDING', 'ACCEPTED', etc.

    useEffect(() => {
        const fetchPost = async () => {
            setLoading(true);
            try {
                const response = await api.get(`/feed/posts/${id}`);
                const data = response.data;
                setPost(data);
                if (data.match_status) {
                    setMatchStatus(data.match_status);
                }
                setLoading(false);
            } catch (err) {
                console.error("Error fetching post detail:", err);
                setError(err.response?.data?.message || "Impossible de charger le détail du post.");
                setLoading(false);
            }
        };

        if (id) fetchPost();
    }, [id]);

    const handleConnect = async () => {
        setConnecting(true);
        try {
            const response = await api.post(`/feed/posts/${id}/connect`);
            const match = response.data.match;
            setMatchStatus(match.status);
            setConnected(true);
            setConnecting(false);

            // Ne pas rediriger immédiatement si c'est seulement PENDING
            if (match.status === 'ACCEPTED') {
                const convId = match.conversation_id;
                setTimeout(() => {
                    navigate(`/messages?convId=${convId}`);
                }, 1500);
            }
        } catch (err) {
            console.error("Error connecting to post:", err);
            setError(err.response?.data?.message || "Erreur lors de la connexion.");
            setConnecting(false);
        }
    };

    if (loading) return <div className="loading-container glass">Chargement du post...</div>;
    if (error) return <div className="error-container glass">{error}</div>;
    if (!post) return <div className="error-container glass">Post introuvable.</div>;

    const postTypeClass = post.type.toLowerCase().replace('_', '-');

    return (
        <div className="post-detail-container">
            <header className="post-detail-header">
                <button onClick={() => navigate(-1)} className="back-btn glass">← Retour</button>
                <div className={`post-type-badge ${postTypeClass}`}>{post.type}</div>
            </header>

            <article className="post-detail-content glass">
                <div className="author-card">
                    <img
                        src={post.author.avatar_url || `https://ui-avatars.com/api/?name=${post.author.prenom}+${post.author.nom}&background=random`}
                        alt={post.author.prenom}
                        className="author-avatar"
                    />
                    <div className="author-info">
                        <h3>{post.author.prenom} {post.author.nom}</h3>
                        <p>{post.author.niveau} • {post.author.specialite || 'Général'}</p>
                    </div>
                </div>

                <div className="post-body">
                    <h1 className="post-title">{post.titre}</h1>
                    <div className="post-meta">
                        <span className="post-topic">#{post.thematique}</span>
                        <span className="post-date">{new Date(post.created_at).toLocaleDateString()}</span>
                    </div>
                    <p className="post-text">{post.contenu}</p>

                    {post.tags && post.tags.length > 0 && (
                        <div className="post-tags">
                            {post.tags.map(tag => (
                                <span key={tag} className="tag">#{tag}</span>
                            ))}
                        </div>
                    )}
                </div>

                <div className="post-actions">
                    {currentUser?.id === post.author_id ? (
                        <div className="own-post-indicator glass">
                            C'est votre annonce
                        </div>
                    ) : (
                        <button
                            className={`contact-btn ${connected || matchStatus ? 'connected' : ''}`}
                            onClick={handleConnect}
                            disabled={connecting || connected || matchStatus}
                        >
                            {connecting ? 'Connexion...' :
                                matchStatus === 'ACCEPTED' ? '👍 Match & Discussion !' :
                                    (connected || matchStatus === 'PENDING') ? '📩 Demande envoyée' :
                                        '❤️ Connecter'}
                        </button>
                    )}
                </div>
            </article>
        </div>
    );
};

export default PostDetail;
