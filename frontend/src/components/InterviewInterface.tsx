"use client";

import React, { useState, useEffect, useRef } from "react";
import { PlaySquare, Square, Download, FileText, Loader2 } from "lucide-react";
import { AudioPlaybackController } from "@/lib/audioUtils";
import { GeminiLiveClient, TranscriptEntry } from "@/lib/gemini";
import { InterviewConfig } from "@/types";

interface Props {
  ephemeralToken: string;
  config: InterviewConfig;
}

interface EvaluationReport {
  "Overall Score": number;
  "Section-wise Scores": Record<string, number>;
  Strengths: string[];
  Weaknesses: string[];
  "Improvement Suggestions": string[];
  "Recommended Learning Areas": string[];
  "Interview Summary": string;
  "Hiring Readiness Estimate": string;
}

export default function InterviewInterface({ ephemeralToken, config }: Props) {
  const [isConnected, setIsConnected] = useState(false);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [status, setStatus] = useState("Disconnected");
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [interviewEnded, setInterviewEnded] = useState(false);
  const [report, setReport] = useState<EvaluationReport | null>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const playbackRef = useRef<AudioPlaybackController | null>(null);
  const geminiRef = useRef<GeminiLiveClient | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll transcript
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript]);

  // Initialize playback and Gemini client once
  useEffect(() => {
    playbackRef.current = new AudioPlaybackController();

    playbackRef.current.onPlaybackComplete = () => {
      console.log("[Playback] All audio chunks finished playing.");
      setAiSpeaking(false);
    };

    geminiRef.current = new GeminiLiveClient(
      ephemeralToken,
      config,
      // onAudioReceived
      (pcmData) => {
        if (playbackRef.current) {
          setAiSpeaking(true);
          playbackRef.current.playChunk(pcmData);
        }
      },
      // onTranscriptUpdate
      (entries) => {
        setTranscript(entries);
      },
      // onTurnComplete
      () => {
        setAiSpeaking(false);
      },
      // onStatusChange
      (newStatus) => {
        setStatus(newStatus);
      }
    );

    return () => {
      geminiRef.current?.disconnect();
      playbackRef.current?.stop();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ephemeralToken]);

  const startInterview = async () => {
    // init() must be called inside a user gesture to unlock AudioContext
    playbackRef.current?.init();
    geminiRef.current?.connect();
    setIsConnected(true);
    setInterviewEnded(false);
    setReport(null);
    setReportError(null);
    setTranscript([]);
    setStatus("🔗 Connecting...");
  };

  const stopInterview = () => {
    geminiRef.current?.disconnect();
    playbackRef.current?.stop();
    setIsConnected(false);
    setAiSpeaking(false);
    setInterviewEnded(true);
    setStatus("Interview Ended");
  };

  const generateReport = async () => {
    setIsGeneratingReport(true);
    setReportError(null);
    try {
      const transcriptText = transcript
        .map((e) => `${e.role === "ai" ? "Interviewer" : "Candidate"}: ${e.text}`)
        .join("\n");

      const res = await fetch("http://localhost:8000/api/evaluate-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: transcriptText }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.detail || `Server error: ${res.status}`);
      }
      const data = await res.json();
      if (data.error) {
        throw new Error(data.error);
      }
      setReport(data.report);
    } catch (err: any) {
      console.error("Failed to generate report:", err);
      setReportError(err.message || "Unknown error occurred");
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const downloadReportAsHTML = () => {
    if (!report) return;

    const scoreEntries = Object.entries(report["Section-wise Scores"] || {});
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Interview Evaluation Report</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', system-ui, sans-serif; background: #0f172a; color: #e2e8f0; padding: 40px; }
    .container { max-width: 800px; margin: 0 auto; }
    h1 { font-size: 28px; text-align: center; margin-bottom: 8px; background: linear-gradient(135deg, #60a5fa, #a78bfa); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .subtitle { text-align: center; color: #94a3b8; margin-bottom: 32px; }
    .card { background: #1e293b; border-radius: 12px; padding: 24px; margin-bottom: 20px; border: 1px solid #334155; }
    .card h2 { font-size: 18px; color: #60a5fa; margin-bottom: 16px; }
    .overall-score { text-align: center; font-size: 64px; font-weight: 800; background: linear-gradient(135deg, #34d399, #60a5fa); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .score-label { text-align: center; color: #94a3b8; font-size: 14px; margin-bottom: 4px; }
    .readiness { text-align: center; margin-top: 8px; padding: 6px 16px; display: inline-block; border-radius: 20px; font-weight: 600; font-size: 14px; background: #1e3a5f; color: #60a5fa; }
    .readiness-wrap { text-align: center; }
    .score-bar { margin-bottom: 12px; }
    .score-bar .label { display: flex; justify-content: space-between; margin-bottom: 4px; font-size: 14px; }
    .score-bar .bar { height: 8px; background: #334155; border-radius: 4px; overflow: hidden; }
    .score-bar .fill { height: 100%; border-radius: 4px; background: linear-gradient(90deg, #60a5fa, #a78bfa); }
    ul { list-style: none; padding: 0; }
    ul li { padding: 8px 0; border-bottom: 1px solid #334155; font-size: 14px; line-height: 1.6; }
    ul li:last-child { border: none; }
    ul li::before { content: "•"; color: #60a5fa; font-weight: bold; margin-right: 8px; }
    .summary { font-size: 14px; line-height: 1.8; color: #cbd5e1; }
    .transcript .line { padding: 6px 0; font-size: 13px; line-height: 1.6; }
    .transcript .ai { color: #93c5fd; }
    .transcript .user { color: #86efac; }
  </style>
</head>
<body>
  <div class="container">
    <h1>Interview Evaluation Report</h1>
    <p class="subtitle">AI Interview Assistant — Detailed Performance Analysis</p>
    <div class="card">
      <p class="score-label">Overall Score</p>
      <p class="overall-score">${report["Overall Score"]}/100</p>
      <div class="readiness-wrap"><span class="readiness">${report["Hiring Readiness Estimate"]}</span></div>
    </div>
    <div class="card">
      <h2>Section-wise Scores</h2>
      ${scoreEntries.map(([k, v]) => `<div class="score-bar"><div class="label"><span>${k}</span><span>${v}/100</span></div><div class="bar"><div class="fill" style="width:${v}%"></div></div></div>`).join("")}
    </div>
    <div class="card"><h2>Strengths</h2><ul>${(report.Strengths || []).map((s: string) => `<li>${s}</li>`).join("")}</ul></div>
    <div class="card"><h2>Areas for Improvement</h2><ul>${(report.Weaknesses || []).map((s: string) => `<li>${s}</li>`).join("")}</ul></div>
    <div class="card"><h2>Improvement Suggestions</h2><ul>${(report["Improvement Suggestions"] || []).map((s: string) => `<li>${s}</li>`).join("")}</ul></div>
    <div class="card"><h2>Recommended Learning Areas</h2><ul>${(report["Recommended Learning Areas"] || []).map((s: string) => `<li>${s}</li>`).join("")}</ul></div>
    <div class="card"><h2>Interview Summary</h2><p class="summary">${report["Interview Summary"]}</p></div>
    <div class="card transcript"><h2>Full Transcript</h2>${transcript.map((e) => `<div class="line ${e.role === "ai" ? "ai" : "user"}">${e.role === "ai" ? "🤖 Interviewer" : "🎤 Candidate"}: ${e.text}</div>`).join("")}</div>
  </div>
</body>
</html>`;

    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "interview_report.html";
    a.click();
    URL.revokeObjectURL(url);
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-400";
    if (score >= 60) return "text-blue-400";
    if (score >= 40) return "text-yellow-400";
    return "text-red-400";
  };

  return (
    <div className="flex flex-col items-center p-8 max-w-4xl mx-auto space-y-8 bg-gray-900 text-white min-h-screen rounded-xl shadow-2xl">
      <div className="text-center">
        <h2 className="text-3xl font-bold mb-2 tracking-tight">AI Interview Room</h2>
        <div className={`px-4 py-1 rounded-full text-sm font-semibold inline-block transition-colors ${
          isConnected
            ? aiSpeaking
              ? 'bg-purple-500/20 text-purple-300'
              : 'bg-green-500/20 text-green-400'
            : interviewEnded
            ? 'bg-yellow-500/20 text-yellow-300'
            : 'bg-gray-700 text-gray-300'
        }`}>
          {status}
        </div>
      </div>

      {/* Animated visualizer */}
      <div className="flex items-center justify-center space-x-1 h-16">
        {Array.from({ length: 12 }).map((_, i) => (
          <div
            key={i}
            className={`w-1.5 rounded-full transition-all duration-150 ${
              aiSpeaking ? 'bg-purple-400' : isConnected ? 'bg-green-400' : 'bg-gray-600'
            }`}
            style={{
              height: isConnected ? `${Math.random() * 40 + 8}px` : '8px',
              animation: isConnected ? `pulse ${0.5 + i * 0.1}s ease-in-out infinite alternate` : 'none'
            }}
          />
        ))}
      </div>

      <div className="flex space-x-4">
        {!isConnected && !interviewEnded ? (
          <button id="start-interview-btn" onClick={startInterview}
            className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-500 transition-all px-8 py-4 rounded-full text-lg font-medium shadow-[0_0_15px_rgba(37,99,235,0.5)]">
            <PlaySquare className="w-6 h-6" /><span>Start Interview</span>
          </button>
        ) : isConnected ? (
          <button id="stop-interview-btn" onClick={stopInterview}
            className="flex items-center space-x-2 bg-red-600 hover:bg-red-500 transition-all px-8 py-4 rounded-full text-lg font-medium shadow-[0_0_15px_rgba(220,38,38,0.5)]">
            <Square className="w-6 h-6" /><span>End Interview</span>
          </button>
        ) : (
          <>
            <button onClick={generateReport} disabled={isGeneratingReport || transcript.length === 0}
              className="flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 disabled:from-gray-600 disabled:to-gray-600 transition-all px-6 py-3 rounded-full text-base font-medium shadow-lg">
              {isGeneratingReport ? <Loader2 className="w-5 h-5 animate-spin" /> : <FileText className="w-5 h-5" />}
              <span>{isGeneratingReport ? "Generating..." : "Generate Report"}</span>
            </button>
            <button onClick={startInterview}
              className="flex items-center space-x-2 bg-gray-700 hover:bg-gray-600 transition-all px-6 py-3 rounded-full text-base font-medium">
              <PlaySquare className="w-5 h-5" /><span>New Interview</span>
            </button>
          </>
        )}
      </div>

      {/* Report Error */}
      {reportError && (
        <div className="w-full p-4 bg-red-900/40 border border-red-700 rounded-lg text-red-300 text-sm">
          ⚠️ Report generation failed: {reportError}. Please try again.
        </div>
      )}

      {/* Live Transcript */}
      <div className="w-full bg-gray-800 rounded-xl p-6 h-96 overflow-y-auto border border-gray-700">
        <h3 className="text-lg font-semibold mb-4 text-gray-400">Live Transcript</h3>
        <div className="space-y-3">
          {transcript.length === 0 ? (
            <p className="text-gray-500 italic text-center mt-10">Conversation will appear here once the interview starts...</p>
          ) : (
            transcript.map((entry, i) => (
              <div key={i} className={`text-sm leading-relaxed ${entry.role === "ai" ? "text-blue-300" : "text-green-300"}`}>
                <span className="font-semibold">{entry.role === "ai" ? "🤖 Interviewer: " : "🎤 You: "}</span>
                {entry.text}
              </div>
            ))
          )}
          <div ref={transcriptEndRef} />
        </div>
      </div>

      {/* Evaluation Report */}
      {report && (
        <div className="w-full space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-500">
              Evaluation Report
            </h3>
            <button onClick={downloadReportAsHTML}
              className="flex items-center space-x-2 bg-green-600 hover:bg-green-500 transition-all px-5 py-2.5 rounded-full text-sm font-medium">
              <Download className="w-4 h-4" /><span>Download Report</span>
            </button>
          </div>

          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 text-center">
            <p className="text-gray-400 text-sm mb-1">Overall Score</p>
            <p className={`text-6xl font-extrabold ${getScoreColor(report["Overall Score"])}`}>
              {report["Overall Score"]}<span className="text-2xl text-gray-500">/100</span>
            </p>
            <span className="mt-3 inline-block px-4 py-1.5 rounded-full text-sm font-semibold bg-blue-500/20 text-blue-300">
              {report["Hiring Readiness Estimate"]}
            </span>
          </div>

          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h4 className="text-lg font-semibold text-gray-300 mb-4">Section-wise Scores</h4>
            <div className="space-y-3">
              {Object.entries(report["Section-wise Scores"] || {}).map(([section, score]) => (
                <div key={section}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-300">{section}</span>
                    <span className={getScoreColor(score as number)}>{String(score)}/100</span>
                  </div>
                  <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-500"
                      style={{ width: `${score}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h4 className="text-lg font-semibold text-green-400 mb-3">✅ Strengths</h4>
              <ul className="space-y-2">
                {(report.Strengths || []).map((s, i) => (
                  <li key={i} className="text-sm text-gray-300 leading-relaxed">• {s}</li>
                ))}
              </ul>
            </div>
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h4 className="text-lg font-semibold text-red-400 mb-3">⚠️ Areas for Improvement</h4>
              <ul className="space-y-2">
                {(report.Weaknesses || []).map((s, i) => (
                  <li key={i} className="text-sm text-gray-300 leading-relaxed">• {s}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h4 className="text-lg font-semibold text-yellow-400 mb-3">💡 Improvement Suggestions</h4>
            <ul className="space-y-2">
              {(report["Improvement Suggestions"] || []).map((s, i) => (
                <li key={i} className="text-sm text-gray-300 leading-relaxed">• {s}</li>
              ))}
            </ul>
          </div>

          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h4 className="text-lg font-semibold text-purple-400 mb-3">📚 Recommended Learning Areas</h4>
            <div className="flex flex-wrap gap-2">
              {(report["Recommended Learning Areas"] || []).map((s, i) => (
                <span key={i} className="px-3 py-1.5 bg-purple-500/20 text-purple-300 rounded-full text-sm font-medium">{s}</span>
              ))}
            </div>
          </div>

          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h4 className="text-lg font-semibold text-gray-300 mb-3">📝 Interview Summary</h4>
            <p className="text-sm text-gray-400 leading-relaxed">{report["Interview Summary"]}</p>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes pulse {
          from { transform: scaleY(0.4); }
          to { transform: scaleY(1); }
        }
      `}</style>
    </div>
  );
}
