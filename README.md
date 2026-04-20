# VoxBridge AI

![VoxBridge AI](https://img.shields.io/badge/AI-Powered-blue) ![License](https://img.shields.io/badge/License-MIT-green)

VoxBridge AI is a robust, high-accuracy audio transcription and translation web application designed specifically to handle chaotic, multi-lingual call recordings. The platform features an intelligent multi-stage pipeline utilizing Groq's high-speed Whisper APIs and LLaMA 3.3 models.

## ✨ Features
* **Multi-Lingual Transcription Support**: Automatically parses chaotic phone calls where speakers change languages mid-conversation.
* **Intelligent Diarization Formatting**: Separates speakers and topics into clean script-style dialogue paragraphs using LLaMA 3.3.
* **Direct File API Bypass**: Pushes raw audio/video files directly to Whisper Large V3 preventing normal FFMPEG static degradation.
* **In-Browser Free Translations**: Translates formatted transcriptions directly into over 15 targeted global languages.
* **Native File System Saving**: Automatically downloads results seamlessly to a defined folder on your computer without constant browser popups.

## 🚀 Tech Stack
* **Frontend**: React, Vite, Tailwind CSS (Glassmorphism UI)
* **Backend**: Node.js, Express, Multer
* **AI Models**: Groq Whisper Large V3 (Transcription), Groq LLaMA-3.3-70b-Versatile (Formatting & Translation)

## ⚙️ Installation

### 1. Clone the repository
```bash
git clone https://github.com/Ruthvikrr/VoxBridge.git
cd VoxBridge
```

### 2. Backend Setup
```bash
cd server
npm install
```
* Create a `.env` file in the `server/` directory:
```env
PORT=3001
USER_PASSWORD=your_secure_password
GROQ_API_KEY=gsk_your_groq_api_key
```
* Start the backend: `npm start` or `node index.js`

### 3. Frontend Setup
```bash
cd ../client
npm install
npm run dev
```

## 🔒 Security
The API integrates a secure gate (`USER_PASSWORD`) allowing you to securely host this on any VPS (like Hostinger) while protecting your AI API credits from external abuse.

## 🤝 Contribution
Feel free to open Issues or PRs!
