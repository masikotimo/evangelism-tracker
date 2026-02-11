import { useState } from 'react';
import { Dashboard } from './components/Dashboard';
import { AddSoulForm } from './components/AddSoulForm';
import { FollowUpTracking } from './components/FollowUpTracking';
import { BulkUpload } from './components/BulkUpload';
import { Reports } from './components/Reports';
import { Setup } from './components/Setup';
import {
  LayoutDashboard,
  UserPlus,
  Users,
  Upload,
  BarChart3,
  Settings,
  Heart,
} from 'lucide-react';

type View =
  | 'dashboard'
  | 'add-soul'
  | 'follow-up'
  | 'bulk-upload'
  | 'reports'
  | 'setup';

function App() {
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [showAddForm, setShowAddForm] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleSoulAdded = () => {
    setShowAddForm(false);
    setRefreshKey((prev) => prev + 1);
    setCurrentView('dashboard');
  };

  const navItems = [
    { id: 'dashboard' as View, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'add-soul' as View, label: 'Add Soul', icon: UserPlus },
    { id: 'follow-up' as View, label: 'Follow-Up', icon: Users },
    { id: 'bulk-upload' as View, label: 'Bulk Upload', icon: Upload },
    { id: 'reports' as View, label: 'Reports', icon: BarChart3 },
    { id: 'setup' as View, label: 'Setup', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-gray-100">
      <nav className="bg-white shadow-md border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-blue-600 to-blue-700 p-2 rounded-lg">
                <Heart className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">
                  Soul Tracking System
                </h1>
                <p className="text-xs text-gray-600">
                  Discipleship & Evangelism Management
                </p>
              </div>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-6">
          <aside className="lg:w-64 flex-shrink-0">
            <div className="bg-white rounded-lg shadow-md p-4">
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentView === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setCurrentView(item.id);
                        if (item.id === 'add-soul') {
                          setShowAddForm(true);
                        } else {
                          setShowAddForm(false);
                        }
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                        isActive
                          ? 'bg-blue-600 text-white'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="font-medium">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </aside>

          <main className="flex-1 min-w-0">
            {currentView === 'dashboard' && <Dashboard key={refreshKey} />}
            {currentView === 'add-soul' && showAddForm && (
              <AddSoulForm
                onSuccess={handleSoulAdded}
                onCancel={() => {
                  setShowAddForm(false);
                  setCurrentView('dashboard');
                }}
              />
            )}
            {currentView === 'follow-up' && (
              <FollowUpTracking key={refreshKey} />
            )}
            {currentView === 'bulk-upload' && (
              <BulkUpload
                onSuccess={() => {
                  setRefreshKey((prev) => prev + 1);
                }}
              />
            )}
            {currentView === 'reports' && <Reports key={refreshKey} />}
            {currentView === 'setup' && <Setup />}
          </main>
        </div>
      </div>
    </div>
  );
}

export default App;
