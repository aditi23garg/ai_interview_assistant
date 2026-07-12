<div align="center">
  
# 🎙️ AI Interview Voice Assistant

**An intelligent, low-latency, real-time voice interview platform powered by Google Gemini Multimodal Live API.**

[![Next.js](https://img.shields.io/badge/Next.js-14.2-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-18-blue?style=for-the-badge&logo=react)](https://reactjs.org/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-009688?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)
[![Gemini](https://img.shields.io/badge/Gemini_Live_API-Flash_2.5-8E75B2?style=for-the-badge&logo=google)](https://ai.google.dev/)
[![SQLite](https://img.shields.io/badge/SQLite-3-003B57?style=for-the-badge&logo=sqlite)](https://sqlite.org/)

</div>

---

## 📖 Overview

The **AI Interview Voice Assistant** is designed for candidates to practice interviews in a highly realistic and professional environment. By leveraging the **Gemini Multimodal Live API**, the application streams bidirectional audio in real-time, delivering a conversation flow that feels like a natural human interaction. 

It dynamically adapts questions based on the candidate's resume, job description, experience level, and real-time performance. Once the interview concludes, a comprehensive evaluation report is generated, scoring the candidate across multiple dimensions.

---

## ✨ Key Features

- **🗣️ Real-time Voice Interaction:** Ultra-low latency voice streaming using WebSockets. 
- **⚡ Continuous Mic Streaming:** Captures native browser audio, resamples it to 16kHz on the fly, and streams to Gemini's server-side VAD (Voice Activity Detection) for seamless turn-taking. No client-side VAD delay.
- **📄 Context-Aware:** Upload your Resume and Job Description. The AI tailors questions specifically to your background and the target role.
- **🧠 Adaptive Difficulty:** The AI adjusts the complexity of its questions dynamically based on how well you answer.
- **📜 Live Transcript:** Real-time speech-to-text transcript generation displayed seamlessly in the UI.
- **📊 Comprehensive Evaluation Report:** Generates a structured JSON report (powered by `gemini-3.5-flash`) scoring you on Technical Skills, Communication, Problem Solving, and Behavioral aspects.
- **📥 Downloadable Reports:** Export your detailed interview evaluation as a beautifully styled HTML/PDF file.

---

## 🛠️ Tech Stack

### Frontend
- **Framework:** Next.js 14 (App Router), React 18
- **Styling:** TailwindCSS, Lucide Icons
- **Audio Processing:** Native Web Audio API (`AudioContext`, `ScriptProcessorNode`) for real-time downsampling and PCM16 base64 encoding.
- **API Integration:** Native WebSockets for Gemini Live API

### Backend
- **Framework:** FastAPI (Python)
- **Database:** SQLite (managed via SQLAlchemy & Alembic)
- **AI Integration:** Google Generative AI SDK (`gemini-3.5-flash` for synchronous evaluations)
- **Security:** Secure ephemeral token generation for the Gemini Live API client.

---

## 🔄 System Architecture & Workflow

1. **Setup Phase:** The user provides their context (Resume, JD, Experience Level). The Next.js frontend sends this to the FastAPI backend, which stores it in SQLite and generates a secure ephemeral token using the Gemini API key.
2. **Connection Phase:** The frontend initializes a WebSocket connection directly to the `generativelanguage.googleapis.com` BidiGenerateContent endpoint using the token.
3. **Interview Phase:** 
   - The candidate's microphone audio is continuously captured, resampled to 16kHz, converted to Int16 PCM, and sent in ~100ms chunks over WebSockets.
   - Gemini processes the audio, performs VAD to detect turn completion, and streams back PCM audio chunks and transcript data.
   - The frontend decodes the base64 audio and queues it for smooth playback while muting the mic to prevent echo feedback.
4. **Evaluation Phase:** Once the interview ends, the full transcript is sent to a synchronous FastAPI endpoint (`/api/evaluate-sync`). The backend uses `gemini-3.5-flash` to generate a strict JSON evaluation report and returns it to the user.

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- Python 3.9+
- A valid [Google Gemini API Key](https://aistudio.google.com/)

### 1. Clone the Repository
```bash
git clone <repository-url>
cd ai_interview_assistant
```

### 2. Backend Setup
```bash
cd backend
# Create a virtual environment
python -m venv venv
# Activate it (Windows)
.\venv\Scripts\activate
# (Mac/Linux)
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create a .env file and add your Gemini API Key
echo "GEMINI_API_KEY=your_actual_api_key_here" > .env

# Run database migrations (if any) or just let SQLAlchemy create tables on run
# Start the FastAPI server
python -m uvicorn main:app --reload --port 8000
```
*The backend will be running at `http://localhost:8000`*

### 3. Frontend Setup
Open a new terminal window.
```bash
cd frontend

# Install dependencies
npm install

# Start the Next.js development server
npm run dev
```
*The frontend will be running at `http://localhost:3000`*

---

## 🧗 Challenges Overcome

1. **Audio Latency & VAD Delays:** Initially, client-side VAD (Voice Activity Detection) caused 2-4 second delays waiting for silence before sending batched audio. 
   - *Solution:* Ripped out client-side VAD entirely. Implemented continuous `ScriptProcessorNode` chunking (~32-100ms chunks) directly over WebSockets, letting Gemini's server-side VAD handle turn-taking natively for near-zero latency.
2. **Sample Rate Mismatches (Chipmunk Audio):** Browsers inherently capture mic audio at hardware native rates (e.g., 48kHz) and ignore `sampleRate: 16000` constraints. 
   - *Solution:* Built a custom linear interpolation resampler in the frontend to downsample from native rate to exactly 16000Hz before sending to Gemini, fixing garbled/noise transcriptions.
3. **API Rate Limiting:** Encountered `429 Quota Exceeded` errors on the free tier for evaluation generation.
   - *Solution:* Switched the evaluation endpoint to use a different model bucket (`gemini-3.5-flash`) and implemented a robust retry mechanism with exponential backoff on the backend.

---

## 🔮 Future Improvements

- **WebRTC Integration:** Transition from WebSockets to WebRTC for even lower latency and native UDP audio streaming.
- **Video Interviewing:** Integrate webcam analysis to evaluate candidate body language, eye contact, and facial expressions during the interview.
- **Custom System Prompts:** Allow users to define custom interviewer personalities (e.g., "Aggressive Technical Lead" or "Friendly HR Manager").
- **Persistent Dashboards:** Implement user authentication (OAuth) to save historical interview reports, track progress over time, and visualize learning curves.

---

<div align="center">
  <i>Built with ❤️ for better technical interviews.</i>
</div>
