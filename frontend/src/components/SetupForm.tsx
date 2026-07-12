"use client";

import React, { useState } from "react";
import { InterviewConfig } from "@/types";

interface Props {
  onSetupComplete: (config: InterviewConfig) => void;
}

export default function SetupForm({ onSetupComplete }: Props) {
  const [config, setConfig] = useState({
    experienceLevel: "Entry Level",
    interviewType: "Technical Interview",
    difficulty: "Medium (Standard)"
  });

  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [jdFile, setJdFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setConfig({ ...config, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsUploading(true);

    let resumeText = "";
    let jdText = "";

    // Only call backend if a file was actually provided
    if (resumeFile || jdFile) {
      try {
        const formData = new FormData();
        if (resumeFile) formData.append("resume", resumeFile);
        if (jdFile) formData.append("jd", jdFile);

        const response = await fetch("http://localhost:8000/api/context", {
          method: "POST",
          body: formData,
        });

        if (!response.ok) {
          throw new Error(`Backend error: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        resumeText = data.resume_text || "";
        jdText = data.jd_text || "";
      } catch (err: any) {
        // Non-fatal: show warning but allow proceeding without document context
        console.warn("Could not upload documents:", err.message);
        setError(`⚠️ Document upload failed (${err.message}). Proceeding without resume context.`);
      }
    }

    setIsUploading(false);
    
    // Always proceed to interview room, even without documents
    onSetupComplete({
      experienceLevel: config.experienceLevel,
      interviewType: config.interviewType,
      difficulty: config.difficulty,
      resumeText,
      jdText
    });
  };

  return (
    <div className="max-w-2xl mx-auto bg-gray-900 p-8 rounded-xl shadow-2xl text-white border border-gray-800">
      <h2 className="text-3xl font-bold mb-2 text-center">Interview Setup</h2>
      <p className="text-gray-400 text-center text-sm mb-8">Upload your documents and configure your session</p>
      
      {error && (
        <div className="mb-4 p-3 bg-yellow-900/40 border border-yellow-700 rounded-lg text-yellow-300 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        
        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-300">
              Resume <span className="text-gray-500 font-normal">(optional)</span>
            </label>
            <label className={`flex flex-col items-center justify-center w-full h-28 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${resumeFile ? 'border-blue-500 bg-blue-900/20' : 'border-gray-700 hover:border-gray-500'}`}>
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <svg className="w-6 h-6 mb-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <p className="text-xs text-gray-400">{resumeFile ? resumeFile.name : 'PDF / DOCX'}</p>
              </div>
              <input type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={(e) => setResumeFile(e.target.files?.[0] || null)} />
            </label>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-300">
              Job Description <span className="text-gray-500 font-normal">(optional)</span>
            </label>
            <label className={`flex flex-col items-center justify-center w-full h-28 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${jdFile ? 'border-purple-500 bg-purple-900/20' : 'border-gray-700 hover:border-gray-500'}`}>
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <svg className="w-6 h-6 mb-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-xs text-gray-400">{jdFile ? jdFile.name : 'PDF / DOCX'}</p>
              </div>
              <input type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={(e) => setJdFile(e.target.files?.[0] || null)} />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-300">Experience Level</label>
            <select name="experienceLevel" value={config.experienceLevel} onChange={handleChange}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-white focus:outline-none focus:border-blue-500">
              <option>Student / Intern</option>
              <option>Entry Level</option>
              <option>Mid-Level</option>
              <option>Senior</option>
              <option>Lead / Manager</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-300">Interview Type</label>
            <select name="interviewType" value={config.interviewType} onChange={handleChange}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-white focus:outline-none focus:border-blue-500">
              <option>HR Interview</option>
              <option>Technical Interview</option>
              <option>Behavioral Interview</option>
              <option>System Design Interview</option>
              <option>Coding Interview</option>
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-semibold text-gray-300">Difficulty</label>
          <div className="grid grid-cols-4 gap-3">
            {["Easy (Fundamentals)", "Medium (Standard)", "Hard (Deep Dive)", "Expert (High Pressure)"].map((d) => (
              <button key={d} type="button"
                onClick={() => setConfig({ ...config, difficulty: d })}
                className={`py-2 px-3 rounded-lg text-sm font-medium border transition-colors ${config.difficulty === d ? 'bg-blue-600 border-blue-500 text-white' : 'bg-gray-800 border-gray-700 text-gray-400 hover:border-gray-500'}`}>
                {d.split(" ")[0]}
              </button>
            ))}
          </div>
        </div>

        <button type="submit" disabled={isUploading}
          className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 disabled:from-gray-600 disabled:to-gray-600 transition-all py-4 rounded-lg text-lg font-bold shadow-[0_0_20px_rgba(37,99,235,0.3)]">
          {isUploading ? "Extracting Context..." : "Initialize Interview Room →"}
        </button>
      </form>
    </div>
  );
}
