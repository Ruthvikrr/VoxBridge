const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const { processAudio } = require('./utils/audioProcessor');
const { transcribeAudio, correctTranscription, translateText } = require('./utils/transcription');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Set up multer for file uploads
const uploadFolder = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadFolder)) {
    fs.mkdirSync(uploadFolder, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadFolder);
    },
    filename: (req, file, cb) => {
        cb(null, `${Date.now()}-${file.originalname}`);
    }
});

const upload = multer({ storage });

// Single User Auth Middleware
const requireAuth = (req, res, next) => {
    const password = req.headers['x-api-key'];
    if (!password || password !== process.env.USER_PASSWORD) {
        return res.status(401).json({ error: 'Unauthorized: Invalid password' });
    }
    next();
};

app.post('/api/process', requireAuth, upload.single('audio'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No audio file uploaded.' });
        }

        console.log(`Received file: ${req.file.path}`);
        const inputPath = req.file.path;
        const processedAudioPath = `${inputPath}-processed.wav`;

        const targetLang = req.body.targetLang; // optional

        // Step 1: Pre-processing with ffmpeg
        console.log('Step 1: Skipped local FFMPEG to prevent audio degradation.');
        // await processAudio(inputPath, processedAudioPath);

        // Step 2: Transcription with Groq Whisper
        console.log('Step 2: Transcription...');
        // Groq API supports almost all raw audio extensions natively without conversion needed
        const rawTranscription = await transcribeAudio(inputPath);
        console.log('\n[DEBUG] Raw Whisper Output:', (rawTranscription.text || "NO_TEXT_FOUND").substring(0, 150), '...\n');

        // Step 3: Correction with LLaMA
        console.log('Step 3: Correction Agent...');
        const correctedText = await correctTranscription(rawTranscription);
        console.log('\n[DEBUG] Corrected output:', correctedText.substring(0, 150), '...\n');

        // Step 4: Translation (Optional)
        let translatedText = null;
        if (targetLang) {
            console.log('Step 4: Translation...');
            translatedText = await translateText(correctedText, targetLang);
        }

        // Cleanup local files
        try {
            fs.unlinkSync(inputPath);
            // fs.unlinkSync(processedAudioPath);
        } catch (cleanupErr) {
            console.error('Error cleaning up files:', cleanupErr);
        }

        res.json({
            success: true,
            rawTranscription: rawTranscription,
            correctedText,
            translatedText
        });
    } catch (err) {
        console.error('Processing error:', err);
        res.status(500).json({ error: `Processing error: ${err.message}`, details: err.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
});
