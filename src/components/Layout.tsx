import { Link, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, FileText, Settings as SettingsIcon, LogOut, Plus, BarChart2, ShoppingCart } from 'lucide-react';
import { auth } from '../lib/firebase';
import { signOut } from 'firebase/auth';

export default function Layout() {
  const location = useLocation();
  
  const navigation = [
    { name: 'Tableau de bord', href: '/', icon: LayoutDashboard },
    { name: 'Demandes', href: '/requests', icon: FileText },
    { name: 'Suivi des Achats', href: '/tracking', icon: ShoppingCart },
    { name: 'Statistiques', href: '/statistics', icon: BarChart2 },
    { name: 'Configuration', href: '/settings', icon: SettingsIcon },
  ];

  const handleLogout = () => {
    signOut(auth);
  };

  return (
    <div className="flex h-screen w-full bg-slate-100 font-sans text-slate-800 antialiased overflow-hidden print:block print:h-auto print:overflow-visible print:bg-white text-clip">
      {/* Sidebar */}
      <aside className="w-56 bg-slate-900 text-white flex flex-col shrink-0 print:hidden">
        <div className="p-6 border-b border-slate-700">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-500 rounded flex items-center justify-center font-bold text-lg">
              G
            </div>
            <span className="font-semibold text-lg tracking-tight">GEST-DA</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-wider">Achats Internes</p>
        </div>
        
        <nav className="flex-1 p-3 space-y-1 mt-2">
          <Link
            to="/requests/new"
            className="flex items-center gap-3 p-2 bg-blue-600 hover:bg-blue-700 rounded text-sm font-medium text-white transition-colors mb-4"
          >
            <Plus className="w-4 h-4" />
            <span>Nouvelle Demande</span>
          </Link>
          <div className="pt-2 pb-2 px-2 text-[10px] uppercase text-slate-500 font-bold tracking-widest">Navigation</div>
          {navigation.map((item) => {
            const isActive = location.pathname === item.href || (item.href !== '/' && location.pathname.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                to={item.href}
                className={`flex items-center gap-3 p-2 rounded text-sm font-medium transition-colors ${
                  isActive 
                    ? 'bg-blue-600/10 text-blue-400' 
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 bg-slate-950">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 p-2 w-full rounded text-sm font-medium text-slate-300 hover:bg-slate-800 transition-colors"
          >
            <LogOut className="w-4 h-4 flex-shrink-0" />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden print:overflow-visible print:bg-white">
        {/* Top Header */}
        <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0 print:hidden">
          <div className="flex items-center gap-4">
            <h1 className="text-lg font-semibold text-slate-800">
              {location.pathname === '/' ? 'Tableau de Bord Opérationnel' : 
               location.pathname.startsWith('/requests') ? 'Gestion des Demandes' : 
               location.pathname.startsWith('/tracking') ? 'Exécution et Suivi' :
               location.pathname.startsWith('/statistics') ? 'Statistiques et Performance' :
               'Administration'}
            </h1>
            <div className="h-4 w-[1px] bg-slate-300"></div>
            <span className="text-sm text-slate-500">{auth.currentUser?.email || 'Utilisateur'}</span>
          </div>
        </header>

        {/* Content Area */}
        <div className="p-4 flex-1 overflow-y-auto print:p-0 print:overflow-visible">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
