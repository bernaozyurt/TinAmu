import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import MessagesPage from './components/Messages/MessagesPage';
import SearchPage from './components/Search/SearchPage';
import Login from './pages/Login/Login';
import Register from './pages/Register/Register';
import NotFound from './pages/NotFound/NotFound';
import Feed from './pages/Feed/Feed';
import ErrorPage from './pages/ErrorPage/ErrorPage';

// ── M2 : Quiz ──
import QuizList from './pages/Quiz/QuizList';
import QuizPlay from './pages/Quiz/QuizPlay';
import QuizResult from './pages/Quiz/QuizResult';
import QuizCreate from './pages/Quiz/QuizCreate';
import Leaderboard from './pages/Quiz/Leaderboard';
import Profile from './pages/Profile/Profile';

// ── M2 : Ressources ──
import ResourceList from './pages/Resources/ResourceList';
import ResourceUpload from './pages/Resources/ResourceUpload';
import ResourceDetail from './pages/Resources/ResourceDetail';

// ── M4 : Feed Custom ──
import PostDetail from './pages/Feed/PostDetail';

/**
 * App — Configuration du routing principal.
 */
function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Routes publiques (M1) */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/404" element={<NotFound />} />
        <Route path="/error" element={<ErrorPage />} />

        {/* Routes protégées avec layout */}
        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route path="/" element={<Navigate to="/feed" replace />} />

            {/* Feed (M1) */}
            <Route path="/feed" element={<Feed />} />
            <Route path="/feed/post/:id" element={<PostDetail />} />

            {/* Quiz (M2) */}
            <Route path="/quiz" element={<QuizList />} />
            <Route path="/quiz/create" element={<QuizCreate />} />
            <Route path="/quiz/leaderboard" element={<Leaderboard />} />
            <Route path="/quiz/:id" element={<QuizPlay />} />
            <Route path="/quiz/:id/result" element={<QuizResult />} />

            {/* Ressources (M2) */}
            <Route path="/resources" element={<ResourceList />} />
            <Route path="/resources/upload" element={<ResourceUpload />} />
            <Route path="/resources/:id" element={<ResourceDetail />} />

            {/* Messagerie & Recherche (M3) */}
            <Route path="/messages" element={<MessagesPage />} />
            <Route path="/search" element={<SearchPage />} />

            {/* Profil (M4) */}
            <Route path="/profile" element={<Profile />} />
            <Route path="/profile/:id" element={<Profile />} />
          </Route >
        </Route >

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/404" replace />} />
      </Routes >
    </BrowserRouter >
  );
}

export default App;
