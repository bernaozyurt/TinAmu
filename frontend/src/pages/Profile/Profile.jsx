import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import ConnectionRequests from './ConnectionRequests';
import './Profile.css';

const getFullUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('http')) return url;
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    const BASE_URL = API_URL.replace('/api', '');
    return `${BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
};

const Profile = () => {
    const { id } = useParams();
    const [user, setUser] = useState(null);

    const [quizzes, setQuizzes] = useState([]);
    const [resources, setResources] = useState([]);
    const [posts, setPosts] = useState([]);
    const [activeTab, setActiveTab] = useState('quiz');
    const [pendingRequests, setPendingRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const isMe = !id || id === 'me';
    const targetId = isMe ? 'me' : id;

    useEffect(() => {
        const fetchProfileData = async () => {
            console.log("Fetching profile data for:", id || 'me');
            setLoading(true);
            setError(null);
            try {
                const token = localStorage.getItem('access_token');
                if (!token) {
                    console.error("No access token found");
                    setError("Session expirée. Veuillez vous reconnecter.");
                    setLoading(false);
                    return;
                }
                const config = { headers: { Authorization: `Bearer ${token}` } };

                // Get User Info
                const endpoint = isMe ? `${import.meta.env.VITE_API_URL}/auth/me` : `${import.meta.env.VITE_API_URL}/users/${id}`;
                console.log("Endpoint:", endpoint);
                const userRes = await axios.get(endpoint, config);
                const userData = userRes.data;
                console.log("User data:", userData);
                setUser(userData);

                if (!userData || !userData.id) {
                    throw new Error("Données utilisateur invalides");
                }

                // Get User's Quizzes
                console.log("Fetching quizzes for:", userData.id);
                const quizRes = await axios.get(`${import.meta.env.VITE_API_URL}/quiz?author_id=${userData.id}`, config);
                setQuizzes(quizRes.data?.quizzes || []);

                // Get User's Resources
                console.log("Fetching resources for:", userData.id);
                const resRes = await axios.get(`${import.meta.env.VITE_API_URL}/resources?created_by=${userData.id}`, config);
                setResources(resRes.data?.resources || []);

                // Get User's Posts
                console.log("Fetching posts for:", userData.id);
                const postsRes = await axios.get(`${import.meta.env.VITE_API_URL}/feed/users/${userData.id}`, config);
                setPosts(Array.isArray(postsRes.data) ? postsRes.data : []);

                // Get Pending Requests if isMe
                if (isMe) {
                    const reqRes = await axios.get(`${import.meta.env.VITE_API_URL}/feed/requests`, config);
                    setPendingRequests(reqRes.data || []);
                }

                console.log("All data fetched successfully");
                setLoading(false);
            } catch (err) {
                console.error("Error fetching profile:", err);
                const msg = err.response?.data?.message || err.message || "Impossible de charger le profil.";
                setError(msg);
                setLoading(false);
            }
        };

        fetchProfileData();
    }, [id, isMe]);

    if (loading) return <div className="loading">Chargement du profil...</div>;
    if (error) return <div className="error-message">{error}</div>;
    if (!user) return <div className="error-message">Utilisateur introuvable.</div>;

    return (
        <div className="profile-container">
            <header className="profile-header glass">
                <div className="profile-info">
                    <div className="avatar-wrapper">
                        <img
                            src={getFullUrl(user.avatar_url) || `https://ui-avatars.com/api/?name=${user.prenom}+${user.nom}&background=random`}
                            alt={`${user.prenom} ${user.nom}`}
                            className="profile-avatar"
                        />
                        <div className="status-indicator online"></div>
                    </div>
                    <div className="profile-text">
                        <h1>{user.prenom} {user.nom}</h1>
                        <p className="university">Université TinAMU • {user.niveau}</p>
                        <p className="bio">{user.bio || "Aucune bio renseignée."}</p>
                    </div>
                    {isMe && (
                        <button className="edit-profile-btn glass">Éditer le profil</button>
                    )}
                </div>
            </header>

            <div className="stats-grid">
                <div className="stat-card glass aide">
                    <div className="stat-icon">🤝</div>
                    <div className="stat-details">
                        <span className="stat-label">Aide</span>
                        <span className="stat-value">{user.score_aide}</span>
                        <span className="stat-rank">Top 10%</span>
                    </div>
                </div>
                <div className="stat-card glass quiz">
                    <div className="stat-icon">📝</div>
                    <div className="stat-details">
                        <span className="stat-label">Quiz</span>
                        <span className="stat-value">{user.score_quiz} pts</span>
                        <div className="progress-bar">
                            <div className="progress" style={{ width: '75%' }}></div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="profile-content glass">
                <nav className="content-tabs">
                    <button
                        className={`tab-btn ${activeTab === 'quiz' ? 'active' : ''}`}
                        onClick={() => setActiveTab('quiz')}
                    >
                        Mes Quiz ({quizzes.length})
                    </button>
                    <button
                        className={`tab-btn ${activeTab === 'resources' ? 'active' : ''}`}
                        onClick={() => setActiveTab('resources')}
                    >
                        Mes Ressources ({resources.length})
                    </button>
                    <button
                        className={`tab-btn ${activeTab === 'posts' ? 'active' : ''}`}
                        onClick={() => setActiveTab('posts')}
                    >
                        Mes Postes ({posts.length})
                    </button>
                    {isMe && (
                        <button
                            className={`tab-btn ${activeTab === 'requests' ? 'active' : ''}`}
                            onClick={() => setActiveTab('requests')}
                        >
                            Demandes {pendingRequests.length > 0 && <span className="tab-badge">{pendingRequests.length}</span>}
                        </button>
                    )}
                </nav>

                <div className="tab-pane">
                    {activeTab === 'quiz' && (
                        <div className="item-list">
                            {quizzes && quizzes.length > 0 ? quizzes.map(quiz => (
                                <Link to={`/quiz/${quiz.id}`} key={quiz.id} className="profile-item glass">
                                    <div className="item-info">
                                        <h3>{quiz.title}</h3>
                                        <p>{quiz.difficulty} • {quiz.questions_count} questions</p>
                                    </div>
                                    <span className="arrow">→</span>
                                </Link>
                            )) : <p className="empty-msg">Aucun quiz créé pour le moment.</p>}
                        </div>
                    )}

                    {activeTab === 'resources' && (
                        <div className="item-list">
                            {resources && resources.length > 0 ? resources.map(res => (
                                <Link to={`/resources/${res.id}`} key={res.id} className="profile-item glass">
                                    <div className="item-info">
                                        <h3>{res.title}</h3>
                                        <p>{res.file_type} • {res.matiere || 'Général'}</p>
                                    </div>
                                    <span className="arrow">→</span>
                                </Link>
                            )) : <p className="empty-msg">Aucune ressource partagée pour le moment.</p>}
                        </div>
                    )}

                    {activeTab === 'posts' && (
                        <div className="item-list">
                            {posts && posts.length > 0 ? posts.map(post => (
                                <div key={post.id} className="profile-item post-item glass">
                                    <div className="item-info">
                                        <div className="post-header-mini">
                                            <span className={`post-type-badge ${(post.type || '').toLowerCase().replace('_', '-')}`}>
                                                {post.type}
                                            </span>
                                            <span className="post-topic">{post.thematique}</span>
                                        </div>
                                        <h3>{post.titre}</h3>
                                        <p className="post-preview">
                                            {post.contenu && post.contenu.length > 100
                                                ? `${post.contenu.substring(0, 100)}...`
                                                : post.contenu}
                                        </p>
                                    </div>
                                    <Link to={`/feed/post/${post.id}`} className="view-btn">Voir</Link>
                                </div>
                            )) : <p className="empty-msg">Aucun poste créé pour le moment.</p>}
                        </div>
                    )}

                    {activeTab === 'requests' && isMe && (
                        <ConnectionRequests />
                    )}
                </div>
            </div>
        </div>
    );
};

export default Profile;
