# Flask framework + tools
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS

# ML model loader
import joblib
# Audio processing  
import librosa
import numpy as np

# File operations / random selection
import os
import random

# Text-to-speech
from gtts import gTTS, gTTSError
import requests


# --- Set up the Flask app ---
app = Flask(__name__)
CORS(app)
os.makedirs("static", exist_ok=True)

# Load the trained emotion detection model
MODEL_PATH = os.path.join(os.path.dirname(__file__), 'audio_emotion_model.joblib')
model = joblib.load(MODEL_PATH)


# --- Extract MFCC features from audio ---
def extract_features(file_path):
    """Returns average MFCC features used by the model."""
    y, sr = librosa.load(file_path, sr=None)
    mfccs = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=13)
    return np.mean(mfccs, axis=1).reshape(1, -1)


# --- Emotion-wise shlokas ---
SHLOKAS = {
    'H': [
        {"shloka": "आनन्दं परमं रूपं शान्तं नित्यमनुत्तमम्।",
         "meaning": "The ultimate form of joy is peaceful, eternal, and beyond compare."},
        {"shloka": "सुखार्थिनः कुतो विद्या, नास्ति विद्या सुखार्थिनी।",
         "meaning": "Those who seek comfort rarely gain wisdom; those who seek wisdom gain true happiness."}
    ],
    'S': [
        {"shloka": "मा कर्मफलहेतुर्भूः, मा ते सङ्गोऽस्त्वकर्मणि॥",
         "meaning": "Do your duty without worrying about the result — peace will come naturally."},
        {"shloka": "उद्यमेन हि सिद्ध्यन्ति कार्याणि न मनोरथैः।",
         "meaning": "Success comes through effort, not by mere wishes."}
    ],
    'A': [
        {"shloka": "क्रोधाद्भवति सम्मोहः, सम्मोहात्स्मृतिविभ्रमः॥",
         "meaning": "From anger arises delusion; from delusion, loss of memory — control your temper."}
    ],
    'F': [
        {"shloka": "न भयम् विद्यते यत्र, ज्ञानदीपप्रकाशिते।",
         "meaning": "There is no fear where the light of knowledge shines."}
    ],
    'U': [
        {"shloka": "शान्तिः परमं सुखम्।",
         "meaning": "Peace itself is the highest form of happiness."}
    ]
}
# --- API: predict emotion + return shloka ---
@app.route('/predict', methods=['POST'])
def predict_emotion():
    """Handles the uploaded audio and gives back emotion + shloka."""
    
    if 'file' not in request.files:
        return jsonify({'error': 'No file uploaded'}), 400

    file = request.files['file']
    file_path = 'temp.wav'
    file.save(file_path)

    # Predict emotion
    features = extract_features(file_path)
    emotion = model.predict(features)[0]

    # Pick one shloka for this emotion
    shloka_data = random.choice(SHLOKAS.get(emotion, SHLOKAS['U']))

    # TTS output files
    shloka_audio_path = f"static/{emotion}_shloka.mp3"
    meaning_audio_path = f"static/{emotion}_meaning.mp3"

    shloka_audio_generated = False
    meaning_audio_generated = False

    # Try generating speech
    try:
        gTTS(text=shloka_data['shloka'], lang='hi').save(shloka_audio_path)
        gTTS(text=shloka_data['meaning'], lang='hi').save(meaning_audio_path)
        shloka_audio_generated = True
        meaning_audio_generated = True
    except (gTTSError, requests.exceptions.RequestException) as e:
        app.logger.warning('gTTS failed: %s', e)

    os.remove(file_path)

    return jsonify({
        'emotion': emotion,
        'shloka': shloka_data['shloka'],
        'meaning': shloka_data['meaning'],                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     
        'shloka_audio': f"/static/{emotion}_shloka.mp3" if shloka_audio_generated else None,
        'meaning_audio': f"/static/{emotion}_meaning.mp3" if meaning_audio_generated else None,
        'tts_error': None if (shloka_audio_generated and meaning_audio_generated)
                    else 'gTTS failed — check network/SSL'
    })


# --- Basic home page ---
@app.route('/')
def home():
    return "🎵 Emotion Detection + Shloka API Running!"


# --- Run the server ---
if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5001, debug=True)
