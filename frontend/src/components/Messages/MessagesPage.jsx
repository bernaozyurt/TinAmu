/**
 * Page Messagerie — Liste des conversations + zone de chat.
 * Issue #40 : Page Messagerie React (Liste + Chat temps réel).
 */
import { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
    fetchConversations,
    fetchMessages,
    sendNewMessage,
    setActiveConversation,
    addRealtimeMessage,
    editMessageAsync,
    deleteMessageAsync,
    markAsReadAsync,
} from '../../store/slices/messagingSlice';
import {
    connectSocket,
    authenticateSocket,
    joinConversation,
    onNewMessage,
    offNewMessage,
    disconnectSocket,
} from '../../services/socketService';
import CreateGroupModal from './CreateGroupModal';
import ManageGroupModal from './ManageGroupModal';
import './MessagesPage.css';

function MessagesPage() {
    const dispatch = useDispatch();
    const { conversations, activeConversation, messages, loading } = useSelector(s => s.messaging);
    const { user } = useSelector(s => s.auth);
    const [newMsg, setNewMsg] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [showCreateGroup, setShowCreateGroup] = useState(false);
    const [showManageGroup, setShowManageGroup] = useState(false);
    const [editingMsg, setEditingMsg] = useState(null);
    const messagesEndRef = useRef(null);

    // Charger les conversations au montage
    useEffect(() => {
        dispatch(fetchConversations());
        connectSocket();
        authenticateSocket();

        return () => {
            offNewMessage();
            disconnectSocket();
        };
    }, [dispatch]);

    // Sélection automatique si un convId est présent dans l'URL
    useEffect(() => {
        const queryParams = new URLSearchParams(window.location.search);
        const convId = queryParams.get('convId');
        if (convId && conversations.length > 0) {
            const conv = conversations.find(c => String(c.id) === String(convId));
            if (conv) {
                dispatch(setActiveConversation(conv));
            }
        }
    }, [conversations, dispatch]);

    // Écouter les messages en temps réel
    useEffect(() => {
        onNewMessage((msg) => {
            dispatch(addRealtimeMessage(msg));
            // Si on est sur la conversation active, on marque comme lu
            if (activeConversation && msg.conversation_id === activeConversation.id && msg.sender_id !== user?.id) {
                dispatch(markAsReadAsync({ convId: activeConversation.id }));
            }
        });
        return () => offNewMessage();
    }, [dispatch, activeConversation, user]);

    // Charger les messages quand on sélectionne une conversation
    useEffect(() => {
        if (activeConversation) {
            dispatch(fetchMessages({ convId: activeConversation.id }));
            joinConversation(activeConversation.id);
            dispatch(markAsReadAsync({ convId: activeConversation.id }));
        }
    }, [activeConversation, dispatch]);

    // Auto-scroll vers le bas
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSend = (e) => {
        e.preventDefault();
        if (!newMsg.trim() || !activeConversation) return;

        if (editingMsg) {
            dispatch(editMessageAsync({
                convId: activeConversation.id,
                msgId: editingMsg.id,
                contenu: newMsg.trim()
            }));
            setEditingMsg(null);
        } else {
            dispatch(sendNewMessage({ convId: activeConversation.id, contenu: newMsg.trim() }));
        }
        setNewMsg('');
    };

    const handleStartEdit = (msg) => {
        if (msg.is_deleted) return;
        setEditingMsg(msg);
        setNewMsg(msg.contenu);
    };

    const handleCancelEdit = () => {
        setEditingMsg(null);
        setNewMsg('');
    };

    const handleDelete = (msgId) => {
        if (window.confirm('Supprimer ce message ?')) {
            dispatch(deleteMessageAsync({ convId: activeConversation.id, msgId }));
        }
    };

    const getConversationName = (conv) => {
        if (conv.nom) return conv.nom;
        if (conv.type === 'GENERALE') return `💬 ${conv.niveau}`;
        if (conv.type === 'PRIVEE' && conv.members?.length) {
            const other = conv.members.find(m => m.user_id !== user?.id);
            if (other && other.user) return `${other.user.prenom} ${other.user.nom}`;
            return other ? `Conversation privée` : 'Privée';
        }
        return `Conversation #${conv.id}`;
    };

    const getConversationIcon = (conv) => {
        if (conv.type === 'GENERALE') return '🎓';
        if (conv.type === 'PRIVEE') return '💬';
        return '👥';
    };

    const filteredConversations = conversations.filter(c => {
        const name = getConversationName(c).toLowerCase();
        return name.includes(searchTerm.toLowerCase());
    });

    const formatTime = (iso) => {
        if (!iso) return '';
        const d = new Date(iso);
        return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <div className="messages-page">
            {/* Sidebar conversations */}
            <aside className="conversations-panel">
                <div className="conversations-header">
                    <h2>Messages</h2>
                    <button className="btn-new-group" onClick={() => setShowCreateGroup(true)}>
                        + Groupe
                    </button>
                </div>

                <div className="conversations-search">
                    <input
                        type="text"
                        placeholder="Rechercher une conversation..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                    />
                </div>

                <div className="conversations-list">
                    {loading && <div className="conv-loading">Chargement...</div>}
                    {filteredConversations.length === 0 && !loading && (
                        <div className="conv-empty">Aucune conversation</div>
                    )}
                    {filteredConversations.map(conv => (
                        <div
                            key={conv.id}
                            className={`conv-item ${activeConversation?.id === conv.id ? 'active' : ''}`}
                            onClick={() => dispatch(setActiveConversation(conv))}
                        >
                            <div className="conv-icon">{getConversationIcon(conv)}</div>
                            <div className="conv-info">
                                <div className="conv-name">{getConversationName(conv)}</div>
                                <div className="conv-preview">
                                    {conv.last_message?.contenu?.slice(0, 40) || 'Aucun message'}
                                </div>
                            </div>
                            {conv.last_message && (
                                <div className="conv-time">{formatTime(conv.last_message.created_at)}</div>
                            )}
                        </div>
                    ))}
                </div>
            </aside>

            {/* Zone de chat */}
            <main className="chat-panel">
                {!activeConversation ? (
                    <div className="chat-empty">
                        <div className="chat-empty-icon">💬</div>
                        <h3>Sélectionnez une conversation</h3>
                        <p>Choisissez une conversation pour commencer à discuter</p>
                    </div>
                ) : (
                    <>
                        <div className="chat-header">
                            <div className="chat-header-icon">{getConversationIcon(activeConversation)}</div>
                            <div className="chat-header-info">
                                <h3>{getConversationName(activeConversation)}</h3>
                                <span className="chat-header-members">
                                    {activeConversation.members?.length || 0} membre(s)
                                </span>
                            </div>
                            {activeConversation.type === 'GROUPE_PERSO' && activeConversation.members?.some(m => m.user_id === user?.id && m.role === 'ADMIN') && (
                                <button className="btn-manage-group" onClick={() => setShowManageGroup(true)}>
                                    ⚙️ Gérer
                                </button>
                            )}
                        </div>

                        <div className="chat-messages">
                            {[...messages].reverse().map(msg => (
                                <div
                                    key={msg.id}
                                    className={`message ${msg.sender_id === user?.id ? 'sent' : 'received'} ${msg.is_deleted ? 'deleted' : ''}`}
                                >
                                    {msg.sender && msg.sender_id !== user?.id && (
                                        <div className="message-sender">{msg.sender.prenom}</div>
                                    )}
                                    <div className="message-bubble">
                                        <div className="message-content">
                                            <p>{msg.contenu}</p>
                                            {msg.sender_id === user?.id && !msg.is_deleted && (
                                                <div className="message-actions">
                                                    <button onClick={() => handleStartEdit(msg)} title="Modifier">✏️</button>
                                                    <button onClick={() => handleDelete(msg.id)} title="Supprimer">🗑️</button>
                                                </div>
                                            )}
                                        </div>
                                        <div className="message-footer">
                                            <span className="message-time">
                                                {msg.updated_at !== msg.created_at && !msg.is_deleted && 'Modifié • '}
                                                {formatTime(msg.created_at)}
                                            </span>
                                            {msg.sender_id === user?.id && !msg.is_deleted && (
                                                <span className={`message-status ${msg.is_read ? 'read' : ''}`}>
                                                    {msg.is_read ? '✓✓ Lu' : '✓ Envoyé'}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                            <div ref={messagesEndRef} />
                        </div>

                        <form className="chat-input" onSubmit={handleSend}>
                            {editingMsg && (
                                <div className="edit-indicator">
                                    Édition en cours... <button type="button" onClick={handleCancelEdit}>Annuler</button>
                                </div>
                            )}
                            <div className="input-wrapper">
                                <input
                                    type="text"
                                    placeholder={editingMsg ? "Modifier votre message..." : "Écrivez un message..."}
                                    value={newMsg}
                                    onChange={e => setNewMsg(e.target.value)}
                                    autoFocus
                                />
                                <button type="submit" disabled={!newMsg.trim()}>
                                    {editingMsg ? 'Mettre à jour' : 'Envoyer'}
                                </button>
                            </div>
                        </form>
                    </>
                )}
            </main>

            {showCreateGroup && (
                <CreateGroupModal onClose={() => setShowCreateGroup(false)} />
            )}

            {showManageGroup && activeConversation && (
                <ManageGroupModal
                    conversation={activeConversation}
                    onClose={() => setShowManageGroup(false)}
                />
            )}
        </div>
    );
}

export default MessagesPage;
