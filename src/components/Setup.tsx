import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Settings, Plus, Trash2, Upload, Church, Pencil } from 'lucide-react';
import type { Database } from '../lib/database.types';

type ChurchRow = Database['public']['Tables']['churches']['Row'];

interface Zone {
  id: string;
  name: string;
  description: string;
  church_id: string;
}

interface MC {
  id: string;
  name: string;
  zone_id: string;
  church_id: string;
  leader_name: string;
  zones?: { name: string };
}

export function Setup() {
  const [churches, setChurches] = useState<ChurchRow[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [mcs, setMcs] = useState<MC[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedChurch, setSelectedChurch] = useState<string>('');

  const [showChurchForm, setShowChurchForm] = useState(false);
  const [showZoneForm, setShowZoneForm] = useState(false);
  const [showMcForm, setShowMcForm] = useState(false);
  const [showBulkUpload, setShowBulkUpload] = useState(false);

  const [churchForm, setChurchForm] = useState({ name: '', location: '' });
  const [zoneForm, setZoneForm] = useState({ name: '', description: '', church_id: '' });
  const [mcForm, setMcForm] = useState({
    name: '',
    zone_id: '',
    church_id: '',
    leader_name: '',
  });
  const [bulkText, setBulkText] = useState('');
  const [bulkChurchId, setBulkChurchId] = useState('');
  const [bulkUploading, setBulkUploading] = useState(false);

  const [editingZoneId, setEditingZoneId] = useState<string | null>(null);
  const [editingMcId, setEditingMcId] = useState<string | null>(null);
  const [zoneEditForm, setZoneEditForm] = useState({ name: '', description: '' });
  const [mcEditForm, setMcEditForm] = useState({
    name: '',
    zone_id: '',
    leader_name: '',
  });

  useEffect(() => {
    loadChurches();
  }, []);

  useEffect(() => {
    if (selectedChurch) {
      loadData();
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

  const loadData = async () => {
    try {
      const [zonesResult, mcsResult] = await Promise.all([
        supabase.from('zones').select('*').eq('church_id', selectedChurch).order('name'),
        supabase.from('missional_communities').select('*, zones(name)').eq('church_id', selectedChurch).order('name'),
      ]);

      if (zonesResult.data) setZones(zonesResult.data);
      if (mcsResult.data) setMcs(mcsResult.data);
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const handleAddChurch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data, error } = await supabase.from('churches').insert(churchForm).select().single();
      if (error) throw error;

      setChurchForm({ name: '', location: '' });
      setShowChurchForm(false);
      await loadChurches();
      if (data) {
        setSelectedChurch(data.id);
      }
    } catch (error) {
      console.error('Error adding church:', error);
      alert('Failed to add church');
    }
  };

  const handleDeleteChurch = async (id: string) => {
    if (!confirm('Delete this church? All associated zones, MCs, and souls will also be deleted.'))
      return;

    try {
      const { error } = await supabase.from('churches').delete().eq('id', id);
      if (error) throw error;
      await loadChurches();
    } catch (error) {
      console.error('Error deleting church:', error);
      alert('Failed to delete church');
    }
  };

  const handleAddZone = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { error } = await supabase.from('zones').insert({
        ...zoneForm,
        church_id: selectedChurch,
      });
      if (error) throw error;

      setZoneForm({ name: '', description: '', church_id: '' });
      setShowZoneForm(false);
      loadData();
    } catch (error) {
      console.error('Error adding zone:', error);
      alert('Failed to add zone');
    }
  };

  const handleAddMC = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { error } = await supabase.from('missional_communities').insert({
        ...mcForm,
        church_id: selectedChurch,
      });
      if (error) throw error;

      setMcForm({ name: '', zone_id: '', church_id: '', leader_name: '' });
      setShowMcForm(false);
      loadData();
    } catch (error) {
      console.error('Error adding MC:', error);
      alert('Failed to add Missional Community');
    }
  };

  const startEditZone = (zone: Zone) => {
    setEditingZoneId(zone.id);
    setZoneEditForm({ name: zone.name, description: zone.description || '' });
    setEditingMcId(null);
  };

  const cancelEditZone = () => {
    setEditingZoneId(null);
    setZoneEditForm({ name: '', description: '' });
  };

  const handleUpdateZone = async (e: React.FormEvent, id: string) => {
    e.preventDefault();
    try {
      const { error } = await supabase
        .from('zones')
        .update({
          name: zoneEditForm.name.trim(),
          description: zoneEditForm.description.trim(),
        })
        .eq('id', id);
      if (error) throw error;
      cancelEditZone();
      loadData();
    } catch (error) {
      console.error('Error updating zone:', error);
      alert('Failed to update zone');
    }
  };

  const startEditMc = (mc: MC) => {
    setEditingMcId(mc.id);
    setMcEditForm({
      name: mc.name,
      zone_id: mc.zone_id,
      leader_name: mc.leader_name || '',
    });
    setEditingZoneId(null);
  };

  const cancelEditMc = () => {
    setEditingMcId(null);
    setMcEditForm({ name: '', zone_id: '', leader_name: '' });
  };

  const handleUpdateMC = async (e: React.FormEvent, id: string) => {
    e.preventDefault();
    if (!mcEditForm.zone_id) {
      alert('Please select a zone');
      return;
    }
    try {
      const { error } = await supabase
        .from('missional_communities')
        .update({
          name: mcEditForm.name.trim(),
          zone_id: mcEditForm.zone_id,
          leader_name: mcEditForm.leader_name.trim(),
        })
        .eq('id', id);
      if (error) throw error;
      cancelEditMc();
      loadData();
    } catch (error) {
      console.error('Error updating MC:', error);
      alert('Failed to update Missional Community');
    }
  };

  const handleDeleteZone = async (id: string) => {
    if (!confirm('Delete this zone? All associated MCs will also be deleted.'))
      return;

    try {
      const { error } = await supabase.from('zones').delete().eq('id', id);
      if (error) throw error;
      loadData();
    } catch (error) {
      console.error('Error deleting zone:', error);
      alert('Failed to delete zone');
    }
  };

  const handleDeleteMC = async (id: string) => {
    if (
      !confirm(
        'Delete this Missional Community? All associated souls will also be deleted.'
      )
    )
      return;

    try {
      const { error } = await supabase
        .from('missional_communities')
        .delete()
        .eq('id', id);
      if (error) throw error;
      loadData();
    } catch (error) {
      console.error('Error deleting MC:', error);
      alert('Failed to delete Missional Community');
    }
  };

  const handleBulkUpload = async () => {
    if (!bulkText.trim()) {
      alert('Please enter MC and Zone data');
      return;
    }

    if (!bulkChurchId) {
      alert('Please select a church for the bulk upload');
      return;
    }

    setBulkUploading(true);
    try {
      const lines = bulkText
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0);

      let successCount = 0;
      let errorCount = 0;
      const errors: string[] = [];

      for (const line of lines) {
        const parts = line.split(',').map((p) => p.trim());

        if (parts.length < 2) {
          errorCount++;
          errors.push(`Invalid format: "${line}"`);
          continue;
        }

        const mcName = parts[0];
        const zoneName = parts[1];

        if (!mcName || !zoneName) {
          errorCount++;
          errors.push(`Missing MC or Zone name: "${line}"`);
          continue;
        }

        try {
          let zoneId: string;

          const { data: existingZone } = await supabase
            .from('zones')
            .select('id')
            .eq('name', zoneName)
            .eq('church_id', bulkChurchId)
            .maybeSingle();

          if (existingZone) {
            zoneId = existingZone.id;
          } else {
            const { data: newZone, error: zoneError } = await supabase
              .from('zones')
              .insert({ name: zoneName, description: '', church_id: bulkChurchId })
              .select('id')
              .single();

            if (zoneError || !newZone) {
              errorCount++;
              errors.push(`Failed to create zone "${zoneName}": ${zoneError?.message}`);
              continue;
            }

            zoneId = newZone.id;
          }

          const { error: mcError } = await supabase
            .from('missional_communities')
            .insert({
              name: mcName,
              zone_id: zoneId,
              church_id: bulkChurchId,
              leader_name: '',
            });

          if (mcError) {
            errorCount++;
            errors.push(`Failed to create MC "${mcName}": ${mcError.message}`);
          } else {
            successCount++;
          }
        } catch (err) {
          errorCount++;
          errors.push(`Error processing "${line}": ${err}`);
        }
      }

      await loadData();

      let message = `Upload complete!\n\nSuccessfully created: ${successCount} MC(s)`;
      if (errorCount > 0) {
        message += `\n\nErrors: ${errorCount}`;
        if (errors.length > 0) {
          message += `\n\n${errors.slice(0, 5).join('\n')}`;
          if (errors.length > 5) {
            message += `\n... and ${errors.length - 5} more errors`;
          }
        }
      }

      alert(message);

      if (successCount > 0) {
        setBulkText('');
        setShowBulkUpload(false);
      }
    } catch (error) {
      console.error('Error during bulk upload:', error);
      alert('Bulk upload failed. Please try again.');
    } finally {
      setBulkUploading(false);
    }
  };

  if (loading || !selectedChurch) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Church className="w-6 h-6 text-rose-600" />
            <h2 className="text-xl font-semibold text-gray-800">Churches</h2>
          </div>
          <button
            onClick={() => setShowChurchForm(!showChurchForm)}
            className="flex items-center gap-2 bg-rose-600 text-white px-4 py-2 rounded-lg hover:bg-rose-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Add Church
          </button>
        </div>

        {showChurchForm && (
          <form onSubmit={handleAddChurch} className="mb-6 p-4 bg-gray-50 rounded-lg">
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Church name"
                required
                value={churchForm.name}
                onChange={(e) =>
                  setChurchForm({ ...churchForm, name: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-transparent"
              />
              <input
                type="text"
                placeholder="Location (optional)"
                value={churchForm.location}
                onChange={(e) =>
                  setChurchForm({ ...churchForm, location: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-transparent"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="bg-rose-600 text-white px-4 py-2 rounded-lg hover:bg-rose-700 transition-colors"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setShowChurchForm(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>
        )}

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Current Church
          </label>
          <select
            value={selectedChurch}
            onChange={(e) => setSelectedChurch(e.target.value)}
            className="w-full md:w-96 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-rose-500"
          >
            {churches.map((church) => (
              <option key={church.id} value={church.id}>
                {church.name} {church.location && `- ${church.location}`}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          {churches.map((church) => (
            <div
              key={church.id}
              className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
            >
              <div>
                <h3 className="font-semibold text-gray-800">{church.name}</h3>
                {church.location && (
                  <p className="text-sm text-gray-600">{church.location}</p>
                )}
              </div>
              <button
                onClick={() => handleDeleteChurch(church.id)}
                className="text-red-600 hover:text-red-800 transition-colors"
                disabled={churches.length === 1}
                title={churches.length === 1 ? 'Cannot delete the last church' : 'Delete church'}
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Settings className="w-6 h-6 text-blue-600" />
            <h2 className="text-xl font-semibold text-gray-800">Zones</h2>
          </div>
          <button
            onClick={() => setShowZoneForm(!showZoneForm)}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Add Zone
          </button>
        </div>

        {showZoneForm && (
          <form onSubmit={handleAddZone} className="mb-6 p-4 bg-gray-50 rounded-lg">
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Zone name"
                required
                value={zoneForm.name}
                onChange={(e) =>
                  setZoneForm({ ...zoneForm, name: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <input
                type="text"
                placeholder="Description (optional)"
                value={zoneForm.description}
                onChange={(e) =>
                  setZoneForm({ ...zoneForm, description: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setShowZoneForm(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>
        )}

        <div className="space-y-2">
          {zones.map((zone) => (
            <div key={zone.id} className="p-4 bg-gray-50 rounded-lg">
              {editingZoneId === zone.id ? (
                <form onSubmit={(e) => handleUpdateZone(e, zone.id)} className="space-y-3">
                  <input
                    type="text"
                    placeholder="Zone name"
                    required
                    value={zoneEditForm.name}
                    onChange={(e) =>
                      setZoneEditForm({ ...zoneEditForm, name: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <input
                    type="text"
                    placeholder="Description (optional)"
                    value={zoneEditForm.description}
                    onChange={(e) =>
                      setZoneEditForm({ ...zoneEditForm, description: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={cancelEditZone}
                      className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-gray-800">{zone.name}</h3>
                    {zone.description && (
                      <p className="text-sm text-gray-600">{zone.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => startEditZone(zone)}
                      className="text-blue-600 hover:text-blue-800 transition-colors"
                      title="Edit zone"
                    >
                      <Pencil className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleDeleteZone(zone.id)}
                      className="text-red-600 hover:text-red-800 transition-colors"
                      title="Delete zone"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
          {zones.length === 0 && (
            <p className="text-center text-gray-500 py-4">
              No zones yet. Add your first zone above.
            </p>
          )}
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Settings className="w-6 h-6 text-green-600" />
            <h2 className="text-xl font-semibold text-gray-800">
              Missional Communities
            </h2>
          </div>
          <button
            onClick={() => setShowMcForm(!showMcForm)}
            className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Add MC
          </button>
        </div>

        {showMcForm && (
          <form onSubmit={handleAddMC} className="mb-6 p-4 bg-gray-50 rounded-lg">
            <div className="space-y-3">
              <input
                type="text"
                placeholder="MC name"
                required
                value={mcForm.name}
                onChange={(e) => setMcForm({ ...mcForm, name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <select
                required
                value={mcForm.zone_id}
                onChange={(e) =>
                  setMcForm({ ...mcForm, zone_id: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Select zone</option>
                {zones.map((zone) => (
                  <option key={zone.id} value={zone.id}>
                    {zone.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Leader name (optional)"
                value={mcForm.leader_name}
                onChange={(e) =>
                  setMcForm({ ...mcForm, leader_name: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setShowMcForm(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>
        )}

        <div className="space-y-2">
          {mcs.map((mc) => (
            <div key={mc.id} className="p-4 bg-gray-50 rounded-lg">
              {editingMcId === mc.id ? (
                <form onSubmit={(e) => handleUpdateMC(e, mc.id)} className="space-y-3">
                  <input
                    type="text"
                    placeholder="MC name"
                    required
                    value={mcEditForm.name}
                    onChange={(e) =>
                      setMcEditForm({ ...mcEditForm, name: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                  <select
                    required
                    value={mcEditForm.zone_id}
                    onChange={(e) =>
                      setMcEditForm({ ...mcEditForm, zone_id: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  >
                    <option value="">Select zone</option>
                    {zones.map((zone) => (
                      <option key={zone.id} value={zone.id}>
                        {zone.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Leader name (optional)"
                    value={mcEditForm.leader_name}
                    onChange={(e) =>
                      setMcEditForm({ ...mcEditForm, leader_name: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={cancelEditMc}
                      className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-gray-800">{mc.name}</h3>
                    <p className="text-sm text-gray-600">
                      Zone: {mc.zones?.name || 'Unknown'}
                      {mc.leader_name && ` • Leader: ${mc.leader_name}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => startEditMc(mc)}
                      className="text-green-600 hover:text-green-800 transition-colors"
                      title="Edit MC"
                    >
                      <Pencil className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleDeleteMC(mc.id)}
                      className="text-red-600 hover:text-red-800 transition-colors"
                      title="Delete MC"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
          {mcs.length === 0 && (
            <p className="text-center text-gray-500 py-4">
              No Missional Communities yet. Add your first MC above.
            </p>
          )}
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Upload className="w-6 h-6 text-orange-600" />
            <h2 className="text-xl font-semibold text-gray-800">
              Bulk Upload MCs & Zones
            </h2>
          </div>
          <button
            onClick={() => setShowBulkUpload(!showBulkUpload)}
            className="flex items-center gap-2 bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 transition-colors"
          >
            <Upload className="w-5 h-5" />
            {showBulkUpload ? 'Hide' : 'Show'} Upload
          </button>
        </div>

        {showBulkUpload && (
          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-semibold text-blue-900 mb-2">Format Instructions</h4>
              <p className="text-sm text-blue-800 mb-2">
                Enter one MC per line in this format:
              </p>
              <code className="block bg-blue-100 px-3 py-2 rounded text-sm text-blue-900 mb-2">
                MC Name, Zone Name
              </code>
              <p className="text-sm text-blue-800">
                Example:
              </p>
              <code className="block bg-blue-100 px-3 py-2 rounded text-sm text-blue-900">
                Benaiah, New thing<br />
                Victory Worship, North Zone<br />
                Grace Fellowship, South Zone
              </code>
              <p className="text-xs text-blue-700 mt-2">
                Note: Zones will be created automatically if they don't exist.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Church for Upload:
              </label>
              <select
                value={bulkChurchId}
                onChange={(e) => setBulkChurchId(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent mb-4"
                required
              >
                <option value="">Select a church</option>
                {churches.map((church) => (
                  <option key={church.id} value={church.id}>
                    {church.name} {church.location && `- ${church.location}`}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Paste your MC and Zone list:
              </label>
              <textarea
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder="Benaiah, New thing&#10;Victory MC, North Zone&#10;Grace MC, South Zone"
                rows={10}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent font-mono text-sm"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleBulkUpload}
                disabled={bulkUploading || !bulkText.trim()}
                className="bg-orange-600 text-white px-6 py-2 rounded-lg hover:bg-orange-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
              >
                {bulkUploading ? 'Uploading...' : 'Upload MCs & Zones'}
              </button>
              <button
                onClick={() => {
                  setBulkText('');
                  setShowBulkUpload(false);
                }}
                disabled={bulkUploading}
                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:bg-gray-100 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="mt-4 text-sm text-gray-600">
          <p>
            Use this feature to quickly add multiple Missional Communities and their Zones.
            Perfect for initial setup or adding new regions.
          </p>
        </div>
      </div>
    </div>
  );
}
