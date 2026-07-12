"use client";

import { useState } from "react";
import InterviewInterface from "@/components/InterviewInterface";
import SetupForm from "@/components/SetupForm";
import { InterviewConfig } from "@/types";

export default function Home() {
  const [config, setConfig] = useState<InterviewConfig | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSetupComplete = async (cfg: InterviewConfig) => {
    setIsLoading(true);
    try {
      const res = await fetch("http://localhost:8000/api/token", { method: "POST" });
      if (!res.ok) throw new Error("Failed to fetch token");
      const data = await res.json();
      setToken(data.token);
      setConfig(cfg);
    } catch (err) {
      console.error("Failed to fetch token", err);
      alert("Error initializing interview room. Is the backend running?");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-black text-white p-6">
      <div className="container mx-auto py-12">
        <header className="text-center mb-12">
          <h1 className="text-4xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-600">
            AI Interview Assistant
          </h1>
          <p className="text-gray-400 mt-2">Practice with a highly realistic, context-aware AI interviewer</p>
        </header>

        {!config || !token ? (
          isLoading ? (
            <div className="text-center mt-20 text-xl animate-pulse text-blue-400">Initializing Interview Room...</div>
          ) : (
            <SetupForm onSetupComplete={handleSetupComplete} />
          )
        ) : (
          <InterviewInterface ephemeralToken={token} config={config} />
        )}
      </div>
    </main>
  );
}
