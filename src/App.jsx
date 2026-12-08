import { useEffect, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { FloatingControls, Footer, Sidebar, TopBar } from './components/Chrome.jsx';
import Home from './pages/Home.jsx';
import Updates from './pages/Updates.jsx';
import Works from './pages/Works.jsx';
import Services from './pages/Services.jsx';
import Delivered from './pages/Delivered.jsx';
import Contact from './pages/Contact.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Forgot from './pages/Forgot.jsx';
import Profile from './pages/Profile.jsx';
import Admin from './pages/Admin.jsx';
import DeveloperApi from './pages/DeveloperApi.jsx';
import SsoAuthorize from './pages/SsoAuthorize.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  return (
    <div className="app-shell">
      <TopBar onMenu={() => setMenuOpen(true)} />
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <main className="page">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/updates" element={<Updates />} />
          <Route path="/works" element={<Works kind="dev" />} />
          <Route path="/collab" element={<Works kind="collab" />} />
          <Route path="/services" element={<Services />} />
          <Route path="/delivered" element={<Delivered />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot" element={<Forgot />} />
          <Route path="/u/:username" element={<Profile />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/developer-api" element={<DeveloperApi />} />
          <Route path="/sso" element={<SsoAuthorize />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <FloatingControls />
    </div>
  );
}
