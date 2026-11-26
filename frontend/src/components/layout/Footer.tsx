import React from 'react';
import { ShieldCheck, AlertTriangle } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#070B13] border-t border-gray-800/80 pt-16 pb-8 px-6 text-gray-400">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-xl font-extrabold tracking-wide text-white">
                Skin<span className="text-teal-400">AI</span>
              </span>
            </div>
            <p className="text-xs text-gray-400 leading-relaxed">
              Research-driven deep learning pipeline for dermal inspection, authentic visual verification, and patient analysis recording.
            </p>
          </div>

          <div>
            <h4 className="text-white text-sm font-semibold mb-4">Quick Links</h4>
            <ul className="space-y-2 text-xs">
              <li><a href="#home" className="hover:text-teal-400">Home</a></li>
              <li><a href="#features" className="hover:text-teal-400">Features</a></li>
              <li><a href="#how-it-works" className="hover:text-teal-400">How It Works</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white text-sm font-semibold mb-4">Security</h4>
            <ul className="space-y-2 text-xs">
              <li>Privacy Policy</li>
              <li>Terms of Service</li>
              <li>User-Isolated SQLite Archive</li>
            </ul>
          </div>

          {/* صندوق التحذير الطبي */}
          <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/20">
            <div className="flex items-center gap-2 text-amber-400 mb-2 font-medium text-xs">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Medical Disclaimer</span>
            </div>
            <p className="text-[11px] leading-relaxed text-amber-500/80">
              For informational, research & educational purposes only. SkinAI is NOT a clinical diagnostic tool. Never delay professional medical advice based on any output.
            </p>
          </div>
        </div>

        <div className="border-t border-gray-900 pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-xs">
          <p>© 2026 SkinAI. Graduation Project Prototype.</p>
          <div className="flex items-center gap-1.5 text-gray-500">
            <span>Protected with JWT Auth & Optical Quality Gate</span>
            <ShieldCheck className="w-4 h-4 text-teal-400" />
          </div>
        </div>
      </div>
    </footer>
  );
}