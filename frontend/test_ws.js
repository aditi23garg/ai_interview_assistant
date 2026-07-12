const WebSocket = require('ws');
require('dotenv').config({ path: 'c:/Users/Admin/Desktop/ai_interview_assistant/backend/.env' });

const token = process.env.GEMINI_API_KEY;
if (!token) {
  console.error("No API key found");
  process.exit(1);
}

const url = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${token}`;
console.log("Connecting...");

const ws = new WebSocket(url);

ws.on('open', () => {
  console.log("Connected. Sending setup...");
  const setupMsg = {
    setup: {
      model: "models/gemini-2.5-flash-native-audio-preview-12-2025",
      generationConfig: {
        responseModalities: ["AUDIO"],
      }
    }
  };
  ws.send(JSON.stringify(setupMsg));
});

ws.on('message', (data) => {
  const text = data.toString();
  console.log("Received:", text.substring(0, 200) + (text.length > 200 ? "..." : ""));
  try {
    const msg = JSON.parse(text);
    if (msg.setupComplete) {
      console.log("Setup complete! Sending dummy audio payload...");
      
      const samples = 16000;
      const pcm16Data = new Int16Array(samples);
      const uint8Array = new Uint8Array(pcm16Data.buffer);
      const base64Audio = Buffer.from(uint8Array).toString('base64');

      ws.send(JSON.stringify({
        realtimeInput: {
          mediaChunks: [{
            mimeType: "audio/pcm;rate=16000",
            data: base64Audio
          }]
        }
      }));
      ws.send(JSON.stringify({
        clientContent: {
          turns: [{ role: "user", parts: [{ text: " " }] }],
          turnComplete: true
        }
      }));
    }

    if (msg.serverContent && msg.serverContent.turnComplete) {
      console.log("Turn complete received from server. Closing.");
      ws.close();
    }
  } catch(e) {
    console.error("Parse error", e);
  }
});

ws.on('error', (err) => console.error("WS Error:", err));
ws.on('close', (code, reason) => console.log("Closed", code, reason.toString()));
