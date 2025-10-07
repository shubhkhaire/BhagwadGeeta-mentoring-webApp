from flask import Flask, request, jsonify
from flask_cors import CORS
from gtts import gTTS
import os
import random
import librosa
import numpy as np
import joblib

# --- FFMPEG DEBUGGING ---
from pydub.utils import which
import sys
ffmpeg_path = which("ffmpeg")
print(f"[DEBUG] Detected ffmpeg path: {ffmpeg_path}")
# If ffmpeg is not found, set it manually (uncomment and set your path if needed)
from pydub import AudioSegment

# Set your actual ffmpeg.exe path below if needed
ffmpeg_custom_path = r"C:\\Users\\rushi\\Downloads\\ffmpeg-8.0-essentials_build\\ffmpeg-8.0-essentials_build\\bin\\ffmpeg.exe"
print(f"[DEBUG] Using ffmpeg path: {ffmpeg_custom_path}")
if not os.path.isfile(ffmpeg_custom_path):
    print(f"[ERROR] ffmpeg.exe not found at: {ffmpeg_custom_path}", file=sys.stderr)
    raise FileNotFoundError(f"ffmpeg.exe not found at: {ffmpeg_custom_path}")
AudioSegment.converter = ffmpeg_custom_path
if not ffmpeg_path:
    print("[ERROR] ffmpeg not found in PATH! Please check your PATH or set AudioSegment.converter manually.", file=sys.stderr)


app = Flask(__name__)
CORS(app)

# Load trained model at startup
MODEL_PATH = os.path.join(os.path.dirname(__file__), 'audio_emotion_model.joblib')
if os.path.exists(MODEL_PATH):
    model = joblib.load(MODEL_PATH)
else:
    model = None

shlokas = {
    'happy': {
        'shloka': 'कर्मण्येवाधिकारस्ते मा फलेषु कदाचन',
        'meaning': 'तुम्हारा अधिकार केवल कर्म करने में है, फल में नहीं।'
    },
    'sad': {
        'shloka': 'दुखेष्वनुद्विग्नमना: सुखेषु विगतस्पृह:।',
        'meaning': 'जो मनुष्य दुःख में विचलित नहीं होता और सुख में लिप्त नहीं होता है।'
    },
    'angry': {
        'shloka': 'क्रोधाद्भवति सम्मोह: सम्मोहात्स्मृति विभ्रम:।',
        'meaning': 'क्रोध से भ्रम पैदा होता है, भ्रम से स्मृति भ्रष्ट होती है।'
    }
}


def extract_features(file_path):
    y, sr = librosa.load(file_path, sr=None)
    mfccs = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=13)
    mfccs_mean = np.mean(mfccs, axis=1)
    return mfccs_mean

@app.route('/detect-emotion', methods=['POST'])
def detect_emotion():
    if model is None:
        return jsonify({"error": "Model not found. Please train the model first."}), 500

    if 'audio' not in request.files:
        return jsonify({"error": "No audio file uploaded."}), 400


    audio_file = request.files['audio']
    temp_webm = os.path.join('static', 'temp_upload.webm')
    temp_wav = os.path.join('static', 'temp_upload.wav')
    audio_file.save(temp_webm)

    # Convert webm to wav using pydub
    try:
        from pydub import AudioSegment
        audio = AudioSegment.from_file(temp_webm)
        audio.export(temp_wav, format='wav')
    except Exception as e:
        print("Error converting webm to wav:", e)
        return jsonify({"error": f"Failed to convert audio: {str(e)}"}), 500
    finally:
        # Only delete after conversion attempt is done
        import time
        for _ in range(5):
            try:
                if os.path.exists(temp_webm):
                    os.remove(temp_webm)
                break
            except PermissionError:
                time.sleep(0.1)


    try:
        features = extract_features(temp_wav)
        print("Extracted features shape:", features.shape)
        features = features.reshape(1, -1)
        pred = model.predict(features)[0]
        print("Predicted label:", pred)
        # Map label to emotion string (customize as needed)
        label_map = {
            'A': 'angry',
            'F': 'fear',
            'L': 'neutral',
            'N': 'neutral',
            'T': 'neutral',
            'W': 'neutral',
            'E': 'happy',
        }
        emotion = label_map.get(pred, 'neutral')
    except Exception as e:
        print("Error during prediction:", e)
        return jsonify({"error": f"Failed to process audio: {str(e)}"}), 500
    finally:
        try:
            if os.path.exists(temp_wav):
                os.remove(temp_wav)
        except Exception as cleanup_e:
            print("Error deleting temp_wav:", cleanup_e)
    shloka = shlokas.get(emotion, shlokas['happy'])

    # Generate TTS for both shloka and meaning
    shloka_tts = gTTS(text=shloka['shloka'], lang='hi')
    meaning_tts = gTTS(text=shloka['meaning'], lang='hi')

    shloka_audio_path = f"static/{emotion}_shloka.mp3"
    meaning_audio_path = f"static/{emotion}_meaning.mp3"

    shloka_tts.save(shloka_audio_path)
    meaning_tts.save(meaning_audio_path)

    return jsonify({
        "emotion": emotion,
        "shloka": shloka['shloka'],
        "meaning": shloka['meaning'],
        "shlokaAudio": f"/static/{emotion}_shloka.mp3",
        "meaningAudio": f"/static/{emotion}_meaning.mp3"
    })

if __name__ == '__main__':
    os.makedirs("static", exist_ok=True)
    app.run(host='0.0.0.0', port=5001)