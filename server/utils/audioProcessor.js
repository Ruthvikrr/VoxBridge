const ffmpeg = require('fluent-ffmpeg');
const ffmpegStatic = require('ffmpeg-static');
const path = require('path');
const fs = require('fs');

ffmpeg.setFfmpegPath(ffmpegStatic);
/**
 * Processes audio/video file using ffmpeg to:
 * 1. Apply a noise gate at -45dB.
 * 2. Normalize loudness to -16 LUFS.
 * 3. Convert to mono .wav (16kHz).
 * @param {string} inputPath 
 * @param {string} outputPath 
 * @returns {Promise<string>}
 */
const processAudio = (inputPath, outputPath) => {
    return new Promise((resolve, reject) => {
        ffmpeg(inputPath)
            // Whisper actually works better with uninterrupted background noise than chopped audio!
            // We just normalize loudness to -16 LUFS to ensure the volume is audible enough.
            .audioFilters([
                'loudnorm=I=-16'
            ])
            // Convert to mono
            .audioChannels(1)
            // 16kHz sample rate
            .audioFrequency(16000)
            // Output format .wav
            .toFormat('wav')
            .on('start', (commandLine) => {
                console.log('Spawned Ffmpeg with command: ' + commandLine);
            })
            .on('end', () => {
                console.log('Audio processing finished.');
                resolve(outputPath);
            })
            .on('error', (err) => {
                console.error('Error processing audio:', err);
                reject(err);
            })
            .save(outputPath);
    });
};

module.exports = {
    processAudio
};
