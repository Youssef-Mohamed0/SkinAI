import React, { useState, useEffect } from 'react';
import { Upload, FileImage, AlertCircle, Loader2, UserCheck, MapPin, Sparkles } from 'lucide-react';
import { analyzeSkinImage, AnalysisResultData, UserProfile } from '../services/api';

interface NewAnalysisPageProps {
  onAnalyzeComplete: (result: AnalysisResultData, originalImageUrl: string) => void;
  currentUser: UserProfile;
}

export default function NewAnalysisPage({ onAnalyzeComplete, currentUser }: NewAnalysisPageProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [patientTag, setPatientTag] = useState<string>(`${currentUser.full_name} (${currentUser.user_code})`);
  const [bodySite, setBodySite] = useState<string>('Upper Back / Torso');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setErrorMsg(null);
    }
  };

  const handleStartAnalysis = async () => {
    if (!selectedFile || !previewUrl) return;

    setIsLoading(true);
    setErrorMsg(null);

    try {
      const resultData = await analyzeSkinImage(selectedFile, patientTag, bodySite, currentUser.id);
      onAnalyzeComplete(resultData, previewUrl);
    } catch (err: any) {
      setErrorMsg(err.message || 'فشل الاتصال بسيرفر الذكاء الاصطناعي. تأكد من تشغيل الباك إند على بورت 8000.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-10 space-y-8">
      <div>
        <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-cyan-400 mb-1">
          <Sparkles className="w-3.5 h-3.5" /> Dual-Model Inference Pipeline • Account {currentUser.user_code}
        </div>
        <h1 className="text-2xl md:text-3xl font-black text-white">New Dermoscopic / Clinical Scan</h1>
        <p className="text-xs text-slate-400 mt-1">
          This scan will be automatically archived under <strong className="text-cyan-300">{currentUser.full_name}</strong>'s private longitudinal history.
        </p>
      </div>

      {errorMsg && (
        <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 p-4 rounded-2xl text-xs flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Metadata Form */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="medvolve-card p-4 rounded-2xl space-y-2">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <UserCheck className="w-4 h-4 text-cyan-400" /> Scan Label / Case Tag
          </label>
          <input
            type="text"
            value={patientTag}
            onChange={(e) => setPatientTag(e.target.value)}
            placeholder="e.g., Follow-up Mole #1"
            className="w-full bg-slate-950/90 border border-slate-800 focus:border-cyan-400 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
          />
        </div>

        <div className="medvolve-card p-4 rounded-2xl space-y-2">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-teal-400" /> Anatomical Body Location
          </label>
          <select
            value={bodySite}
            onChange={(e) => setBodySite(e.target.value)}
            className="w-full bg-slate-950/90 border border-slate-800 focus:border-cyan-400 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
          >
            <option value="Head / Neck">Head / Neck</option>
            <option value="Upper Back / Torso">Upper Back / Torso</option>
            <option value="Anterior Chest / Abdomen">Anterior Chest / Abdomen</option>
            <option value="Upper Extremity (Arm/Hand)">Upper Extremity (Arm/Hand)</option>
            <option value="Lower Extremity (Leg/Foot)">Lower Extremity (Leg/Foot)</option>
            <option value="Palms / Soles">Palms / Soles</option>
          </select>
        </div>
      </div>

      {/* Upload Dropzone */}
      <div className="medvolve-card rounded-3xl p-8 text-center space-y-6">
        {!previewUrl ? (
          <label className="border-2 border-dashed border-cyan-500/30 hover:border-cyan-400 bg-slate-950/50 rounded-2xl p-14 flex flex-col items-center justify-center cursor-pointer transition-all group">
            <div className="p-4 bg-cyan-500/10 border border-cyan-500/20 rounded-2xl text-cyan-400 group-hover:scale-110 transition-transform mb-4">
              <Upload className="w-8 h-8" />
            </div>
            <p className="text-sm font-bold text-white">Click to select lesion image or drag & drop</p>
            <p className="text-xs text-slate-400 mt-1">Supports Dermoscopic & Smartphone Clinical Images (JPG, PNG)</p>
            <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
          </label>
        ) : (
          <div className="space-y-6">
            <div className="relative max-w-sm mx-auto aspect-square rounded-2xl border border-cyan-500/30 overflow-hidden bg-slate-950 shadow-2xl">
              <img src={previewUrl} alt="Selected Lesion" className="w-full h-full object-cover" />
              <button 
                onClick={() => { setSelectedFile(null); setPreviewUrl(null); }}
                className="absolute top-3 right-3 bg-slate-950/90 text-slate-200 hover:text-white text-xs px-3 py-1.5 rounded-lg border border-slate-700 cursor-pointer"
              >
                Change Image
              </button>
            </div>

            <div className="flex justify-center">
              <button
                onClick={handleStartAnalysis}
                disabled={isLoading}
                className="glow-btn text-slate-950 font-black px-10 py-3.5 rounded-full text-sm transition-all flex items-center gap-2.5 disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Running Neural Pipeline & Grad-CAM...
                  </>
                ) : (
                  <>
                    <FileImage className="w-4 h-4" /> Execute Diagnostic Scan
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}