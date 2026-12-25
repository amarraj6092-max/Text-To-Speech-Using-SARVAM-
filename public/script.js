document.addEventListener('DOMContentLoaded', () => {

    /* ================= 1. CHARACTER COUNTER ================= */
    const textInput = document.getElementById('textInput');
    const charCount = document.getElementById('charCount');

    function updateCharCount() {
        const text = textInput.value;
        const chars = text.length;
        const lines = text.split(/\r\n|\r|\n/).length;
        charCount.textContent = `${chars} characters (${lines} lines)`;
    }

    textInput.addEventListener('input', updateCharCount);


    /* ================= 2. VOICE SELECTION & FILTERING ================= */
    const voiceItems = document.querySelectorAll('.voice-item');
    const genderBtns = document.querySelectorAll('.gender-btns button');
    const voiceSearch = document.getElementById('voiceSearch');

    let selectedSpeaker = 'priya'; // Default speaker

    // Function to apply both gender and search filter
    function filterVoices() {
        const activeGender = document.querySelector('.gender-btns button.active').dataset.gender;
        const query = voiceSearch.value.toLowerCase();

        voiceItems.forEach(item => {
            const itemGender = item.dataset.gender || 'all';
            const name = item.querySelector('span').textContent.toLowerCase();

            const matchesGender = (activeGender === 'all' || itemGender === activeGender);
            const matchesSearch = name.includes(query);

            item.style.display = (matchesGender && matchesSearch) ? 'flex' : 'none';
        });
    }

    // Gender button click
    genderBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            genderBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            filterVoices();
        });
    });

    // Search input
    voiceSearch.addEventListener('input', filterVoices);

    // Voice item click (select speaker)
    voiceItems.forEach(item => {
        item.addEventListener('click', (e) => {
            // Agar Preview button pe click hua toh select mat karo
            if (e.target.classList.contains('preview-btn')) return;

            voiceItems.forEach(i => i.classList.remove('selected'));
            item.classList.add('selected');
            selectedSpeaker = item.dataset.speaker;
            console.log('Selected speaker:', selectedSpeaker);
        });
    });


    /* ================= 3. PREVIEW BUTTON (Browser Demo) ================= */
    /* ================= 3. PREVIEW BUTTON (Sarvam API) ================= */
const previewBtns = document.querySelectorAll('.preview-btn');

previewBtns.forEach(btn => {
    btn.addEventListener('click', async (e) => {
        e.stopPropagation();

        const item = btn.closest('.voice-item');
        const speaker = item.dataset.speaker;
        const voiceName = item.querySelector('span').textContent;

        // Button loading state
        const originalText = btn.textContent;
        btn.textContent = 'Loading...';
        btn.disabled = true;

        try {
            const response = await fetch('/api/tts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    text: `नमस्ते, मैं ${voiceName.split(' - ')[0]} हूँ।`,
                    language_code: 'hi-IN',
                    speaker: speaker,
                    pace: 1.0
                })
            });

            if (!response.ok) throw new Error('Preview failed');

            const data = await response.json();

            // Base64 → Blob → Play
            const audioBytes = atob(data.audio);
            const audioArray = new Uint8Array(audioBytes.length);
            for (let i = 0; i < audioBytes.length; i++) {
                audioArray[i] = audioBytes.charCodeAt(i);
            }
            const audioBlob = new Blob([audioArray], { type: 'audio/wav' });
            const audioUrl = URL.createObjectURL(audioBlob);

            const previewAudio = new Audio(audioUrl);
            previewAudio.play();

        } catch (error) {
            console.error('Preview error:', error);
            alert('Preview failed: ' + error.message);
        } finally {
            btn.textContent = originalText;
            btn.disabled = false;
        }
    });
});
    /* ================= 4. IMPORT FILE ================= */
    const importBtn = document.querySelector('.import-btn');

    importBtn.addEventListener('click', () => {
        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = '.txt';

        fileInput.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (event) => {
                textInput.value = event.target.result;
                updateCharCount();
            };
            reader.readAsText(file);
        };

        fileInput.click();
    });


    /* ================= 5. SYNTHESIZE BUTTON (Real API Call) ================= */
    const synthesizeBtn = document.getElementById('synthesizeBtn');
    const audioPlayer = document.getElementById('audioPlayer');

    synthesizeBtn.addEventListener('click', async () => {
        const text = textInput.value.trim();

        if (!text) {
            alert('Please enter some text first!');
            return;
        }

        // Loading state
        synthesizeBtn.disabled = true;
        synthesizeBtn.textContent = 'Synthesizing...';

        try {
            const selectedLanguage = document.getElementById('voiceLanguage').value;

            const response = await fetch('/api/tts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    text: text,
                    language_code: selectedLanguage, // ab dropdown se direct hi-IN / en-IN jayega
                    speaker: selectedSpeaker,        // ab selected voice jayegi
                    pace: 1.0
                })
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.details || err.error || 'TTS failed');
            }

            const data = await response.json();

            // Base64 audio ko playable blob mein convert karo
            const audioBytes = atob(data.audio);
            const audioArray = new Uint8Array(audioBytes.length);
            for (let i = 0; i < audioBytes.length; i++) {
                audioArray[i] = audioBytes.charCodeAt(i);
            }
            const audioBlob = new Blob([audioArray], { type: 'audio/wav' });
            const audioUrl = URL.createObjectURL(audioBlob);

            audioPlayer.src = audioUrl;
            audioPlayer.style.display = 'block';
            audioPlayer.play();

        } catch (error) {
            console.error('TTS Error:', error);
            alert('TTS failed: ' + error.message);
        } finally {
            synthesizeBtn.disabled = false;
            synthesizeBtn.textContent = 'Generate Audio'; // HTML ke hisaab se text wapas
        }
    });

});