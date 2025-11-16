from flask import Flask, request, jsonify, send_from_directory
import joblib
import librosa
import numpy as np
import os
import random
from gtts import gTTS
from flask_cors import CORS

app = Flask(__name__)
CORS(app)  # Allow frontend requests
os.makedirs("static", exist_ok=True)

MODEL_PATH = os.path.join(os.path.dirname(__file__), 'audio_emotion_model.joblib')
model = joblib.load(MODEL_PATH)

# ---------------- FEATURE EXTRACTION ----------------
def extract_features(file_path):
    y, sr = librosa.load(file_path, sr=None)
    mfccs = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=13)
    return np.mean(mfccs, axis=1).reshape(1, -1)

# ---------------- SHLOKAS BY EMOTION ----------------
SHLOKAS = {
    'H': [  # Happy
        {
            "shloka": "आनन्दं परमं रूपं शान्तं नित्यमनुत्तमम्।",
            "meaning": "The ultimate form of joy is peaceful, eternal, and beyond compare."
        },
        {
            "shloka": "सुखार्थिनः कुतो विद्या, नास्ति विद्या सुखार्थिनी।",
            "meaning": "Those who seek comfort rarely gain wisdom; those who seek wisdom gain true happiness."
        }
    ],
    'S': [  # Sad
        {
            "shloka": "मा कर्मफलहेतुर्भूः, मा ते सङ्गोऽस्त्वकर्मणि॥",
            "meaning": "Do your duty without worrying about the result — peace will come naturally."
        },
        {
            "shloka": "उद्यमेन हि सिद्ध्यन्ति कार्याणि न मनोरथैः।",
            "meaning": "Success comes through effort, not by mere wishes."
        }
    ],
    'A': [  # Angry
        {
            "shloka": "क्रोधाद्भवति सम्मोहः, सम्मोहात्स्मृतिविभ्रमः॥",
            "meaning": "From anger arises delusion; from delusion, loss of memory — control your temper."
        }
    ],
    'F': [  # Fear
        {
            "shloka": "न भयम् विद्यते यत्र, ज्ञानदीपप्रकाशिते।",
            "meaning": "There is no fear where the light of knowledge shines."
        }
    ],
    'U': [  # Unknown / Neutral
        {
            "shloka": "शान्तिः परमं सुखम्।",
            "meaning": "Peace itself is the highest form of happiness."
        }
    ]
}

# ---------------- API ROUTE ----------------
@app.route('/predict', methods=['POST'])
def predict_emotion():
    if 'file' not in request.files:
        return jsonify({'error': 'No file uploaded'}), 400

    file = request.files['file']
    file_path = os.path.join('temp.wav')
    file.save(file_path)

    features = extract_features(file_path)
    emotion = model.predict(features)[0]
    shloka_data = random.choice(SHLOKAS.get(emotion, SHLOKAS['U']))

    # ---------- Generate TTS ----------
    shloka_audio_path = f"static/{emotion}_shloka.mp3"
    meaning_audio_path = f"static/{emotion}_meaning.mp3"

    tts_shloka = gTTS(text=shloka_data['shloka'], lang='hi')
    tts_meaning = gTTS(text=shloka_data['meaning'], lang='hi')

    tts_shloka.save(shloka_audio_path)
    tts_meaning.save(meaning_audio_path)

    # Clean up uploaded temp file
    os.remove(file_path)

    return jsonify({
        'emotion': emotion,
        'shloka': shloka_data['shloka'],
        'meaning': shloka_data['meaning'],
        'shloka_audio': f"/static/{emotion}_shloka.mp3",
        'meaning_audio': f"/static/{emotion}_meaning.mp3"
    })

@app.route('/')
def home():
    return "🎵 Emotion Detection + Shloka API with Voice Output Running!"

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5001, debug=True)
