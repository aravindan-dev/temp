import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import ServingDome from '../components/ServingDome';
import ritOneLogo from '../assets/rit-one-emblem.png';
import './NotFoundScreen.css';

export default function NotFoundScreen() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [replay, setReplay] = useState(0);

  return (
    <div className="container missing-page">
      <div className="missing-brand">
        <img src={ritOneLogo} width="42" height="24" alt="" /> RIT ONE
      </div>
      <section className="missing-content" aria-labelledby="missing-title">
        <div className="missing-illustration">
          <ServingDome key={replay} />
          <button
            type="button"
            aria-label="Replay serving dish animation"
            onClick={() => setReplay(value => value + 1)}
          />
        </div>
        <h1 id="missing-title"><span>404 — </span>Page not found</h1>
        <p>This page isn’t on the menu.<br />The link may have changed or expired.</p>
        <button
          className="missing-return"
          onClick={() => navigate(user ? '/' : '/login', { replace: true })}
        >
          {user ? 'Back to menu' : 'Go to sign in'}
          <ArrowRight size={19} aria-hidden="true" />
        </button>
      </section>
    </div>
  );
}
