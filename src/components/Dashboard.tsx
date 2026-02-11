import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { BarChart3, TrendingUp, Users, UserCheck, Droplet, Calendar, Phone, MapPin, Church } from 'lucide-react';
import type { Database } from '../lib/database.types';

type Church = Database['public']['Tables']['churches']['Row'];

interface DashboardStats {
  thisWeek: number;
  lastWeek: number;
  thisMonth: number;
  thisYear: number;
  pendingFollowUp: number;
  called: number;
  visited: number;
  baptized: number;
  topMCs: Array<{ name: string; count: number }>;
  topZones: Array<{ name: string; count: number }>;
}

export function Dashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    thisWeek: 0,
    lastWeek: 0,
    thisMonth: 0,
    thisYear: 0,
    pendingFollowUp: 0,
    called: 0,
    visited: 0,
    baptized: 0,
    topMCs: [],
    topZones: [],
  });
  const [loading, setLoading] = useState(true);
  const [churches, setChurches] = useState<Church[]>([]);
  const [selectedChurch, setSelectedChurch] = useState<string>('');

  useEffect(() => {
    loadChurches();
  }, []);

  useEffect(() => {
    if (selectedChurch) {
      loadDashboardStats();
    }
  }, [selectedChurch]);

  const loadChurches = async () => {
    try {
      const { data, error } = await supabase
        .from('churches')
        .select('*')
        .order('name');

      if (error) throw error;

      if (data && data.length > 0) {
        setChurches(data);
        setSelectedChurch(data[0].id);
      }
    } catch (error) {
      console.error('Error loading churches:', error);
    }
  };

  const loadDashboardStats = async () => {
    try {
      const now = new Date();
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - now.getDay());
      startOfWeek.setHours(0, 0, 0, 0);

      const startOfLastWeek = new Date(startOfWeek);
      startOfLastWeek.setDate(startOfLastWeek.getDate() - 7);

      const endOfLastWeek = new Date(startOfWeek);

      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const startOfYear = new Date(now.getFullYear(), 0, 1);

      const { data: allSouls } = await supabase
        .from('souls')
        .select(`
          *,
          missional_communities (
            name,
            zones (name)
          )
        `)
        .eq('church_id', selectedChurch);

      if (allSouls) {
        const thisWeek = allSouls.filter(
          (s) => new Date(s.date_won) >= startOfWeek
        ).length;

        const lastWeek = allSouls.filter(
          (s) => {
            const dateWon = new Date(s.date_won);
            return dateWon >= startOfLastWeek && dateWon < endOfLastWeek;
          }
        ).length;

        const thisMonth = allSouls.filter(
          (s) => new Date(s.date_won) >= startOfMonth
        ).length;

        const thisYear = allSouls.filter(
          (s) => new Date(s.date_won) >= startOfYear
        ).length;

        const pendingFollowUp = allSouls.filter(
          (s) => s.follow_up_status === 'not_contacted'
        ).length;

        const called = allSouls.filter(
          (s) => s.follow_up_status === 'called'
        ).length;

        const visited = allSouls.filter(
          (s) => s.follow_up_status === 'visited'
        ).length;

        const baptized = allSouls.filter((s) => s.baptized === true).length;

        const mcCounts = new Map<string, number>();
        const zoneCounts = new Map<string, number>();

        allSouls.forEach((soul) => {
          if (soul.missional_communities) {
            const mcName = soul.missional_communities.name;
            mcCounts.set(mcName, (mcCounts.get(mcName) || 0) + 1);

            if (soul.missional_communities.zones) {
              const zoneName = soul.missional_communities.zones.name;
              zoneCounts.set(zoneName, (zoneCounts.get(zoneName) || 0) + 1);
            }
          }
        });

        const topMCs = Array.from(mcCounts.entries())
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 5);

        const topZones = Array.from(zoneCounts.entries())
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 5);

        setStats({
          thisWeek,
          lastWeek,
          thisMonth,
          thisYear,
          pendingFollowUp,
          called,
          visited,
          baptized,
          topMCs,
          topZones,
        });
      }
    } catch (error) {
      console.error('Error loading dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !selectedChurch) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-md p-4 mb-6">
        <div className="flex items-center gap-4">
          <Church className="w-6 h-6 text-gray-600" />
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Church
            </label>
            <select
              value={selectedChurch}
              onChange={(e) => setSelectedChurch(e.target.value)}
              className="w-full md:w-64 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              {churches.map((church) => (
                <option key={church.id} value={church.id}>
                  {church.name} {church.location && `- ${church.location}`}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold text-gray-700 mb-3">Souls Won</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            icon={<TrendingUp className="w-6 h-6" />}
            label="This Week"
            value={stats.thisWeek}
            color="bg-blue-500"
          />
          <StatCard
            icon={<Calendar className="w-6 h-6" />}
            label="Last Week"
            value={stats.lastWeek}
            color="bg-slate-500"
          />
          <StatCard
            icon={<BarChart3 className="w-6 h-6" />}
            label="This Month"
            value={stats.thisMonth}
            color="bg-green-500"
          />
          <StatCard
            icon={<Users className="w-6 h-6" />}
            label="This Year"
            value={stats.thisYear}
            color="bg-orange-500"
          />
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold text-gray-700 mb-3">Follow-Up Status</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            icon={<UserCheck className="w-6 h-6" />}
            label="Not Contacted"
            value={stats.pendingFollowUp}
            color="bg-red-500"
          />
          <StatCard
            icon={<Phone className="w-6 h-6" />}
            label="Called"
            value={stats.called}
            color="bg-yellow-500"
          />
          <StatCard
            icon={<MapPin className="w-6 h-6" />}
            label="Visited"
            value={stats.visited}
            color="bg-blue-500"
          />
          <StatCard
            icon={<Droplet className="w-6 h-6" />}
            label="Baptized"
            value={stats.baptized}
            color="bg-cyan-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Top Missional Communities
          </h3>
          {stats.topMCs.length > 0 ? (
            <div className="space-y-3">
              {stats.topMCs.map((mc, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <span className="font-medium text-gray-700">{mc.name}</span>
                  <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold">
                    {mc.count} souls
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-4">No data yet</p>
          )}
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Top Zones
          </h3>
          {stats.topZones.length > 0 ? (
            <div className="space-y-3">
              {stats.topZones.map((zone, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <span className="font-medium text-gray-700">{zone.name}</span>
                  <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-semibold">
                    {zone.count} souls
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-4">No data yet</p>
          )}
        </div>
      </div>
    </div>
  );
}

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: number;
  color: string;
}

function StatCard({ icon, label, value, color }: StatCardProps) {
  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600 mb-1">{label}</p>
          <p className="text-3xl font-bold text-gray-800">{value}</p>
        </div>
        <div className={`${color} text-white p-3 rounded-lg`}>{icon}</div>
      </div>
    </div>
  );
}
