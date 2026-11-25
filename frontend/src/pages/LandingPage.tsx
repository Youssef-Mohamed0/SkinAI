import React, { useState } from 'react';
import { 
  Cpu, Sparkles, ChevronRight, Scan, Database, Layers, 
  Microscope, Droplets, ShieldCheck, Sun, CheckCircle2, 
  ArrowLeft, Pill, Flame, ArrowDown, Lock, FileDown
} from 'lucide-react';
import skincareHeroImg from './skincare-hero.jpg.jpg';

export type LandingSubMode = 'gateway' | 'oncology' | 'skincare';

interface LandingPageProps {
  subMode: LandingSubMode;
  onSelectSubMode: (mode: LandingSubMode) => void;
  onEnterWorkspace: (suite: 'oncology' | 'skincare') => void;
}

const ONCOLOGY_DEMO_IMG = "https://upload.wikimedia.org/wikipedia/commons/6/6c/Melanoma.jpg";
const SKINCARE_DEMO_IMG = skincareHeroImg;

export default function LandingPage({ subMode, onSelectSubMode, onEnterWorkspace }: LandingPageProps) {
  const [hoveredCard, setHoveredCard] = useState<'oncology' | 'skincare' | null>(null);

  const scrollToPortals = () => {
    const el = document.getElementById('choose-portal-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  // ============================================================================
  // 1. موقع سرطان الجلد الكامل (ONCOLOGY FULL LANDING PAGE WITH LIVE HUD)
  // ============================================================================
  if (subMode === 'oncology') {
    return (
      <div className="medvolve-bg min-h-screen animate-portal-view">
        <div className="max-w-7xl mx-auto px-6 pt-6 flex justify-between items-center">
          <button
            onClick={() => onSelectSubMode('gateway')}
            className="medvolve-card px-4 py-2 rounded-xl text-xs font-bold text-slate-300 hover:text-cyan-400 flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Back to SkinAI Main Ecosystem
          </button>
          <button
            onClick={() => onSelectSubMode('skincare')}
            className="text-xs font-bold text-teal-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            Switch to AI Skin Care Website <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <section id="home" className="max-w-7xl mx-auto px-6 pt-10 pb-24 lg:pt-16 lg:pb-28 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-7 text-left">
            <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 text-xs font-semibold shadow-lg shadow-cyan-500/5">
              <Microscope className="w-3.5 h-3.5 text-cyan-400" />
              <span>Engine 01 • Next-Gen Assistive Dermoscopy & Longitudinal Telemetry</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.08] text-white">
              Precision Neural <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-300 via-cyan-400 to-blue-500">
                Skin Cancer Detection
              </span> <br />
              & Explainable AI.
            </h1>

            <p className="text-slate-300/90 text-sm sm:text-base leading-relaxed max-w-2xl">
              Powered by a dual-stage deep learning pipeline trained on hybrid clinical & dermoscopic datasets (HAM10000 + PAD-UFES-20). Filter synthetic imagery, quantify malignancy probability, inspect real-time Grad-CAM activation maps, and track lesion evolution over time.
            </p>

            <div className="flex flex-wrap gap-4 pt-2">
              <button 
                onClick={() => onEnterWorkspace('oncology')}
                className="glow-btn text-slate-950 font-black px-8 py-4 rounded-full text-sm flex items-center gap-2 cursor-pointer"
              >
                Open Oncology Console <ChevronRight className="w-4 h-4" />
              </button>
              <a 
                href="#how-it-works"
                className="medvolve-card text-white font-semibold px-7 py-4 rounded-full text-sm flex items-center gap-2 hover:text-cyan-300"
              >
                <Layers className="w-4 h-4 text-cyan-400" /> Explore Grad-CAM Pipeline
              </a>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 max-w-xl">
              <div className="medvolve-card p-4 rounded-2xl">
                <div className="text-2xl font-black text-white">Dual-AI</div>
                <p className="text-[11px] text-cyan-400 font-semibold mt-0.5">Authenticity + Risk</p>
              </div>
              <div className="medvolve-card p-4 rounded-2xl">
                <div className="text-2xl font-black text-teal-400">Grad-CAM</div>
                <p className="text-[11px] text-slate-400 font-semibold mt-0.5">Pixel-Level Heatmap</p>
              </div>
              <div className="medvolve-card p-4 rounded-2xl">
                <div className="text-2xl font-black text-blue-400">SQLite</div>
                <p className="text-[11px] text-slate-400 font-semibold mt-0.5">Longitudinal Tracking</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 relative w-full flex justify-center">
            <div className="relative w-full max-w-md rounded-3xl medvolve-card p-6">
              <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-800/80">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-teal-400 animate-pulse" />
                  <span className="text-xs font-mono uppercase tracking-wider text-slate-300">LIVE TELEMETRY HUD</span>
                </div>
                <span className="text-[10px] font-mono text-cyan-400 bg-cyan-500/10 px-2.5 py-1 rounded-md border border-cyan-500/20">
                  CONV_LAYER: ACTIVE
                </span>
              </div>

              <div className="relative aspect-square rounded-2xl bg-slate-950 border border-cyan-500/30 overflow-hidden flex items-center justify-center">
                <img 
                  src={ONCOLOGY_DEMO_IMG} 
                  alt="Real Dermoscopic Lesion" 
                  className="w-full h-full object-cover"
                />

                <div className="absolute inset-0 border border-cyan-400/30 m-5 rounded-xl pointer-events-none flex items-center justify-center">
                  <span className="text-[10px] bg-cyan-400 text-slate-950 px-2.5 py-0.5 font-black uppercase rounded-md absolute top-2.5 left-2.5 shadow">
                    ROI LOCKED
                  </span>
                  <div className="w-28 h-28 border-2 border-cyan-400/70 border-dashed rounded-full animate-spin" style={{ animationDuration: '12s' }} />
                </div>

                <div className="absolute bottom-3 right-3 w-28 h-28 rounded-xl border-2 border-rose-500/70 overflow-hidden bg-slate-950/90 shadow-2xl">
                  <img 
                    src={ONCOLOGY_DEMO_IMG} 
                    alt="Heatmap Preview" 
                    className="w-full h-full object-cover opacity-35"
                  />
                  <div className="absolute inset-0 bg-gradient-to-tr from-blue-600 via-amber-400 to-rose-600 mix-blend-color-dodge opacity-80" />
                  <span className="absolute bottom-1.5 right-1.5 text-[9px] bg-rose-600 text-white px-1.5 py-0.5 font-bold uppercase rounded">
                    Grad-CAM
                  </span>
                </div>
              </div>

              <div className="mt-5 space-y-3 bg-[#060a17]/90 p-4 rounded-2xl border border-slate-800">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-slate-400 flex items-center gap-1.5">
                    <Scan className="w-4 h-4 text-teal-400" /> Authenticity Verification
                  </span>
                  <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                    99.2% GENUINE
                  </span>
                </div>

                <div className="w-full bg-slate-800/80 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-gradient-to-r from-teal-400 via-amber-400 to-rose-500 h-full w-[88%]" />
                </div>

                <div className="flex justify-between items-end pt-1">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-slate-500">Classification Output</p>
                    <p className="text-sm font-black text-rose-400">Malignant • High Priority</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] uppercase tracking-wider text-slate-500">Confidence</p>
                    <p className="text-lg font-black text-white">94.8%</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="py-20 border-t border-cyan-500/10 bg-[#050915]/70">
          <div className="max-w-7xl mx-auto px-6">
            <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
              <span className="text-xs font-mono uppercase tracking-widest text-cyan-400">Oncology Neural Architecture</span>
              <h2 className="text-3xl md:text-4xl font-black text-white">Engineered for Clinical Trust</h2>
              <p className="text-slate-400 text-sm">Built with dual-model screening, heat-map explainability, and historical patient tracking.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-7 rounded-3xl medvolve-card space-y-4">
                <div className="p-3.5 bg-teal-500/10 text-teal-400 w-fit rounded-2xl border border-teal-500/20">
                  <Scan className="w-6 h-6" />
                </div>
                <h3 className="text-white font-bold text-lg">Synthetic & Deepfake Filter</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Screens uploaded images before classification to verify genuine optical/dermoscopic capture and reject AI-generated artifacts.
                </p>
              </div>

              <div className="p-7 rounded-3xl medvolve-card space-y-4">
                <div className="p-3.5 bg-cyan-500/10 text-cyan-400 w-fit rounded-2xl border border-cyan-500/20">
                  <Layers className="w-6 h-6" />
                </div>
                <h3 className="text-white font-bold text-lg">Interactive Grad-CAM HUD</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Extracts gradients from the final convolutional layer, smoothed with Gaussian filtering so clinicians can inspect morphological triggers.
                </p>
              </div>

              <div className="p-7 rounded-3xl medvolve-card space-y-4">
                <div className="p-3.5 bg-blue-500/10 text-blue-400 w-fit rounded-2xl border border-blue-500/20">
                  <Database className="w-6 h-6" />
                </div>
                <h3 className="text-white font-bold text-lg">Longitudinal Lesion Tracking</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Every scan is automatically indexed in the local SQLite database with patient tags, body sites, and malignancy trend telemetry over time.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="py-20 border-t border-cyan-500/10">
          <div className="max-w-7xl mx-auto px-6 text-center">
            <h2 className="text-3xl font-black text-white mb-3">3-Stage Oncology Workflow</h2>
            <p className="text-slate-400 text-sm mb-12">From image capture to longitudinal database archiving in seconds.</p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
              {[
                { step: '01', title: 'Tag & Upload Scan', desc: 'Assign a Patient ID & anatomical body site, then upload a dermoscopic or clinical smartphone photo.' },
                { step: '02', title: 'Dual Neural Inference', desc: 'Model 1 verifies image authenticity while Model 2 computes calibrated malignancy probability.' },
                { step: '03', title: 'Grad-CAM & PDF Export', desc: 'Compare original vs heatmap overlays, track risk progression, and export a clinical A4 PDF report.' }
              ].map((item, i) => (
                <div key={i} className="medvolve-card p-7 rounded-3xl text-left space-y-3">
                  <span className="text-4xl font-black text-cyan-500/20 font-mono">{item.step}</span>
                  <h3 className="text-white font-bold text-base">{item.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    );
  }

  // ============================================================================
  // 2. موقع العناية بالبشرة الكامل (SKINCARE FULL LANDING PAGE WITH HERO PHOTO HUD)
  // ============================================================================
  if (subMode === 'skincare') {
    return (
      <div className="medvolve-bg min-h-screen animate-portal-view">
        <div className="max-w-7xl mx-auto px-6 pt-6 flex justify-between items-center">
          <button
            onClick={() => onSelectSubMode('gateway')}
            className="medvolve-card px-4 py-2 rounded-xl text-xs font-bold text-slate-300 hover:text-teal-400 flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Back to SkinAI Main Ecosystem
          </button>
          <button
            onClick={() => onSelectSubMode('oncology')}
            className="text-xs font-bold text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            Switch to Skin Cancer Website <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <section id="home" className="max-w-7xl mx-auto px-6 pt-10 pb-24 lg:pt-16 lg:pb-28 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-7 text-left">
            <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-teal-500/10 border border-teal-400/30 text-teal-300 text-xs font-semibold shadow-lg shadow-teal-500/5">
              <Sparkles className="w-3.5 h-3.5 text-teal-400" />
              <span>Engine 02 • AI Facial Blemish Diagnostics & Pharmacy Prescription</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.08] text-white">
              Smart Neural <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-teal-400 to-cyan-400">
                Skin Care & Acne
              </span> <br />
              Clinical Advisor.
            </h1>

            <p className="text-slate-300/90 text-sm sm:text-base leading-relaxed max-w-2xl">
              Trained on hybrid DermNet & Smartphone Acne datasets. Upload a close-up photo to detect whiteheads, inflammatory red pimples, blackheads, and brown PIH spots, and receive pharmacy trade-name medications (like Differin, Skinoren, Epiduo) & AM/PM routines saved to your account.
            </p>

            <div className="flex flex-wrap gap-4 pt-2">
              <button 
                onClick={() => onEnterWorkspace('skincare')}
                className="glow-btn text-slate-950 font-black px-8 py-4 rounded-full text-sm flex items-center gap-2 cursor-pointer"
              >
                Open Skin Care Console <ChevronRight className="w-4 h-4" />
              </button>
              <a 
                href="#skincare-workflow"
                className="medvolve-card text-white font-semibold px-7 py-4 rounded-full text-sm flex items-center gap-2 hover:text-teal-300"
              >
                <Pill className="w-4 h-4 text-teal-400" /> How Prescriptions Work
              </a>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 max-w-xl">
              <div className="medvolve-card p-4 rounded-2xl">
                <div className="text-2xl font-black text-teal-400">4 Types</div>
                <p className="text-[11px] text-slate-400 font-semibold mt-0.5">Oily • Dry • Combo • Sens</p>
              </div>
              <div className="medvolve-card p-4 rounded-2xl">
                <div className="text-2xl font-black text-cyan-400">CIELAB</div>
                <p className="text-[11px] text-slate-400 font-semibold mt-0.5">Redness & Sebum Map</p>
              </div>
              <div className="medvolve-card p-4 rounded-2xl">
                <div className="text-2xl font-black text-emerald-400">Pharmacy</div>
                <p className="text-[11px] text-slate-400 font-semibold mt-0.5">Trade Medications + PDF</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 relative w-full flex justify-center">
            <div className="relative w-full max-w-md rounded-3xl medvolve-card p-6">
              <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-800/80">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-xs font-mono uppercase tracking-wider text-slate-300">DERMCARE BIOMARKER HUD</span>
                </div>
                <span className="text-[10px] font-mono text-teal-400 bg-teal-500/10 px-2.5 py-1 rounded-md border border-teal-500/20">
                  SKIN_TYPE: OILY
                </span>
              </div>

              <div className="relative aspect-square rounded-2xl bg-slate-950 border border-teal-500/30 overflow-hidden flex items-center justify-center">
                <img 
                  src={SKINCARE_DEMO_IMG} 
                  alt="Skin Care Regimen Analysis" 
                  className="w-full h-full object-cover"
                />

                <div className="absolute inset-0 border border-teal-400/30 m-5 rounded-xl pointer-events-none flex items-center justify-center">
                  <span className="text-[10px] bg-teal-400 text-slate-950 px-2.5 py-0.5 font-black uppercase rounded-md absolute top-2.5 left-2.5 shadow">
                    BIOMARKER LOCKED
                  </span>
                  <div className="w-32 h-32 border-2 border-teal-400/80 border-dashed rounded-full animate-spin" style={{ animationDuration: '14s' }} />
                </div>

                <div className="absolute bottom-3 right-3 w-28 h-28 rounded-xl border-2 border-teal-400/80 overflow-hidden bg-slate-950/90 shadow-2xl">
                  <img 
                    src={SKINCARE_DEMO_IMG} 
                    alt="CIELAB Erythema Map" 
                    className="w-full h-full object-cover opacity-55"
                  />
                  <div className="absolute inset-0 bg-gradient-to-tr from-emerald-500 via-teal-400 to-cyan-500 mix-blend-color-dodge opacity-75" />
                  <span className="absolute bottom-1.5 right-1.5 text-[9px] bg-teal-500 text-slate-950 px-1.5 py-0.5 font-black uppercase rounded">
                    CIELAB Map
                  </span>
                </div>
              </div>

              <div className="mt-5 space-y-3 bg-[#060a17]/90 p-4 rounded-2xl border border-slate-800">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-slate-400 flex items-center gap-1.5">
                    <Pill className="w-4 h-4 text-teal-400" /> Matched Pharmacy Prescription
                  </span>
                  <span className="text-[11px] font-bold text-teal-400 bg-teal-500/10 px-2.5 py-0.5 rounded-full border border-teal-500/20">
                    AM + PM READY
                  </span>
                </div>

                <div className="w-full bg-slate-800/80 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-500 h-full w-[88%]" />
                </div>

                <div className="flex justify-between items-end pt-1">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-slate-500">Detected & Prescribed</p>
                    <p className="text-sm font-black text-teal-400">Differin 0.1% + Epiduo Gel</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] uppercase tracking-wider text-slate-500">Confidence</p>
                    <p className="text-lg font-black text-white">93.6%</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 border-t border-cyan-500/10 bg-[#050915]/70">
          <div className="max-w-7xl mx-auto px-6">
            <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
              <span className="text-xs font-mono uppercase tracking-widest text-teal-400">DermCare Intelligence</span>
              <h2 className="text-3xl md:text-4xl font-black text-white">Complete Facial Blemish Analysis</h2>
              <p className="text-slate-400 text-sm">Designed for smartphone photos of acne, whiteheads, blackheads, and post-acne dark spots.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-7 rounded-3xl medvolve-card space-y-4">
                <div className="p-3.5 bg-rose-500/10 text-rose-400 w-fit rounded-2xl border border-rose-500/20">
                  <Flame className="w-6 h-6" />
                </div>
                <h3 className="text-white font-bold text-lg">Acne & Pustule Grading</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Distinguishes between closed comedones, blackheads, red inflammatory papules, and whitehead pustules using CIELAB erythema channels.
                </p>
              </div>

              <div className="p-7 rounded-3xl medvolve-card space-y-4">
                <div className="p-3.5 bg-teal-500/10 text-teal-400 w-fit rounded-2xl border border-teal-500/20">
                  <Pill className="w-6 h-6" />
                </div>
                <h3 className="text-white font-bold text-lg">Pharmacy Trade Medications</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Recommends exact pharmacy ointments (Differin, Skinoren, Epiduo, Clindasol) matched to Oily, Combination, Dry, or Sensitive skin.
                </p>
              </div>

              <div className="p-7 rounded-3xl medvolve-card space-y-4">
                <div className="p-3.5 bg-cyan-500/10 text-cyan-400 w-fit rounded-2xl border border-cyan-500/20">
                  <Database className="w-6 h-6" />
                </div>
                <h3 className="text-white font-bold text-lg">Saved Progress & PDF Routine</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Every blemish scan is saved to your personal database so you can track redness reduction over time and export A4 PDF prescriptions.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="skincare-workflow" className="py-20 border-t border-cyan-500/10">
          <div className="max-w-7xl mx-auto px-6 text-center">
            <h2 className="text-3xl font-black text-white mb-3">3-Step Skin Care Workflow</h2>
            <p className="text-slate-400 text-sm mb-12">From a quick smartphone photo to a complete dermatologist-grade routine.</p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
              {[
                { step: '01', title: 'Select Your Skin Type', desc: 'Choose Oily, Combination, Dry, or Sensitive so the AI calibrates ingredient strength.' },
                { step: '02', title: 'Upload Blemish Photo', desc: 'Take a clear close-up photo of the pimple, whitehead, or dark spot in natural lighting.' },
                { step: '03', title: 'Export Pharmacy PDF', desc: 'Receive your annotated blemish map, trade-name ointments, and printable AM/PM routine.' }
              ].map((item, i) => (
                <div key={i} className="medvolve-card p-7 rounded-3xl text-left space-y-3">
                  <span className="text-4xl font-black text-teal-500/20 font-mono">{item.step}</span>
                  <h3 className="text-white font-bold text-base">{item.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    );
  }

  // ============================================================================
  // 3. الصفحة الافتتاحية السينمائية الكاملة (CINEMATIC ECOSYSTEM LANDING + SCROLL TO PORTALS)
  // ============================================================================
  return (
    <div className="medvolve-bg min-h-screen animate-portal-view">
      
      {/* SECTION 1: CINEMATIC HERO SHOWCASE */}
      <section id="home" className="max-w-7xl mx-auto px-6 pt-14 pb-20 lg:pt-20 lg:pb-28 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        
        <div className="lg:col-span-7 space-y-7 text-left">
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 text-xs font-semibold shadow-lg shadow-cyan-500/5">
            <Sparkles className="w-3.5 h-3.5 text-teal-400" />
            <span>SkinAI Medvolve v2.3 • Triple-Model Clinical Dermatology Platform</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.08] text-white">
            One Unified AI <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-300 via-cyan-400 to-blue-500">
              Dermatology Ecosystem
            </span> <br />
            for Cancer & Skin Care.
          </h1>

          <p className="text-slate-300/90 text-sm sm:text-base leading-relaxed max-w-2xl">
            SkinAI bridges clinical dermoscopic oncology with everyday facial skincare intelligence. Powered by three specialized neural pipelines: Deepfake Authenticity Screening, Grad-CAM Melanoma Classification, and CIELAB Acne & Pharmacy Regimen Prescription.
          </p>

          <div className="flex flex-wrap gap-4 pt-2">
            <button
              onClick={scrollToPortals}
              className="glow-btn text-slate-950 font-black px-8 py-4 rounded-full text-sm flex items-center gap-2.5 cursor-pointer"
            >
              Explore & Choose Your Portal <ArrowDown className="w-4 h-4 animate-bounce" />
            </button>
            <a
              href="#features"
              className="medvolve-card text-white font-semibold px-7 py-4 rounded-full text-sm flex items-center gap-2 hover:text-cyan-300"
            >
              <Cpu className="w-4 h-4 text-cyan-400" /> System Architecture
            </a>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-6 max-w-xl">
            <div className="medvolve-card p-4 rounded-2xl">
              <div className="text-2xl font-black text-white">3 Models</div>
              <p className="text-[11px] text-cyan-400 font-semibold mt-0.5">Auth + Cancer + Acne</p>
            </div>
            <div className="medvolve-card p-4 rounded-2xl">
              <div className="text-2xl font-black text-teal-400">+50,000</div>
              <p className="text-[11px] text-slate-400 font-semibold mt-0.5">Hybrid Training Images</p>
            </div>
            <div className="medvolve-card p-4 rounded-2xl">
              <div className="text-2xl font-black text-blue-400">SQLite DB</div>
              <p className="text-[11px] text-slate-400 font-semibold mt-0.5">Saves Both Tracks</p>
            </div>
          </div>
        </div>

        {/* Right Column: Dual-Engine Interactive Visualizer Card */}
        <div className="lg:col-span-5 flex justify-center">
          <div className="w-full max-w-md medvolve-card rounded-3xl p-6 space-y-5 relative overflow-hidden">
            <div className="cyber-laser-bar" />

            <div className="flex justify-between items-center pb-3 border-b border-slate-800/80">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
                <span className="text-xs font-mono uppercase tracking-wider text-slate-200 font-bold">
                  DUAL-CORE NEURAL TELEMETRY
                </span>
              </div>
              <span className="text-[10px] font-mono px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 font-bold">
                3 ENGINES ONLINE
              </span>
            </div>

            {/* Engine 01 Mini Live Preview */}
            <div
              onClick={() => onSelectSubMode('oncology')}
              className="p-4 rounded-2xl bg-slate-950/85 border border-cyan-500/30 hover:border-cyan-400 transition-all cursor-pointer group space-y-3"
            >
              <div className="flex justify-between items-center">
                <span className="text-xs font-black text-cyan-400 flex items-center gap-2">
                  <Microscope className="w-4 h-4" /> Engine 01: Oncology & Grad-CAM
                </span>
                <span className="text-[10px] font-mono text-slate-400 group-hover:text-cyan-300">Open Website →</span>
              </div>
              <div className="flex items-center gap-3.5">
                <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-cyan-500/40 shrink-0">
                  <img
                    src={ONCOLOGY_DEMO_IMG}
                    alt="Lesion Preview"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-tr from-blue-600/40 via-amber-400/40 to-rose-600/60 mix-blend-color-dodge" />
                </div>
                <div className="space-y-1 flex-grow">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">HAM10000 + PAD-UFES</span>
                    <span className="text-rose-400 font-bold">Grad-CAM HUD</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full w-[92%] bg-gradient-to-r from-cyan-400 via-amber-400 to-rose-500" />
                  </div>
                  <p className="text-[10px] text-slate-400">Deepfake Screener + SQLite Archive + A4 PDF Report</p>
                </div>
              </div>
            </div>

            {/* Engine 02 Mini Live Preview */}
            <div
              onClick={() => onSelectSubMode('skincare')}
              className="p-4 rounded-2xl bg-slate-950/85 border border-teal-500/30 hover:border-teal-400 transition-all cursor-pointer group space-y-3"
            >
              <div className="flex justify-between items-center">
                <span className="text-xs font-black text-teal-400 flex items-center gap-2">
                  <Sparkles className="w-4 h-4" /> Engine 02: AI Skin Care & Acne Advisor
                </span>
                <span className="text-[10px] font-mono text-slate-400 group-hover:text-teal-300">Open Website →</span>
              </div>
              <div className="flex items-center gap-3.5">
                <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-teal-400/40 shrink-0">
                  <img
                    src={SKINCARE_DEMO_IMG}
                    alt="Skin Care Preview"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-tr from-emerald-500/25 via-teal-400/25 to-cyan-500/30 mix-blend-color-dodge" />
                </div>
                <div className="space-y-1 flex-grow">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">DermNet + Acne04</span>
                    <span className="text-teal-400 font-bold">Pharmacy Regimen</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full w-[88%] bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-500" />
                  </div>
                  <p className="text-[10px] text-slate-400">Trade Ointments (Differin/Skinoren) + DB History + PDF</p>
                </div>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between text-[11px] text-slate-400 px-1">
              <span className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-cyan-400" /> SHA-256 Multi-User Accounts
              </span>
              <span className="flex items-center gap-1.5">
                <FileDown className="w-3.5 h-3.5 text-teal-400" /> Instant PDF Prescriptions
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: CORE CAPABILITIES BAR */}
      <section className="py-10 border-y border-cyan-500/15 bg-[#050915]/80">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { icon: Scan, title: 'Authenticity Shield', desc: 'Filters out AI-generated & synthetic images prior to clinical inference.', color: 'text-cyan-400' },
            { icon: Layers, title: 'Grad-CAM Heatmaps', desc: 'Visualizes exact convolutional pixel activations driving cancer predictions.', color: 'text-rose-400' },
            { icon: Pill, title: 'Pharmacy Medications', desc: 'Matches skin types with exact trade ointments (Differin, Epiduo, Skinoren).', color: 'text-teal-400' },
            { icon: Database, title: 'Dual SQLite Tracking', desc: 'Saves both oncology scans and acne routines under each user account.', color: 'text-blue-400' },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <div key={idx} className="flex items-start gap-3.5">
                <div className={`p-3 rounded-2xl bg-slate-950 border border-slate-800 ${item.color} shrink-0`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">{item.title}</h3>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 3: SCROLL TARGET — INTERACTIVE DUAL PORTAL GATEWAY */}
      <section id="choose-portal-section" className="max-w-7xl mx-auto px-6 py-24">
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs font-mono uppercase tracking-widest">
            Interactive Workspace Selector
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-white">
            Select Your Specialized AI Portal
          </h2>
          <p className="text-slate-300/90 text-sm sm:text-base">
            Click on either portal below to trigger the neural environment transition and enter its dedicated website & diagnostic console.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-6xl mx-auto">
          {/* PORTAL 1: SKIN CANCER & ONCOLOGY */}
          <div
            onMouseEnter={() => setHoveredCard('oncology')}
            onMouseLeave={() => setHoveredCard(null)}
            onClick={() => onSelectSubMode('oncology')}
            className={`medvolve-card rounded-3xl p-8 cursor-pointer relative overflow-hidden transition-all duration-500 flex flex-col justify-between ${
              hoveredCard === 'oncology'
                ? 'scale-[1.02] border-cyan-400 shadow-2xl shadow-cyan-500/20'
                : hoveredCard === 'skincare'
                ? 'opacity-75 scale-[0.99]'
                : ''
            }`}
          >
            <div className="space-y-6">
              <div className="flex justify-between items-start">
                <div className="p-4 rounded-2xl bg-cyan-500/15 border border-cyan-400/30 text-cyan-400">
                  <Microscope className="w-8 h-8" />
                </div>
                <span className="text-[11px] font-mono font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/25">
                  Portal 01 • Oncology AI
                </span>
              </div>

              <div>
                <h3 className="text-2xl sm:text-3xl font-black text-white">
                  Skin Cancer Detection Portal
                </h3>
                <p className="text-xs text-cyan-400 font-semibold mt-1">
                  بوابة فحص الشامات والأورام الجلدية وتفسير القرار بـ Grad-CAM
                </p>
              </div>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Enter the dedicated Oncology website featuring the Live Telemetry HUD, Benign vs. Malignant neural classification, Grad-CAM heatmaps, and longitudinal patient database.
              </p>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-2xl flex items-center gap-2.5">
                  <Layers className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span className="text-xs font-semibold text-slate-200">Grad-CAM Heatmap</span>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-2xl flex items-center gap-2.5">
                  <Scan className="w-4 h-4 text-teal-400 shrink-0" />
                  <span className="text-xs font-semibold text-slate-200">Deepfake Screener</span>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-2xl flex items-center gap-2.5">
                  <Database className="w-4 h-4 text-blue-400 shrink-0" />
                  <span className="text-xs font-semibold text-slate-200">Longitudinal DB</span>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-2xl flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="text-xs font-semibold text-slate-200">Clinical PDF Report</span>
                </div>
              </div>
            </div>

            <div className="pt-8 mt-6 border-t border-slate-800/80 flex items-center justify-between">
              <span className="text-xs font-mono text-slate-400">HAM10000 + PAD-UFES</span>
              <span className="glow-btn text-slate-950 font-black px-6 py-3 rounded-full text-xs uppercase tracking-wider inline-flex items-center gap-2">
                Launch Cancer Portal <ChevronRight className="w-4 h-4" />
              </span>
            </div>
          </div>

          {/* PORTAL 2: AI SKIN CARE & ACNE ADVISOR */}
          <div
            onMouseEnter={() => setHoveredCard('skincare')}
            onMouseLeave={() => setHoveredCard(null)}
            onClick={() => onSelectSubMode('skincare')}
            className={`medvolve-card rounded-3xl p-8 cursor-pointer relative overflow-hidden transition-all duration-500 flex flex-col justify-between ${
              hoveredCard === 'skincare'
                ? 'scale-[1.02] border-teal-400 shadow-2xl shadow-teal-500/20'
                : hoveredCard === 'oncology'
                ? 'opacity-75 scale-[0.99]'
                : ''
            }`}
          >
            <div className="space-y-6">
              <div className="flex justify-between items-start">
                <div className="p-4 rounded-2xl bg-teal-500/15 border border-teal-400/30 text-teal-400">
                  <Sparkles className="w-8 h-8" />
                </div>
                <span className="text-[11px] font-mono font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-teal-500/10 text-teal-300 border border-teal-500/25">
                  Portal 02 • DermCare AI
                </span>
              </div>

              <div>
                <h3 className="text-2xl sm:text-3xl font-black text-white">
                  AI Skin Care & Acne Portal
                </h3>
                <p className="text-xs text-teal-400 font-semibold mt-1">
                  بوابة تشخيص الحبوب والآثار والأدوية الصيدلانية والروتين اليومي
                </p>
              </div>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Enter the dedicated Skin Care website featuring the DermCare Biomarker HUD, whitehead & pimple detection, pharmacy trade-name medications, and saved progress tracking.
              </p>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-2xl flex items-center gap-2.5">
                  <Droplets className="w-4 h-4 text-teal-400 shrink-0" />
                  <span className="text-xs font-semibold text-slate-200">Oily/Dry/Combo Match</span>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-2xl flex items-center gap-2.5">
                  <Pill className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span className="text-xs font-semibold text-slate-200">Pharmacy Trade Names</span>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-2xl flex items-center gap-2.5">
                  <Database className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="text-xs font-semibold text-slate-200">Acne History DB</span>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-2xl flex items-center gap-2.5">
                  <FileDown className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="text-xs font-semibold text-slate-200">Routine PDF Export</span>
                </div>
              </div>
            </div>

            <div className="pt-8 mt-6 border-t border-slate-800/80 flex items-center justify-between">
              <span className="text-xs font-mono text-slate-400">DermNet + Acne04</span>
              <span className="bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-500 text-slate-950 font-black px-6 py-3 rounded-full text-xs uppercase tracking-wider inline-flex items-center gap-2 shadow-lg shadow-teal-500/25">
                Launch Skin Care Portal <ChevronRight className="w-4 h-4" />
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: SYSTEM ARCHITECTURE */}
      <section id="features" className="py-20 border-t border-cyan-500/10 bg-[#050915]/60">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-mono uppercase tracking-widest text-cyan-400">Technical Specification</span>
            <h2 className="text-3xl font-black text-white">Why Two Separate AI Engines?</h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Separating pigmented oncology lesions from inflammatory facial acne prevents feature confusion and maximizes diagnostic precision in both domains.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="medvolve-card p-7 rounded-3xl space-y-3">
              <div className="text-xs font-mono font-bold text-cyan-400">STAGE 01 • INPUT INTEGRITY</div>
              <h3 className="text-lg font-bold text-white">Deepfake & Optical Screening</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Before running clinical predictions, `authenticity_detector.h5` verifies that the uploaded image is a genuine camera/dermoscopic capture and not synthetic AI art.
              </p>
            </div>
            <div className="medvolve-card p-7 rounded-3xl space-y-3">
              <div className="text-xs font-mono font-bold text-rose-400">STAGE 02 • ONCOLOGY CORE</div>
              <h3 className="text-lg font-bold text-white">Hybrid Dermoscopy + Grad-CAM</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                `skin_classifier.h5` combines HAM10000 microscopic patterns with PAD-UFES-20 clinical images, generating Gaussian-smoothed Grad-CAM heatmaps over atypical zones.
              </p>
            </div>
            <div className="medvolve-card p-7 rounded-3xl space-y-3">
              <div className="text-xs font-mono font-bold text-teal-400">STAGE 03 • DERMCARE CORE</div>
              <h3 className="text-lg font-bold text-white">Acne Classifier + Pharmacy Matrix</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                `skincare_classifier.h5` works alongside OpenCV CIELAB color-space channels to measure redness and sebum, mapping findings to trade-name ointments and AM/PM routines.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}