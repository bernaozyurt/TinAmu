import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import './ConnectionRequests.css';

const ConnectionRequests = () => {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const API_URL = import.meta.env.VITE_API_URL;

    const getFullUrl = (url) => {
        if (!url) return null;
        if (url.startsWith('http')) return url;
        const BASE_URL = API_URL.replace('/api', '');
        return `${BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
    };

    useEffect(() => {
        fetchRequests();
    }, []);

    const fetchRequests = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('access_token');
            const res = await axios.get(`${API_URL}/feed/requests`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setRequests(res.data);
            setLoading(false);
        } catch (err) {
            setError("Impossible de charger les demandes.");
            setLoading(false);
        }
    };

    const handleRespond = async (matchId, status) => {
        try {
            const token = localStorage.getItem('access_token');
            await axios.post(`${API_URL}/feed/matches/${matchId}/respond`, { status }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            // Remove from list or update local state
            setRequests(prev => prev.filter(r => r.id !== matchId));

            if (status === 'ACCEPTED') {
                alert("Demande acceptée ! Vous pouvez maintenant discuter avec cette personne.");
            }
        } catch (err) {
            alert("Erreur lors de la réponse à la demande.");
        }
    };

    if (loading) return <div className="requests-loading">Chargement des demandes...</div>;
    if (error) return <div className="requests-error">{error}</div>;

    return (
        <div className="connection-requests">
            {requests.length === 0 ? (
                <div className="empty-requests glass">
                    <span className="icon">📨</span>
                    <p>Aucune demande de connexion en attente.</p>
                </div>
            ) : (
                <div className="requests-list">
                    {requests.map(req => (
                        <div key={req.id} className="request-card glass">
                            <div className="request-user">
                                <img
                                    src={getFullUrl(req.requester?.avatar_url) || `https://ui-avatars.com/api/?name=${req.requester?.prenom}+${req.requester?.nom}&background=random`}
                                    alt="Avatar"
                                    className="req-avatar"
                                />
                                <div className="request-info">
                                    <span className="req-name">{req.requester?.prenom} {req.requester?.nom}</span>
                                    <span className="req-meta">{req.requester?.niveau}</span>
                                </div>
                            </div>
                            <div className="request-body">
                                <p>Souhaite se connecter via votre annonce :</p>
                                <Link to={`/feed/post/${req.post_id}`} className="req-post-link">
                                    Voir l'annonce
                                </Link>
                            </div>
                            <div className="request-actions">
                                <button
                                    className="btn-accept"
                                    onClick={() => handleRespond(req.id, 'ACCEPTED')}
                                >
                                    Accepter
                                </button>
                                <button
                                    className="btn-reject"
                                    onClick={() => handleRespond(req.id, 'REJECTED')}
                                >
                                    Refuser
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default ConnectionRequests;
