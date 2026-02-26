/**
 * Composant CreateGroupModal — Créer un groupe personnel.
 * Issue #43 : Groupes personnels.
 */
import { useState, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { createGroup } from '../../store/slices/messagingSlice';
import { searchUsers, getAcceptedMatches } from '../../services/searchService';
import './GroupModal.css';

function CreateGroupModal({ onClose }) {
    const dispatch = useDispatch();
    const [groupName, setGroupName] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [suggestions, setSuggestions] = useState([]);
    const [selectedMembers, setSelectedMembers] = useState([]);
    const [loading, setLoading] = useState(false);

    // Charger les suggestions au montage (matchs acceptés)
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

    const addMember = (user) => {
        if (!selectedMembers.find(m => m.id === user.id)) {
            setSelectedMembers(prev => [...prev, user]);
        }
        setSearchTerm('');
        setSearchResults([]);
    };

    const removeMember = (userId) => {
        setSelectedMembers(prev => prev.filter(m => m.id !== userId));
    };

    // Filtrage pour ne pas montrer ceux déjà sélectionnés
    const visibleResults = searchResults.filter(u => !selectedMembers.find(m => m.id === u.id));
    const visibleSuggestions = suggestions.filter(u => !selectedMembers.find(m => m.id === u.id));

    const handleCreate = async () => {
        if (!groupName.trim() || selectedMembers.length === 0) return;
        setLoading(true);
        try {
            await dispatch(createGroup({
                nom: groupName.trim(),
                memberIds: selectedMembers.map(m => m.id),
            })).unwrap();
            onClose();
        } catch {
            setLoading(false);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>👥 Créer un groupe</h3>
                    <button className="modal-close" onClick={onClose}>✕</button>
                </div>

                <div className="modal-body">
                    <label className="modal-label">Nom du groupe</label>
                    <input
                        type="text"
                        placeholder="Ex: Projet TinAMU, Révisions L2..."
                        value={groupName}
                        onChange={e => setGroupName(e.target.value)}
                        className="modal-input"
                        autoFocus
                    />

                    <label className="modal-label">Membres (amis & recherche)</label>
                    <input
                        type="text"
                        placeholder="Rechercher par nom ou prénom..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="modal-input"
                    />

                    {/* Résultats de recherche */}
                    {searchTerm.length >= 2 && visibleResults.length > 0 && (
                        <div className="search-dropdown">
                            <div className="dropdown-section">Résultats</div>
                            {visibleResults.map(user => (
                                <div key={user.id} className="dropdown-item" onClick={() => addMember(user)}>
                                    <div className="dropdown-avatar">
                                        {user.prenom[0]}{user.nom[0]}
                                    </div>
                                    <span>{user.prenom} {user.nom}</span>
                                    <span className="dropdown-niveau">{user.niveau}</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Suggestions si pas de recherche en cours */}
                    {searchTerm.length < 2 && visibleSuggestions.length > 0 && (
                        <div className="suggestions-list">
                            <div className="dropdown-section">Tes Matchs (Suggestions)</div>
                            {visibleSuggestions.map(user => (
                                <div key={user.id} className="dropdown-item" onClick={() => addMember(user)}>
                                    <div className="dropdown-avatar">
                                        {user.prenom[0]}{user.nom[0]}
                                    </div>
                                    <div className="item-details">
                                        <span className="item-name">{user.prenom} {user.nom}</span>
                                        <span className="item-meta">{user.niveau} • {user.specialite || 'Étudiant'}</span>
                                    </div>
                                    <button className="btn-add-mini">+</button>
                                </div>
                            ))}
                        </div>
                    )}

                    {selectedMembers.length > 0 && (
                        <div className="selected-members">
                            <div className="dropdown-section">Sélectionnés</div>
                            <div className="chips-container">
                                {selectedMembers.map(m => (
                                    <div key={m.id} className="member-chip">
                                        <span>{m.prenom} {m.nom}</span>
                                        <button onClick={() => removeMember(m.id)}>✕</button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <div className="modal-footer">
                    <button className="btn-cancel" onClick={onClose}>Annuler</button>
                    <button
                        className="btn-create"
                        onClick={handleCreate}
                        disabled={!groupName.trim() || selectedMembers.length === 0 || loading}
                    >
                        {loading ? 'Création...' : `Créer (${selectedMembers.length} membre${selectedMembers.length > 1 ? 's' : ''})`}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default CreateGroupModal;
