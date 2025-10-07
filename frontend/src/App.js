import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import "./App.css";

const App = () => {
  const [status, setStatus] = useState("Idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [emotion, setEmotion] = useState("");
  const [shloka, setShloka] = useState("");
  const [meaning, setMeaning] = useState("");
  const [shlokaAudio, setShlokaAudio] = useState("");
  const [meaningAudio, setMeaningAudio] = useState("");
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  const shlokaAudioRef = useRef(null);
  const meaningAudioRef = useRef(null);

  useEffect(() => {
    const interval = setInterval(() => {
      if (!isPlayingAudio) {
        captureAndSendAudio();
      }
    }, 6000);
    return () => clearInterval(interval);
  }, [isPlayingAudio]);

  const captureAndSendAudio = async () => {
    try {
      setStatus("Listening...");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: "audio/webm",
      });
      let audioChunks = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunks.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunks, { type: "audio/webm" });
        const formData = new FormData();
        formData.append("audio", audioBlob, "input.webm");

        setStatus("Processing...");
        setErrorMsg("");

        try {
          const response = await axios.post(
            "http://localhost:5001/detect-emotion",
            formData,
            { headers: { "Content-Type": "multipart/form-data" } }
          );

          const { emotion, shloka, meaning, shlokaAudio, meaningAudio } =
            response.data;

          setEmotion(emotion);
          setShloka(shloka);
          setMeaning(meaning);
          setShlokaAudio(`http://localhost:5001${shlokaAudio}`);
          setMeaningAudio(`http://localhost:5001${meaningAudio}`);

          setStatus("Playing Audio...");
          setIsPlayingAudio(true);

          setTimeout(() => {
            if (shlokaAudioRef.current) shlokaAudioRef.current.play();
          }, 500);
        } catch (err) {
          const backendMsg = err.response?.data?.error || err.message;
          setErrorMsg(backendMsg);
          setStatus("Error");
        }
      };

      mediaRecorder.start();
      setTimeout(() => {
        mediaRecorder.stop();
      }, 1500);
    } catch (error) {
      setErrorMsg(error.message);
      setStatus("Error");
    }
  };

  const handleShlokaEnded = () => {
    if (meaningAudioRef.current) {
      meaningAudioRef.current.play();
    }
  };

  const handleMeaningEnded = () => {
    setIsPlayingAudio(false);
    setStatus("Idle");
  };

  // Dynamic theme classes
  const emotionTheme = emotion ? `theme-${emotion}` : "theme-neutral";

  // Spiritual icons per emotion
  const emotionIcons = {
    happy: "🪔",
    sad: "🌧️",
    angry: "🕉️",
    neutral: "🌸",
    fear: "🔔",
  };
  const emotionDisplay = emotionIcons[emotion] || emotionIcons["neutral"];

  // Mandala SVG background
  const MandalaBg = () => (
    <svg
      className="mandala-bg"
      viewBox="0 0 600 600"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="300" cy="300" r="220" stroke="#e0c3fc" strokeWidth="2" />
      <circle cx="300" cy="300" r="180" stroke="#b2fefa" strokeWidth="1.5" />
      <circle cx="300" cy="300" r="140" stroke="#fbc2eb" strokeWidth="1.2" />
      <g opacity="0.18">
        <ellipse cx="300" cy="300" rx="260" ry="80" fill="#e0c3fc" />
        <ellipse cx="300" cy="300" rx="80" ry="260" fill="#b2fefa" />
      </g>
      <g opacity="0.12">
        <ellipse cx="300" cy="300" rx="200" ry="40" fill="#fbc2eb" />
        <ellipse cx="300" cy="300" rx="40" ry="200" fill="#e0c3fc" />
      </g>
    </svg>
  );

  // Floating orbs linked with emotion
  const Orbs = () => {
    const colors = {
      happy: "bg-happy",
      sad: "bg-sad",
      angry: "bg-angry",
      neutral: "bg-neutral",
      fear: "bg-fear",
    };

    const chosen = colors[emotion] || colors.neutral;

    return (
      <>
        <div
          className={`bg-shape ${chosen}`}
          style={{ top: "12%", left: "8%" }}
        />
        <div
          className={`bg-shape ${chosen}`}
          style={{ bottom: "15%", right: "10%" }}
        />
        <div
          className={`bg-shape ${chosen}`}
          style={{ top: "35%", right: "22%" }}
        />
      </>
    );
  };

  return (
    <div className={`spiritual-bg ${emotionTheme}`}>
      <MandalaBg />
      <Orbs />
      <div className="spiritual-card glassAura auraGlow">
        <h1 className="mainTitle titleSpiritual">🕉️ Shloka Emotion Calmness</h1>
        <p className="statusRow statusText">
          Status: <strong>{status}</strong>
          {status === "Processing..." && (
            <span className="spinner" style={{ marginLeft: 10 }}>
              <svg
                width="18"
                height="18"
                viewBox="0 0 38 38"
                xmlns="http://www.w3.org/2000/svg"
                stroke="#333"
              >
                <g fill="none" fillRule="evenodd">
                  <g transform="translate(1 1)" strokeWidth="2">
                    <circle strokeOpacity=".3" cx="18" cy="18" r="18" />
                    <path d="M36 18c0-9.94-8.06-18-18-18">
                      <animateTransform
                        attributeName="transform"
                        type="rotate"
                        from="0 18 18"
                        to="360 18 18"
                        dur="1s"
                        repeatCount="indefinite"
                      />
                    </path>
                  </g>
                </g>
              </svg>
            </span>
          )}
        </p>

        {errorMsg && <div className="errorMessage">Error: {errorMsg}</div>}

        <div className="emotionRow emotionAura">
          <span className="iconCalm">{emotionDisplay}</span>
          <span className="emotionTextGradient">{emotion || "..."}</span>
        </div>

        <h3 className="sectionTitle sectionTitleSpiritual">📜 Shloka:</h3>
        <p className="textBox calmTextBox">
          {shloka || "Waiting for input..."}
        </p>

        <h3 className="sectionTitle sectionTitleSpiritual">
          📝 Hindi Meaning:
        </h3>
        <p className="textBox calmTextBox">
          {meaning || "Waiting for input..."}
        </p>

        {shlokaAudio && (
          <>
            <h4 className="sectionTitle sectionTitleSpiritual">
              🔊 Shloka Audio:
            </h4>
            <audio
              ref={shlokaAudioRef}
              src={shlokaAudio}
              onEnded={handleShlokaEnded}
            />
          </>
        )}

        {meaningAudio && (
          <>
            <h4 className="sectionTitle sectionTitleSpiritual">
              🔊 Meaning Audio:
            </h4>
            <audio
              ref={meaningAudioRef}
              src={meaningAudio}
              onEnded={handleMeaningEnded}
            />
          </>
        )}
      </div>
    </div>
  );
};

export default App;
