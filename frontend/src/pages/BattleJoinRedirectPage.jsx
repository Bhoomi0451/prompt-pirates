import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { battleService } from '../services/battleService';
import { extractErrorMessage } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';

export default function BattleJoinRedirectPage() {
  const { inviteCode } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    battleService
      .joinPrivateBattle(inviteCode)
      .then((res) => {
        if (active && res.battleId) {
          navigate(`/battle/${res.battleId}`, { replace: true });
        }
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err, 'Unable to join private battle'));
      });
    return () => {
      active = false;
    };
  }, [inviteCode, navigate]);

  if (error) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          {error}
        </div>
        <Link to="/battle" className="inline-block text-sm text-violet-400 hover:text-violet-300">
          ← Return to Battle Lobby
        </Link>
      </div>
    );
  }

  return <LoadingSpinner label="Joining private battle room..." />;
}
