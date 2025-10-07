import os
import glob
import librosa
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report
import joblib

# Path setup
DATASET_PATH = os.path.join(os.path.dirname(__file__), '../dataset/download')
WAV_PATH = os.path.join(DATASET_PATH, 'wav')
LAB_PATH = os.path.join(DATASET_PATH, 'lablaut')

# Helper: Parse label files (assuming .lablaut files contain emotion info)
def parse_labels(lab_path):
    labels = {}
    for lab_file in glob.glob(os.path.join(lab_path, '*.lablaut')):
        basename = os.path.splitext(os.path.basename(lab_file))[0]
        audio_key = basename[:7]  # Match first 7 chars to audio file basename
        # Extract emotion from the 6th character (e.g., 03a01Fa.wav -> 'F')
        emotion = basename[5] if len(basename) > 5 else 'U'  # 'U' for unknown if not found
        labels[audio_key] = emotion
    return labels

# Helper: Extract features from audio
def extract_features(file_path):
    y, sr = librosa.load(file_path, sr=None)
    mfccs = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=13)
    mfccs_mean = np.mean(mfccs, axis=1)
    return mfccs_mean

# Main: Load data
labels = parse_labels(LAB_PATH)
X = []
y = []
for wav_file in glob.glob(os.path.join(WAV_PATH, '*.wav')):
    basename = os.path.splitext(os.path.basename(wav_file))[0]
    if basename in labels:
        features = extract_features(wav_file)
        X.append(features)
        y.append(labels[basename])
    else:
        # Try to match with label keys by first 7 chars (for robustness)
        key7 = basename[:7]
        if key7 in labels:
            features = extract_features(wav_file)
            X.append(features)
            y.append(labels[key7])

X = np.array(X)
y = np.array(y)

# Train/test split
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

# Train classifier
clf = RandomForestClassifier(n_estimators=100, random_state=42)
clf.fit(X_train, y_train)

# Evaluate
y_pred = clf.predict(X_test)
print(classification_report(y_test, y_pred))

# Save model
joblib.dump(clf, 'audio_emotion_model.joblib')
print('Model saved as audio_emotion_model.joblib')
