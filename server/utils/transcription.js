const fs = require('fs');
const Groq = require('groq-sdk');
require('dotenv').config();

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

/**
 * Transcribe using Groq Whisper large-v3
 */
const transcribeAudio = async (audioFilePath) => {
    console.log(`Transcribing ${audioFilePath} with Groq Whisper...`);
    
    // Check file size. If > 25MB, we must warn, or ideally implement chunking.
    const stats = fs.statSync(audioFilePath);
    if (stats.size > 25 * 1024 * 1024) {
        console.warn('File is larger than 25MB. Groq API might fail depending on limits.');
    }

    const transcription = await groq.audio.transcriptions.create({
        file: fs.createReadStream(audioFilePath),
        model: "whisper-large-v3",
        response_format: "verbose_json", // for timestamps
    });

    return transcription;
};

/**
 * Correct transcription with Groq Llama 3
 */
const correctTranscription = async (rawSegments) => {
    console.log('Correcting transcription with Groq Llama 3 (Free)...');
    
    const fullText = rawSegments.text || rawSegments.map(s => s.text).join(" ");
    
    // Using Llama-3-70b via Groq which is free and handles text manipulation perfectly
    const response = await groq.chat.completions.create({
        messages: [
            {
                role: "system",
                content: "You are an expert audio transcript editor. The raw transcription provided is often a CALL RECORDING containing MULTIPLE SPEAKERS who may be speaking DIFFERENT LANGUAGES mixed together. Your core mission is to clean up the transcript formatting so it reads clearly like a professional script. \n\nCRITICAL RULES:\n1. Separate logical dialogue paragraphs (add line breaks when it seems a different speaker is talking or a new topic starts).\n2. If different languages are spoken, LEAVE THEM EXACTLY AS THEY ARE (do not translate them here).\n3. Remove obvious stutters and filler words.\n4. Do NOT summarize or delete actual context. Respond ONLY with the formatted text."
            },
            {
                role: "user",
                content: `Here is the raw transcription:\n\n${fullText}`
            }
        ],
        model: "llama-3.3-70b-versatile", // Free on Groq
        temperature: 0.2,
    });

    return response.choices[0]?.message?.content || "";
};

/**
 * Translate using Groq Llama 3
 */
const translateText = async (text, targetLang = 'EN-US') => {
    console.log(`Translating to ${targetLang} using Groq Llama 3 (Free)...`);
    
    const response = await groq.chat.completions.create({
        messages: [
            {
                role: "system",
                content: `You are an expert translator. Translate the following text into ${targetLang}. Respond ONLY with the translated text, do not add any additional commentary or quotes.`
            },
            {
                role: "user",
                content: text
            }
        ],
        model: "llama-3.3-70b-versatile", // Free on Groq
        temperature: 0.2,
    });

    return response.choices[0]?.message?.content || "";
};

module.exports = {
    transcribeAudio,
    correctTranscription,
    translateText
};
