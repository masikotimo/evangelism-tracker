import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { UserPlus, X, Church } from 'lucide-react';
import type { Database } from '../lib/database.types';

type ChurchRow = Database['public']['Tables']['churches']['Row'];

interface Zone {
  id: string;
  name: string;
  church_id: string;
}

interface MC {
  id: string;
  name: string;
  zone_id: string;
  church_id: string;
}

interface AddSoulFormProps {
  onSuccess: () => void;
  onCancel: () => void;
}

export function AddSoulForm({ onSuccess, onCancel }: AddSoulFormProps) {
  const [churches, setChurches] = useState<ChurchRow[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [mcs, setMcs] = useState<MC[]>([]);
  const [filteredMcs, setFilteredMcs] = useState<MC[]>([]);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    full_name: '',
    phone_number: '',
    date_won: new Date().toISOString().split('T')[0],
    church_id: '',
    zone_id: '',
    mc_id: '',
    baptized: false,
  });

  useEffect(() => {
    loadChurches();
  }, []);

  useEffect(() => {
    if (formData.church_id) {
      loadZonesAndMCs();
      setFormData((prev) => ({ ...prev, zone_id: '', mc_id: '' }));
    }
  }, [formData.church_id]);

  useEffect(() => {
    if (formData.zone_id) {
      setFilteredMcs(mcs.filter((mc) => mc.zone_id === formData.zone_id));
      setFormData((prev) => ({ ...prev, mc_id: '' }));
    } else {
      setFilteredMcs([]);
    }
  }, [formData.zone_id, mcs]);

  const loadChurches = async () => {
    try {
      const { data, error } = await supabase
        .from('churches')
        .select('*')
        .order('name');

      if (error) throw error;
      if (data && data.length > 0) {
        setChurches(data);
        setFormData((prev) => ({ ...prev, church_id: data[0].id }));
      }
    } catch (error) {
      console.error('Error loading churches:', error);
    }
  };

  const loadZonesAndMCs = async () => {
    const [zonesResult, mcsResult] = await Promise.all([
      supabase.from('zones').select('*').eq('church_id', formData.church_id).order('name'),
      supabase.from('missional_communities').select('*').eq('church_id', formData.church_id).order('name'),
    ]);

    if (zonesResult.data) setZones(zonesResult.data);
    if (mcsResult.data) setMcs(mcsResult.data);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.from('souls').insert({
        full_name: formData.full_name,
        phone_number: formData.phone_number,
        date_won: formData.date_won,
        mc_id: formData.mc_id,
        church_id: formData.church_id,
        baptized: formData.baptized,
      });

      if (error) throw error;

      setFormData({
        full_name: '',
        phone_number: '',
        date_won: new Date().toISOString().split('T')[0],
        church_id: formData.church_id,
        zone_id: '',
        mc_id: '',
        baptized: false,
      });

      onSuccess();
    } catch (error) {
      console.error('Error adding soul:', error);
      alert('Failed to add soul. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <UserPlus className="w-6 h-6 text-blue-600" />
          <h2 className="text-xl font-semibold text-gray-800">Add New Soul</h2>
        </div>
        <button
          onClick={onCancel}
          className="text-gray-400 hover:text-gray-600 transition-colors"
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Church *
          </label>
          <div className="flex items-center gap-2">
            <Church className="w-5 h-5 text-gray-600" />
            <select
              required
              value={formData.church_id}
              onChange={(e) =>
                setFormData({ ...formData, church_id: e.target.value })
              }
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Select a church</option>
              {churches.map((church) => (
                <option key={church.id} value={church.id}>
                  {church.name} {church.location && `- ${church.location}`}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Full Name *
          </label>
          <input
            type="text"
            required
            value={formData.full_name}
            onChange={(e) =>
              setFormData({ ...formData, full_name: e.target.value })
            }
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter full name"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Phone Number
          </label>
          <input
            type="tel"
            value={formData.phone_number}
            onChange={(e) =>
              setFormData({ ...formData, phone_number: e.target.value })
            }
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter phone number (optional)"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Date Won *
          </label>
          <input
            type="date"
            required
            value={formData.date_won}
            onChange={(e) =>
              setFormData({ ...formData, date_won: e.target.value })
            }
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Zone *
          </label>
          <select
            required
            value={formData.zone_id}
            onChange={(e) =>
              setFormData({ ...formData, zone_id: e.target.value })
            }
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Select a zone</option>
            {zones.map((zone) => (
              <option key={zone.id} value={zone.id}>
                {zone.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Missional Community *
          </label>
          <select
            required
            value={formData.mc_id}
            onChange={(e) =>
              setFormData({ ...formData, mc_id: e.target.value })
            }
            disabled={!formData.zone_id}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
          >
            <option value="">
              {formData.zone_id
                ? 'Select a missional community'
                : 'First select a zone'}
            </option>
            {filteredMcs.map((mc) => (
              <option key={mc.id} value={mc.id}>
                {mc.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="baptized"
            checked={formData.baptized}
            onChange={(e) =>
              setFormData({ ...formData, baptized: e.target.checked })
            }
            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
          />
          <label htmlFor="baptized" className="text-sm font-medium text-gray-700">
            Already Baptized
          </label>
        </div>

        <div className="flex gap-3 pt-4">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-blue-300 disabled:cursor-not-allowed font-medium"
          >
            {loading ? 'Adding...' : 'Add Soul'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
