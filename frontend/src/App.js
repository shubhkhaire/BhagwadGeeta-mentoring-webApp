import React, { useRef, useState } from "react";
import axios from "axios";
import styled, { ThemeProvider, createGlobalStyle } from "styled-components";
import { motion, AnimatePresence } from "framer-motion";

// ---------------- Global Styles ----------------
const GlobalStyle = createGlobalStyle`
  :root{
    --radius: 14px;
    --shadow: 0 8px 24px rgba(16,24,40,0.08);
    --glass: rgba(255,255,255,0.6);
  }
  *{box-sizing:border-box}
  html,body,#root{height:100%}
  body{
    margin:0;
    font-family: Inter, system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans Devanagari', 'Noto Sans', sans-serif;
    -webkit-font-smoothing:antialiased;
    -moz-osx-font-smoothing:grayscale;
    background:linear-gradient(180deg,#f6f8fb,#ffffff);
    color:#0f172a;
  }
  /* Devanagari font loaded in index.html; use it for hindi text */
  .devanagari{font-family: 'Noto Sans Devanagari', 'Noto Sans', sans-serif}
`;

// ---------------- Theme ----------------
const lightTheme = {
  cardBg: "rgba(255,255,255,0.85)",
  text: "#0f172a",
  muted: "#475569",
};
const darkTheme = {
  cardBg: "rgba(10,20,30,0.6)",
  text: "#e6eef8",
  muted: "#94a3b8",
};

// ---------------- Styled Components ----------------
const Shell = styled.div`
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px;
`;

const Card = styled(motion.div)`
  width: 100%;
  max-width: 820px;
  border-radius: var(--radius);
  padding: 28px;
  background: ${(p) => p.theme.cardBg};
  box-shadow: var(--shadow);
  backdrop-filter: blur(8px) saturate(120%);
  transition: transform 0.18s ease, box-shadow 0.18s ease;
  display: grid;
  grid-template-columns: 1fr 360px;
  gap: 22px;

  @media (max-width: 880px) {
    grid-template-columns: 1fr;
    padding: 20px;
  }
`;

const Left = styled.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
  justify-content: center;
`;

const Right = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  align-items: center;
  justify-content: center;
`;

const Title = styled.h1`
  margin: 0;
  font-size: 20px;
  letter-spacing: -0.2px;
  color: ${(p) => p.theme.text};
`;

const MicButton = styled.button`
  appearance: none;
  border: 0;
  padding: 14px;
  border-radius: 999px;
  cursor: pointer;
  display: inline-grid;
  place-items: center;
  gap: 8px;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 6px 18px rgba(2, 6, 23, 0.12);
  width: 74px;
  height: 74px;
  font-size: 22px;
  transition: transform 0.18s ease, box-shadow 0.18s ease, background 0.18s ease;
  &:active {
    transform: scale(0.98);
  }
`;

const EmotionBubble = styled(motion.div)`
  border-radius: 12px;
  padding: 16px 18px;
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.6),
    rgba(255, 255, 255, 0.4)
  );
  box-shadow: 0 6px 18px rgba(3, 7, 18, 0.06);
`;

const TextBlock = styled.div`
  background: transparent;
  border-radius: 10px;
  padding: 12px;
  color: ${(p) => p.theme.text};
`;

const Shloka = styled.p`
  margin: 0;
  font-size: 18px;
  line-height: 1.45;
  font-weight: 500;
`;

const Meaning = styled.p`
  margin: 0;
  color: ${(p) => p.theme.muted};
  font-size: 15px;
  line-height: 1.45;
`;

const Controls = styled.div`
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: flex-end;
  width: 100%;
`;

const Small = styled.small`
  color: ${(p) => p.theme.muted};
`;

const DarkToggle = styled.button`
  border: 0;
  background: transparent;
  color: inherit;
  padding: 8px;
  border-radius: 8px;
  cursor: pointer;
`;

// ---------------- Emotion Color map ----------------
const EMO = {
  H: { label: "Happy", emoji: "😊", color: "#f59e0b" },
  S: { label: "Sad", emoji: "😢", color: "#2563eb" },
  A: { label: "Angry", emoji: "😠", color: "#dc2626" },
  F: { label: "Calm", emoji: "🧘", color: "#16a34a" },
  U: { label: "Neutral", emoji: "😐", color: "#6b7280" },
};

// ---------------- App ----------------
export default function App() {
  const [listening, setListening] = useState(false);
  const [status, setStatus] = useState("Idle");
  const [emotionKey, setEmotionKey] = useState("U");
  const [shlokaText, setShlokaText] = useState("Waiting for input...");
  const [meaningText, setMeaningText] = useState("Waiting for input...");
  const [shlokaAudio, setShlokaAudio] = useState(null);
  const [meaningAudio, setMeaningAudio] = useState(null);
  const [dark, setDark] = useState(false);

  const shlokaRef = useRef();
  const meaningRef = useRef();

  // record short clip and send to backend /predict
  const handleRecord = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("Microphone not supported");
      return;
    }
    try {
      setStatus("Listening...");
      setListening(true);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      let chunks = [];
      mr.ondataavailable = (e) => {
        if (e.data && e.data.size) chunks.push(e.data);
      };
      mr.start();
      setTimeout(() => mr.stop(), 1500);
      mr.onstop = async () => {
        const blob = new Blob(chunks, { type: "audio/webm" });
        const fd = new FormData();
        // backend expects field name 'file'
        fd.append("file", blob, "input.webm");
        setStatus("Processing...");
        try {
          const res = await axios.post("http://localhost:5001/predict", fd, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          const { emotion, shloka, meaning, shloka_audio, meaning_audio } =
            res.data;
          // backend uses single-letter keys (H,S,A,F,U)
          setEmotionKey(emotion || "U");
          setShlokaText(shloka);
          setMeaningText(meaning);
          setShlokaAudio(
            shloka_audio ? `http://localhost:5001${shloka_audio}` : null
          );
          setMeaningAudio(
            meaning_audio ? `http://localhost:5001${meaning_audio}` : null
          );
          setStatus("Idle");
        } catch (err) {
          setStatus("Error");
          console.error(err);
        } finally {
          setListening(false);
          stream.getTracks().forEach((t) => t.stop());
        }
      };
    } catch (e) {
      console.error(e);
      setStatus("Error");
      setListening(false);
    }
  };

  const playBoth = async () => {
    if (shlokaAudio) {
      try {
        await shlokaRef.current.play();
      } catch (e) {}
      shlokaRef.current.onended = () => {
        if (meaningAudio) meaningRef.current.play();
      };
    } else if (meaningAudio) {
      meaningRef.current.play();
    }
  };

  const emotionData = EMO[emotionKey] || EMO.U;

  return (
    <ThemeProvider theme={dark ? darkTheme : lightTheme}>
      <GlobalStyle />
      <Shell
        style={{
          background: `linear-gradient(180deg, ${lightenGradient(
            emotionData.color,
            0.15
          )}, ${darkenGradient(emotionData.color, 0.02)})`,
        }}
      >
        <Card
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Left>
            <Title>Emotion → Shloka</Title>

            <AnimatePresence mode="wait">
              <EmotionBubble
                key={emotionKey}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                transition={{ type: "spring", stiffness: 220, damping: 20 }}
              >
                <div style={{ fontSize: 36 }}>{emotionData.emoji}</div>
                <div>
                  <div style={{ fontWeight: 700 }}>{emotionData.label}</div>
                  <Small>Detected Emotion</Small>
                </div>
              </EmotionBubble>
            </AnimatePresence>

            <TextBlock>
              <h4 style={{ margin: "8px 0 6px" }}>श्लोक</h4>
              <Shloka className="devanagari">{shlokaText}</Shloka>
            </TextBlock>

            <TextBlock>
              <h4 style={{ margin: "8px 0 6px" }}>हिन्दी अर्थ</h4>
              <Meaning className="devanagari">{meaningText}</Meaning>
            </TextBlock>

            <div style={{ display: "flex", gap: 12, marginTop: 12 }}>
              <MicButton
                onClick={handleRecord}
                aria-pressed={listening}
                title="Record voice"
              >
                {listening ? "🎙️" : "🎤"}
              </MicButton>
              <button
                onClick={playBoth}
                style={{
                  padding: "10px 14px",
                  borderRadius: 10,
                  border: 0,
                  background: "#111827",
                  color: "#fff",
                  cursor: "pointer",
                }}
              >
                🔊 Play
              </button>
              <audio ref={shlokaRef} src={shlokaAudio || ""} />
              <audio ref={meaningRef} src={meaningAudio || ""} />
            </div>
          </Left>

          <Right>
            <div style={{ width: "100%", textAlign: "right" }}>
              <Small>Theme</Small>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "flex-end",
                  gap: 8,
                  marginTop: 8,
                }}
              >
                <DarkToggle onClick={() => setDark((d) => !d)}>
                  {dark ? "☀️ Light" : "🌙 Dark"}
                </DarkToggle>
              </div>
            </div>

            <div style={{ width: "100%", textAlign: "center" }}>
              <img
                src={getMoodIllustration(emotionKey)}
                alt="mood"
                style={{ width: 180, height: 180, objectFit: "contain" }}
              />
            </div>

            <div style={{ width: "100%", textAlign: "center" }}>
              <Small>Background color reflects the emotion</Small>
            </div>
          </Right>
        </Card>
      </Shell>
    </ThemeProvider>
  );
}

// ---------------- Helpers ----------------
function getMoodIllustration(key) {
  // small inline SVG data URLs or static placeholders — keep simple
  return `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='360' height='360'><rect width='100%' height='100%' fill='none'/><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' font-size='48'>${
      EMO[key]?.emoji || "😐"
    }</text></svg>`
  )} `;
}

function lightenGradient(hex, amt) {
  try {
    const c = hexToRgb(hex);
    return `rgba(${c.r},${c.g},${c.b},${0.12})`;
  } catch (e) {
    return "#fff";
  }
}
function darkenGradient(hex, amt) {
  return hex;
}

function hexToRgb(hex) {
  const h = hex.replace("#", "");
  const bigint = parseInt(h, 16);
  return { r: (bigint >> 16) & 255, g: (bigint >> 8) & 255, b: bigint & 255 };
}
