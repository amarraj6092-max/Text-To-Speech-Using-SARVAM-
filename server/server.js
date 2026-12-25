import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// TTS API route
app.post('/api/tts', async (req, res) => {
    try {
        const { text, language_code, speaker, pace } = req.body;

        if (!text || !text.trim()) {
            return res.status(400).json({ error: 'Text is required' });
        }

        const apiKey = process.env.SARVAM_API_KEY;
        if (!apiKey) {
            return res.status(500).json({ error: 'SARVAM_API_KEY not configured' });
        }

        const response = await fetch('https://api.sarvam.ai/text-to-speech', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'api-subscription-key': apiKey
            },
            body: JSON.stringify({
                text: text,
                language_code: language_code || 'hi-IN',
                speaker: speaker || 'shubh',
                model: 'bulbul:v3',
                pace: pace || 1.0,
                speech_sample_rate: 22050
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('Sarvam API error:', response.status, errorText);
            return res.status(response.status).json({ 
                error: 'TTS API failed', 
                details: errorText 
            });
        }

        const data = await response.json();

        // Response mein audios array hota hai (base64 encoded)
        if (!data.audios || !data.audios[0]) {
            return res.status(500).json({ error: 'No audio data received' });
        }

        // Base64 audio ko frontend ko bhejo
        res.json({
            audio: data.audios[0],
            format: 'wav',
            request_id: data.request_id
        });

    } catch (error) {
        console.error('Server error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Serve frontend
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Server running at http://localhost:${PORT}`);
});