# Example: Using the trained audio emotion model for inference
import joblib
import librosa
import numpy as np

# Load the trained model
model = joblib.load('audio_emotion_model.joblib')

def extract_features(file_path):
    y, sr = librosa.load(file_path, sr=None)
    mfccs = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=13)
    mfccs_mean = np.mean(mfccs, axis=1)
    return mfccs_mean

# Path to your test audio file
AUDIO_PATH = 'path/to/audio.wav'

features = extract_features(AUDIO_PATH)
features = features.reshape(1, -1)
pred = model.predict(features)[0]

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
print(f'Predicted emotion: {emotion}')
