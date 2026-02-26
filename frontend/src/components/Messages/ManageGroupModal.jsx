import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { updateGroupAsync } from '../../store/slices/messagingSlice';
import { searchUsers, getAcceptedMatches } from '../../services/searchService';
import './GroupModal.css';

function ManageGroupModal({ conversation, onClose }) {
    const dispatch = useDispatch();
    const { user: currentUser } = useSelector(s => s.auth);
    const [groupName, setGroupName] = useState(conversation.nom || '');
    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [suggestions, setSuggestions] = useState([]);
    const [loading, setLoading] = useState(false);

    // Charger les suggestions au montage
    useEffect(() => {
        getAcceptedMatches().then(setSuggestions).catch(() => { });
    }, []);

    useEffect(() => {
        if (searchTerm.length < 2) {
            setSearchResults([]);
            return;
        }
        const timer = setTimeout(async () => {
            try {
                const data = await searchUsers({ q: searchTerm });
                setSearchResults(data.users);
            } catch { /* ignore */ }
        }, 300);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    const handleAddMember = async (user) => {
        try {
            await dispatch(updateGroupAsync({
                convId: conversation.id,
                data: { add_members: [user.id] }
            })).unwrap();
            setSearchTerm('');
            setSearchResults([]);
        } catch (err) {
            alert(err);
        }
    };

    const handleRemoveMember = async (userId) => {
        if (userId === currentUser.id) {
            if (!window.confirm("Voulez-vous vraiment quitter ce groupe ?")) return;
        } else {
            if (!window.confirm("Retirer ce membre du groupe ?")) return;
        }

        try {
            await dispatch(updateGroupAsync({
                convId: conversation.id,
                data: { remove_members: [userId] }
            })).unwrap();
            if (userId === currentUser.id) {
                onClose();
            }
        } catch (err) {
            alert(err);
        }
    };

    const handleUpdateName = async () => {
        if (!groupName.trim() || groupName === conversation.nom) return;
        try {
            await dispatch(updateGroupAsync({
                convId: conversation.id,
                data: { nom: groupName.trim() }
            })).unwrap();
        } catch (err) {
            alert(err);
        }
    };

    // Filtrer pour ne pas suggérer ceux déjà membres
    const isAlreadyMember = (userId) => conversation.members.some(m => m.user_id === userId);

    const visibleResults = searchResults.filter(u => !isAlreadyMember(u.id));
    const visibleSuggestions = suggestions.filter(u => !isAlreadyMember(u.id));

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>⚙️ Gérer le groupe</h3>
                    <button className="modal-close" onClick={onClose}>✕</button>
                </div>

                <div className="modal-body">
                    <label className="modal-label">Nom du groupe</label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                        <input
                            type="text"
                            value={groupName}
                            onChange={e => setGroupName(e.target.value)}
                            className="modal-input"
                        />
                        <button
                            className="btn-create"
                            onClick={handleUpdateName}
                            disabled={!groupName.trim() || groupName === conversation.nom}
                            style={{ padding: '8px 16px', marginTop: 0 }}
                        >
                            OK
                        </button>
                    </div>

                    <label className="modal-label">Membres actuels ({conversation.members.length})</label>
                    <div className="suggestions-list" style={{ maxHeight: '150px', marginBottom: '16px' }}>
                        {conversation.members.map(m => (
                            <div key={m.id} className="dropdown-item">
                                <div className="dropdown-avatar">
                                    {m.user?.prenom?.[0] || '?'}{m.user?.nom?.[0] || '?'}
                                </div>
                                <div className="item-details">
                                    <span className="item-name">{m.user?.prenom} {m.user?.nom}</span>
                                    <span className="item-meta">{m.role === 'ADMIN' ? '👑 Admin' : 'Membre'}</span>
                                </div>
                                {m.role !== 'ADMIN' && (
                                    <button
                                        className="btn-remove-mini"
                                        onClick={() => handleRemoveMember(m.user_id)}
                                        title="Retirer"
                                    >
                                        ✕
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>

                    <label className="modal-label">Ajouter un membre</label>
                    <input
                        type="text"
                        placeholder="Rechercher..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="modal-input"
                    />

                    {/* Résultats de recherche */}
                    {searchTerm.length >= 2 && (
                        <div className="search-dropdown">
                            <div className="dropdown-section">Résultats</div>
                            {visibleResults.map(user => (
                                <div key={user.id} className="dropdown-item" onClick={() => handleAddMember(user)}>
                                    <div className="dropdown-avatar">
                                        {user.prenom[0]}{user.nom[0]}
                                    </div>
                                    <span>{user.prenom} {user.nom}</span>
                                    <button className="btn-add-mini" style={{ marginLeft: 'auto' }}>+</button>
                                </div>
                            ))}
                            {visibleResults.length === 0 && <div className="dropdown-item">Aucun résultat</div>}
                        </div>
                    )}

                    {/* Suggestions */}
                    {searchTerm.length < 2 && visibleSuggestions.length > 0 && (
                        <div className="suggestions-list">
                            <div className="dropdown-section">Suggestions (Matchs)</div>
                            {visibleSuggestions.map(user => (
                                <div key={user.id} className="dropdown-item" onClick={() => handleAddMember(user)}>
                                    <div className="dropdown-avatar">
                                        {user.prenom[0]}{user.nom[0]}
                                    </div>
                                    <div className="item-details">
                                        <span className="item-name">{user.prenom} {user.nom}</span>
                                        <span className="item-meta">{user.niveau}</span>
                                    </div>
                                    <button className="btn-add-mini">+</button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default ManageGroupModal;
