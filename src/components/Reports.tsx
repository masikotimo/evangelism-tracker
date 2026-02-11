import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { BarChart3, Copy, Check, Church } from 'lucide-react';
import type { Database } from '../lib/database.types';

type ChurchRow = Database['public']['Tables']['churches']['Row'];

interface MCStats {
  mc_id: string;
  mc_name: string;
  zone_name: string;
  total: number;
  this_month: number;
  this_year: number;
  baptized: number;
}

interface ZoneStats {
  zone_name: string;
  total: number;
  this_month: number;
  this_year: number;
  mc_count: number;
  baptized: number;
}

export function Reports() {
  const [churches, setChurches] = useState<ChurchRow[]>([]);
  const [selectedChurch, setSelectedChurch] = useState('');
  const [mcStats, setMcStats] = useState<MCStats[]>([]);
  const [zoneStats, setZoneStats] = useState<ZoneStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    loadChurches();
  }, []);

  useEffect(() => {
    if (selectedChurch) {
      loadReports();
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
    } finally {
      setLoading(false);
    }
  };

  const loadReports = async () => {
    try {
      const { data: souls } = await supabase.from('souls').select(`
        *,
        missional_communities (
          id,
          name,
          zones (name)
        )
      `).eq('church_id', selectedChurch);

      if (souls) {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const startOfYear = new Date(now.getFullYear(), 0, 1);

        const mcMap = new Map<string, MCStats>();
        const zoneMap = new Map<string, ZoneStats>();

        souls.forEach((soul) => {
          if (!soul.missional_communities) return;

          const mcId = soul.missional_communities.id;
          const mcName = soul.missional_communities.name;
          const zoneName = soul.missional_communities.zones?.name || 'Unknown';
          const dateWon = new Date(soul.date_won);

          if (!mcMap.has(mcId)) {
            mcMap.set(mcId, {
              mc_id: mcId,
              mc_name: mcName,
              zone_name: zoneName,
              total: 0,
              this_month: 0,
              this_year: 0,
              baptized: 0,
            });
          }

          const mcStat = mcMap.get(mcId)!;
          mcStat.total++;
          if (dateWon >= startOfMonth) mcStat.this_month++;
          if (dateWon >= startOfYear) mcStat.this_year++;
          if (soul.baptized) mcStat.baptized++;

          if (!zoneMap.has(zoneName)) {
            zoneMap.set(zoneName, {
              zone_name: zoneName,
              total: 0,
              this_month: 0,
              this_year: 0,
              mc_count: 0,
              baptized: 0,
            });
          }

          const zoneStat = zoneMap.get(zoneName)!;
          zoneStat.total++;
          if (dateWon >= startOfMonth) zoneStat.this_month++;
          if (dateWon >= startOfYear) zoneStat.this_year++;
          if (soul.baptized) zoneStat.baptized++;
        });

        const { data: mcs } = await supabase
          .from('missional_communities')
          .select('zone_id, zones(name)')
          .eq('church_id', selectedChurch);

        if (mcs) {
          const zoneMcCount = new Map<string, number>();
          mcs.forEach((mc) => {
            const zoneName = mc.zones?.name || 'Unknown';
            zoneMcCount.set(zoneName, (zoneMcCount.get(zoneName) || 0) + 1);
          });

          zoneMap.forEach((stat, zoneName) => {
            stat.mc_count = zoneMcCount.get(zoneName) || 0;
          });
        }

        setMcStats(
          Array.from(mcMap.values()).sort((a, b) => b.total - a.total)
        );
        setZoneStats(
          Array.from(zoneMap.values()).sort((a, b) => b.total - a.total)
        );
      }
    } catch (error) {
      console.error('Error loading reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (loading || !selectedChurch) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading reports...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-md p-4">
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

      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center gap-2 mb-6">
          <BarChart3 className="w-6 h-6 text-blue-600" />
          <h2 className="text-xl font-semibold text-gray-800">
            Souls by Missional Community
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  MC Name
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  MC ID
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Zone
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  This Month
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  This Year
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  All Time
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Baptized
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {mcStats.map((stat) => (
                <tr key={stat.mc_id} className="hover:bg-gray-50">
                  <td className="px-4 py-4 text-sm font-medium text-gray-900">
                    {stat.mc_name}
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-600">
                    <button
                      onClick={() => copyToClipboard(stat.mc_id, stat.mc_id)}
                      className="flex items-center gap-2 hover:text-blue-600 transition-colors"
                      title="Click to copy MC ID"
                    >
                      <span className="font-mono text-xs">
                        {stat.mc_id.slice(0, 8)}...
                      </span>
                      {copiedId === stat.mc_id ? (
                        <Check className="w-4 h-4 text-green-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-600">
                    {stat.zone_name}
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-900 text-right font-semibold">
                    {stat.this_month}
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-900 text-right font-semibold">
                    {stat.this_year}
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-900 text-right font-bold">
                    {stat.total}
                  </td>
                  <td className="px-4 py-4 text-sm text-cyan-600 text-right font-semibold">
                    {stat.baptized}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {mcStats.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No data available yet
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center gap-2 mb-6">
          <BarChart3 className="w-6 h-6 text-green-600" />
          <h2 className="text-xl font-semibold text-gray-800">Souls by Zone</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Zone Name
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  MCs
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  This Month
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  This Year
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  All Time
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Baptized
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {zoneStats.map((stat) => (
                <tr key={stat.zone_name} className="hover:bg-gray-50">
                  <td className="px-4 py-4 text-sm font-medium text-gray-900">
                    {stat.zone_name}
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-600 text-right">
                    {stat.mc_count}
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-900 text-right font-semibold">
                    {stat.this_month}
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-900 text-right font-semibold">
                    {stat.this_year}
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-900 text-right font-bold">
                    {stat.total}
                  </td>
                  <td className="px-4 py-4 text-sm text-cyan-600 text-right font-semibold">
                    {stat.baptized}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {zoneStats.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No data available yet
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
