import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Upload, AlertCircle, CheckCircle, Church } from 'lucide-react';
import type { Database } from '../lib/database.types';

type ChurchRow = Database['public']['Tables']['churches']['Row'];

interface BulkUploadProps {
  onSuccess: () => void;
}

interface MC {
  id: string;
  name: string;
  church_id: string;
  zones: {
    name: string;
  };
}

export function BulkUpload({ onSuccess }: BulkUploadProps) {
  const [churches, setChurches] = useState<ChurchRow[]>([]);
  const [selectedChurch, setSelectedChurch] = useState('');
  const [mcs, setMcs] = useState<MC[]>([]);
  const [selectedMcId, setSelectedMcId] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [results, setResults] = useState<{
    success: number;
    failed: number;
    errors: string[];
  } | null>(null);

  useEffect(() => {
    loadChurches();
  }, []);

  useEffect(() => {
    if (selectedChurch) {
      loadMCs();
      setSelectedMcId('');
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

  const loadMCs = async () => {
    try {
      const { data, error } = await supabase
        .from('missional_communities')
        .select('id, name, church_id, zones(name)')
        .eq('church_id', selectedChurch)
        .order('name');

      if (error) throw error;
      if (data) setMcs(data);
    } catch (error) {
      console.error('Error loading MCs:', error);
    }
  };

  const handleBulkUpload = async () => {
    if (!selectedMcId) {
      alert('Please select a Missional Community first');
      return;
    }

    if (!bulkText.trim()) {
      alert('Please enter souls data');
      return;
    }

    setUploading(true);
    setResults(null);

    try {
      const lines = bulkText
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0);

      let successCount = 0;
      let failedCount = 0;
      const errors: string[] = [];

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const parts = line.split(',').map((p) => p.trim());

        if (parts.length < 2) {
          failedCount++;
          errors.push(
            `Line ${i + 1}: Invalid format "${line}" (expected: name, phone, date or name, date)`
          );
          continue;
        }

        const fullName = parts[0];
        let phoneNumber = '';
        let dateWon = '';

        if (parts.length === 2) {
          dateWon = parts[1];
        } else if (parts.length >= 3) {
          phoneNumber = parts[1];
          dateWon = parts[2];
        }

        if (!fullName) {
          failedCount++;
          errors.push(`Line ${i + 1}: Name is required`);
          continue;
        }

        if (!dateWon) {
          failedCount++;
          errors.push(`Line ${i + 1}: Date is required`);
          continue;
        }

        const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
        if (!dateRegex.test(dateWon)) {
          failedCount++;
          errors.push(
            `Line ${i + 1}: Invalid date format "${dateWon}" (expected: YYYY-MM-DD)`
          );
          continue;
        }

        try {
          const { error } = await supabase.from('souls').insert({
            full_name: fullName,
            phone_number: phoneNumber || null,
            date_won: dateWon,
            mc_id: selectedMcId,
            church_id: selectedChurch,
          });

          if (error) throw error;
          successCount++;
        } catch (error: any) {
          failedCount++;
          errors.push(
            `Line ${i + 1} (${fullName}): ${error.message || 'Unknown error'}`
          );
        }
      }

      setResults({
        success: successCount,
        failed: failedCount,
        errors: errors.slice(0, 10),
      });

      if (successCount > 0) {
        onSuccess();
        setBulkText('');
      }
    } catch (error) {
      console.error('Error during bulk upload:', error);
      alert('Bulk upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const selectedMc = mcs.find((mc) => mc.id === selectedMcId);

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center gap-2 mb-6">
        <Upload className="w-6 h-6 text-blue-600" />
        <h2 className="text-xl font-semibold text-gray-800">
          Bulk Upload Souls
        </h2>
      </div>

      <div className="space-y-6">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="font-semibold text-blue-900 mb-2">
            How to Bulk Upload
          </h3>
          <ol className="text-sm text-blue-800 space-y-2 list-decimal list-inside">
            <li>Select the Missional Community where souls were won</li>
            <li>Paste your list of souls (one per line)</li>
            <li>
              Use this format:
              <code className="block bg-blue-100 px-3 py-2 rounded mt-1 text-blue-900">
                Name, Phone, Date
              </code>
              or if no phone:
              <code className="block bg-blue-100 px-3 py-2 rounded mt-1 text-blue-900">
                Name, Date
              </code>
            </li>
            <li>Date must be in format: YYYY-MM-DD (e.g., 2026-02-02)</li>
          </ol>
          <div className="mt-3 pt-3 border-t border-blue-200">
            <p className="text-sm text-blue-800 font-medium mb-1">Example:</p>
            <code className="block bg-blue-100 px-3 py-2 rounded text-sm text-blue-900 whitespace-pre">
              Timothy, 0777127289, 2026-02-02{'\n'}
              Sarah Williams, 0777123456, 2026-02-03{'\n'}
              John Doe, 2026-02-04
            </code>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Step 1: Select Church *
          </label>
          <div className="flex items-center gap-3 mb-4">
            <Church className="w-5 h-5 text-gray-600" />
            <select
              value={selectedChurch}
              onChange={(e) => setSelectedChurch(e.target.value)}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {churches.map((church) => (
                <option key={church.id} value={church.id}>
                  {church.name} {church.location && `- ${church.location}`}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Step 2: Select Missional Community *
          </label>
          <select
            value={selectedMcId}
            onChange={(e) => setSelectedMcId(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Choose MC where souls were won</option>
            {mcs.map((mc) => (
              <option key={mc.id} value={mc.id}>
                {mc.name} ({mc.zones.name})
              </option>
            ))}
          </select>
          {selectedMc && (
            <p className="mt-2 text-sm text-green-700 flex items-center gap-1">
              <CheckCircle className="w-4 h-4" />
              Selected: {selectedMc.name} - {selectedMc.zones.name}
            </p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Step 3: Paste Souls List *
          </label>
          <textarea
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder="Timothy, 0777127289, 2026-02-02&#10;Sarah Williams, 0777123456, 2026-02-03&#10;John Doe, 2026-02-04"
            rows={12}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
            disabled={uploading}
          />
          <p className="mt-1 text-xs text-gray-500">
            {bulkText.split('\n').filter((l) => l.trim()).length} souls ready to
            upload
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleBulkUpload}
            disabled={uploading || !selectedMcId || !bulkText.trim()}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
          >
            {uploading ? 'Uploading...' : 'Upload Souls'}
          </button>
          <button
            onClick={() => {
              setBulkText('');
              setResults(null);
            }}
            disabled={uploading}
            className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:bg-gray-100 disabled:cursor-not-allowed"
          >
            Clear
          </button>
        </div>

        {results && (
          <div className="space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <p className="text-green-900 font-semibold">
                  Successfully uploaded: {results.success} souls
                </p>
              </div>
            </div>

            {results.failed > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-red-900 font-semibold mb-2">
                      Failed to upload: {results.failed} souls
                    </p>
                    {results.errors.length > 0 && (
                      <div className="text-sm text-red-800 space-y-1">
                        <p className="font-medium">Errors:</p>
                        <ul className="list-disc list-inside space-y-1">
                          {results.errors.map((error, index) => (
                            <li key={index}>{error}</li>
                          ))}
                        </ul>
                        {results.failed > results.errors.length && (
                          <p className="italic mt-2">
                            ...and {results.failed - results.errors.length} more
                            errors
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
