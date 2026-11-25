import React, { useEffect, useState } from 'react';
import { Search, Eye, Trash2, Database, MapPin } from 'lucide-react';
import { 
  fetchAnalysisHistory, deleteHistoryItem, HistoryRecord, 
  AnalysisResultData, convertRecordToResultData, UserProfile 
} from '../services/api';

interface HistoryPageProps {
  onViewDetails: (result?: AnalysisResultData, imageUrl?: string) => void;
  currentUser: UserProfile;
}

export default function HistoryPage({ onViewDetails, currentUser }: HistoryPageProps) {
  const [records, setRecords] = useState<HistoryRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | 'Malignant' | 'Benign'>('ALL');
  const [loading, setLoading] = useState<boolean>(true);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const res = await fetchAnalysisHistory(currentUser.id);
      setRecords(res.history);
    } catch (err) {
      console.warn("Could not fetch history:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [currentUser.id]);

  const handleDelete = async (id: number) => {
    try {
      await deleteHistoryItem(id);
      setRecords((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      alert("Failed to delete record");
    }
  };

  const handleInspect = (rec: HistoryRecord) => {
    const converted = convertRecordToResultData(rec);
    onViewDetails(converted, rec.original_image_base64 || rec.gradcam_overlay_base64 || '');
  };

  const filteredRecords = records.filter((row) => {
    const matchesSearch =
      row.filename.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (row.patient_tag && row.patient_tag.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (row.body_site && row.body_site.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesFilter = filterType === 'ALL' || row.prediction === filterType;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-cyan-400 mb-1">
            <Database className="w-3.5 h-3.5" /> Private Archive • {currentUser.user_code}
          </div>
          <h1 className="text-2xl font-black text-white">{currentUser.full_name}'s Diagnostic History</h1>
          <p className="text-xs text-slate-400 mt-1">Inspect your historical Grad-CAM heatmaps and track lesion changes over time.</p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between">
        <div className="relative flex-grow max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
          <input 
            type="text"
            placeholder="Search by tag, body site, or file..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full medvolve-card rounded-xl pl-10 pr-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-400"
          />
        </div>

        <div className="flex items-center gap-2">
          {(['ALL', 'Malignant', 'Benign'] as const).map((status) => (
            <button
              key={status}
              onClick={() => setFilterType(status)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filterType === status
                  ? 'bg-cyan-500 text-slate-950'
                  : 'medvolve-card text-slate-300 hover:text-white'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-3xl medvolve-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/90 text-slate-400 border-b border-slate-800 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="p-4">Scan Preview</th>
                <th className="p-4">Label / File</th>
                <th className="p-4">Body Site</th>
                <th className="p-4">Timestamp</th>
                <th className="p-4">Diagnosis</th>
                <th className="p-4">Malignant Risk</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">Loading your SQLite archive...</td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">No diagnostic records found for {currentUser.full_name}.</td>
                </tr>
              ) : (
                filteredRecords.map((row) => {
                  const isMal = row.prediction === 'Malignant';
                  return (
                    <tr key={row.id} className="hover:bg-slate-900/40 transition-colors">
                      <td className="p-4">
                        <div className="w-12 h-12 rounded-xl bg-slate-950 border border-slate-800 overflow-hidden">
                          {row.gradcam_overlay_base64 || row.original_image_base64 ? (
                            <img 
                              src={row.gradcam_overlay_base64 || row.original_image_base64 || ''} 
                              alt={row.filename} 
                              className="w-full h-full object-cover"
                            />
                          ) : null}
                        </div>
                      </td>
                      <td className="p-4">
                        <p className="font-bold text-white">{row.patient_tag}</p>
                        <p className="text-[10px] font-mono text-slate-400">{row.filename}</p>
                      </td>
                      <td className="p-4">
                        <span className="inline-flex items-center gap-1 text-slate-300">
                          <MapPin className="w-3.5 h-3.5 text-cyan-400" /> {row.body_site}
                        </span>
                      </td>
                      <td className="p-4 font-mono text-slate-400">{row.timestamp}</td>
                      <td className="p-4">
                        <span className={`px-3 py-1 rounded-full text-[10px] font-black ${
                          isMal ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30' : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                        }`}>
                          {row.prediction}
                        </span>
                      </td>
                      <td className="p-4 font-bold text-white">{row.malignant_probability}%</td>
                      <td className="p-4 text-right space-x-2">
                        <button 
                          onClick={() => handleInspect(row)} 
                          className="p-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500 text-cyan-300 hover:text-slate-950 transition-all cursor-pointer"
                          title="Inspect Grad-CAM HUD"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => handleDelete(row.id)} 
                          className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white transition-all cursor-pointer"
                          title="Delete Record"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}