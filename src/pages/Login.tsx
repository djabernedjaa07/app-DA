import { useState } from 'react';
import { signInWithPopup, GoogleAuthProvider, setPersistence, browserLocalPersistence } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { LogIn } from 'lucide-react';

export default function Login() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      await setPersistence(auth, browserLocalPersistence);
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      console.error(err);
      setError('Erreur d\'authentification. Veuillez réessayer.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen w-full flex items-center justify-center bg-slate-100 font-sans text-slate-800 antialiased overflow-hidden">
      <div className="max-w-sm w-full space-y-6 p-8 bg-white rounded-lg shadow border border-slate-200 mx-4">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 bg-blue-600 text-white rounded flex items-center justify-center font-bold text-xl">
            G
          </div>
          <h2 className="mt-4 text-xl font-bold text-slate-900 tracking-tight">
            GEST-DA
          </h2>
          <p className="mt-1 text-xs text-slate-500 uppercase tracking-widest font-bold">
            Achats Internes
          </p>
        </div>
        
        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded text-xs px-4 text-center font-medium border border-red-200">
            {error}
          </div>
        )}

        <button
          onClick={handleLogin}
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded shadow-sm text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 transition-colors"
        >
          <LogIn className="w-4 h-4" />
          <span>{loading ? 'Connexion en cours...' : 'Se connecter avec Google'}</span>
        </button>
      </div>
    </div>
  );
}
