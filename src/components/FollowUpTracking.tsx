import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Phone, MapPin, CheckCircle, Search, MessageCircle, FileDown, Church } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Database } from '../lib/database.types';

type ChurchRow = Database['public']['Tables']['churches']['Row'];

interface Soul {
  id: string;
  full_name: string;
  phone_number: string | null;
  date_won: string;
  follow_up_status: 'not_contacted' | 'called' | 'visited' | 'discipled';
  follow_up_notes: string;
  last_follow_up_date: string | null;
  mc_id: string;
  church_id: string;
  baptized: boolean;
  missional_communities: {
    name: string;
    zones: {
      name: string;
    };
  };
}

interface MissionalCommunity {
  id: string;
  name: string;
  church_id: string;
  zones: {
    name: string;
  };
}

export function FollowUpTracking() {
  const [churches, setChurches] = useState<ChurchRow[]>([]);
  const [selectedChurch, setSelectedChurch] = useState('');
  const [souls, setSouls] = useState<Soul[]>([]);
  const [filteredSouls, setFilteredSouls] = useState<Soul[]>([]);
  const [missionalCommunities, setMissionalCommunities] = useState<MissionalCommunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [selectedSoul, setSelectedSoul] = useState<Soul | null>(null);
  const [followUpData, setFollowUpData] = useState({
    status: '',
    notes: '',
    mcId: '',
    baptized: false,
  });
  const [whatsappPreviewText, setWhatsappPreviewText] = useState<string | null>(null);

  useEffect(() => {
    loadChurches();
  }, []);

  useEffect(() => {
    if (selectedChurch) {
      loadSouls();
      loadMissionalCommunities();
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

  useEffect(() => {
    let filtered = souls;

    if (searchTerm) {
      filtered = filtered.filter(
        (soul) =>
          soul.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (soul.phone_number && soul.phone_number.includes(searchTerm))
      );
    }

    if (filterStatus !== 'all') {
      filtered = filtered.filter((soul) => soul.follow_up_status === filterStatus);
    }

    setFilteredSouls(filtered);
  }, [searchTerm, filterStatus, souls]);

  const loadSouls = async () => {
    try {
      const { data, error } = await supabase
        .from('souls')
        .select(
          `
          *,
          missional_communities (
            name,
            zones (name)
          )
        `
        )
        .eq('church_id', selectedChurch)
        .order('date_won', { ascending: false });

      if (error) throw error;
      if (data) {
        setSouls(data);
        setFilteredSouls(data);
      }
    } catch (error) {
      console.error('Error loading souls:', error);
    }
  };

  const loadMissionalCommunities = async () => {
    try {
      const { data, error } = await supabase
        .from('missional_communities')
        .select(
          `
          id,
          name,
          church_id,
          zones (name)
        `
        )
        .eq('church_id', selectedChurch)
        .order('name');

      if (error) throw error;
      if (data) {
        setMissionalCommunities(data);
      }
    } catch (error) {
      console.error('Error loading missional communities:', error);
    }
  };

  const handleUpdateFollowUp = async () => {
    if (!selectedSoul) return;

    try {
      const { error } = await supabase
        .from('souls')
        .update({
          follow_up_status: followUpData.status as any,
          follow_up_notes: followUpData.notes,
          mc_id: followUpData.mcId,
          baptized: followUpData.baptized,
          last_follow_up_date: new Date().toISOString(),
        })
        .eq('id', selectedSoul.id);

      if (error) throw error;

      await loadSouls();
      setSelectedSoul(null);
      setFollowUpData({ status: '', notes: '', mcId: '', baptized: false });
    } catch (error) {
      console.error('Error updating follow-up:', error);
      alert('Failed to update follow-up. Please try again.');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'not_contacted':
        return 'bg-red-100 text-red-700';
      case 'called':
        return 'bg-yellow-100 text-yellow-700';
      case 'visited':
        return 'bg-blue-100 text-blue-700';
      case 'discipled':
        return 'bg-green-100 text-green-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusLabel = (status: string) => {
    return status
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const generateWhatsAppList = () => {
    const lines = filteredSouls.map((soul, index) => {
      const name = soul.full_name;
      const number = soul.phone_number || '-';
      const dateWon = new Date(soul.date_won).toLocaleDateString();
      const mc = soul.missional_communities?.name ?? '-';
      const status = getStatusLabel(soul.follow_up_status);
      return `${index + 1}. ${name}, ${number}, ${dateWon}, ${mc}, ${status}`;
    });
    const text = lines.length
      ? lines.join('\n')
      : 'No souls in current list.';
    navigator.clipboard.writeText(text).then(
      () => setWhatsappPreviewText(text),
      () => alert('Failed to copy. Please try again.')
    );
  };

  const generateFollowUpPdf = () => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    doc.setFontSize(16);
    doc.text('Follow-Up List', 14, 15);

    const head = [['Name', 'Phone', 'Date Won', 'MC / Zone', 'Status', 'Baptized']];
    const body = filteredSouls.map((soul) => [
      soul.full_name,
      soul.phone_number || '-',
      new Date(soul.date_won).toLocaleDateString(),
      `${soul.missional_communities?.name ?? '-'}${soul.missional_communities?.zones?.name ? ` (${soul.missional_communities.zones.name})` : ''}`,
      getStatusLabel(soul.follow_up_status),
      soul.baptized ? 'Yes' : 'No',
    ]);

    autoTable(doc, {
      head,
      body,
      startY: 22,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [59, 130, 246] },
      alternateRowStyles: { fillColor: [245, 247, 250] },
    });

    const dateStr = new Date().toLocaleDateString();
    doc.setFontSize(8);
    doc.setTextColor(128, 128, 128);
    doc.text(`Generated ${dateStr} • ${filteredSouls.length} soul(s)`, 14, doc.internal.pageSize.getHeight() - 10);

    doc.save(`follow-up-list-${dateStr.replace(/\//g, '-')}.pdf`);
  };

  if (loading || !selectedChurch) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading souls...</div>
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
        <h2 className="text-xl font-semibold text-gray-800 mb-4">
          Follow-Up Tracking
        </h2>

        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by name or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">All Status</option>
            <option value="not_contacted">Not Contacted</option>
            <option value="called">Called</option>
            <option value="visited">Visited</option>
            <option value="discipled">Discipled</option>
          </select>

          <button
            type="button"
            onClick={generateWhatsAppList}
            className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium whitespace-nowrap"
          >
            <MessageCircle className="w-5 h-5" />
            Copy list for WhatsApp
          </button>

          <button
            type="button"
            onClick={generateFollowUpPdf}
            className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium whitespace-nowrap"
          >
            <FileDown className="w-5 h-5" />
            Export PDF
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Phone
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date Won
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  MC / Zone
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Baptized
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredSouls.map((soul) => (
                <tr key={soul.id} className="hover:bg-gray-50">
                  <td className="px-4 py-4 text-sm font-medium text-gray-900">
                    {soul.full_name}
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-600">
                    {soul.phone_number || '-'}
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-600">
                    {new Date(soul.date_won).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-600">
                    <div>{soul.missional_communities.name}</div>
                    <div className="text-xs text-gray-500">
                      {soul.missional_communities.zones.name}
                    </div>
                  </td>
                  <td className="px-4 py-4 text-sm">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(
                        soul.follow_up_status
                      )}`}
                    >
                      {getStatusLabel(soul.follow_up_status)}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-sm">
                    {soul.baptized ? (
                      <span className="text-cyan-600 font-medium">Yes</span>
                    ) : (
                      <span className="text-gray-400">No</span>
                    )}
                  </td>
                  <td className="px-4 py-4 text-sm">
                    <button
                      onClick={() => {
                        setSelectedSoul(soul);
                        setFollowUpData({
                          status: soul.follow_up_status,
                          notes: soul.follow_up_notes,
                          mcId: soul.mc_id,
                          baptized: soul.baptized,
                        });
                      }}
                      className="text-blue-600 hover:text-blue-800 font-medium"
                    >
                      Update
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredSouls.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No souls found matching your criteria
            </div>
          )}
        </div>
      </div>

      {whatsappPreviewText !== null && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full p-6 max-h-[90vh] flex flex-col">
            <h3 className="text-lg font-semibold text-gray-800 mb-2">
              Copied to clipboard
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              Preview of the numbered list — paste into WhatsApp or any chat.
            </p>
            <pre className="flex-1 overflow-auto rounded-lg bg-gray-50 border border-gray-200 p-4 text-sm text-gray-800 whitespace-pre-wrap font-sans">
              {whatsappPreviewText}
            </pre>
            <button
              onClick={() => setWhatsappPreviewText(null)}
              className="mt-4 w-full px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {selectedSoul && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              Update Follow-Up: {selectedSoul.full_name}
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Follow-Up Status
                </label>
                <select
                  value={followUpData.status}
                  onChange={(e) =>
                    setFollowUpData({ ...followUpData, status: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="not_contacted">Not Contacted</option>
                  <option value="called">Called</option>
                  <option value="visited">Visited</option>
                  <option value="discipled">Discipled</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Missional Community
                </label>
                <select
                  value={followUpData.mcId}
                  onChange={(e) =>
                    setFollowUpData({ ...followUpData, mcId: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select MC</option>
                  {missionalCommunities.map((mc) => (
                    <option key={mc.id} value={mc.id}>
                      {mc.name} - {mc.zones.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes
                </label>
                <textarea
                  value={followUpData.notes}
                  onChange={(e) =>
                    setFollowUpData({ ...followUpData, notes: e.target.value })
                  }
                  rows={4}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter follow-up notes..."
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="baptized-update"
                  checked={followUpData.baptized}
                  onChange={(e) =>
                    setFollowUpData({ ...followUpData, baptized: e.target.checked })
                  }
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                />
                <label htmlFor="baptized-update" className="text-sm font-medium text-gray-700">
                  Baptized
                </label>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={handleUpdateFollowUp}
                  className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  Save
                </button>
                <button
                  onClick={() => {
                    setSelectedSoul(null);
                    setFollowUpData({ status: '', notes: '', mcId: '', baptized: false });
                  }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
