import { useState } from "react";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import mammoth from "mammoth";
import Tesseract from "tesseract.js";
import jsPDF from "jspdf";
import { auth } from "./firebase";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

export default function App() {
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [resumeText, setResumeText] = useState("");
  const [fileName, setFileName] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const [role, setRole] = useState("Frontend Developer");
  const [darkMode, setDarkMode] = useState(false);
  const [language, setLanguage] = useState("English");

  const [chatQuestion, setChatQuestion] = useState("");
  const [chatReply, setChatReply] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  const [template, setTemplate] = useState({
    name: "",
    title: "",
    email: "",
    phone: "",
    skills: "",
    projects: "",
    education: "",
  });

  const roleSkills = {
    "Frontend Developer": ["html", "css", "javascript", "react", "git", "github", "responsive design"],
    "Backend Developer": ["node", "express", "mongodb", "sql", "api", "javascript"],
    "Full Stack Developer": ["html", "css", "javascript", "react", "node", "express", "mongodb", "git", "github"],
    "Data Analyst": ["python", "sql", "excel", "power bi", "data analysis", "statistics"],
    "AI/ML Engineer": ["python", "machine learning", "deep learning", "tensorflow", "data analysis"],
    "Java Developer": ["java", "oops", "sql", "spring", "git", "problem solving"],
  };

  const jobSuggestions = {
    "Frontend Developer": ["Frontend Intern", "React Developer", "UI Developer"],
    "Backend Developer": ["Backend Intern", "Node.js Developer", "API Developer"],
    "Full Stack Developer": ["MERN Stack Intern", "Full Stack Developer", "Web Developer"],
    "Data Analyst": ["Data Analyst Intern", "Business Analyst", "Power BI Developer"],
    "AI/ML Engineer": ["AI Intern", "ML Engineer Intern", "Python AI Developer"],
    "Java Developer": ["Java Developer Intern", "Software Developer", "Spring Boot Intern"],
  };

  const handleSignup = async () => {
    try {
      const res = await createUserWithEmailAndPassword(auth, email, password);
      setUser(res.user);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleLogin = async () => {
    try {
      const res = await signInWithEmailAndPassword(auth, email, password);
      setUser(res.user);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setUser(null);
  };

  const readPDF = async (file) => {
    const data = new Uint8Array(await file.arrayBuffer());
    const pdf = await pdfjsLib.getDocument({ data }).promise;
    let text = "";

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      text += content.items.map((item) => item.str).join(" ") + " ";
    }

    return text;
  };

  const readDOCX = async (file) => {
    const buffer = await file.arrayBuffer();
    const output = await mammoth.extractRawText({ arrayBuffer: buffer });
    return output.value;
  };

  const readImage = async (file) => {
    const output = await Tesseract.recognize(file, "eng");
    return output.data.text;
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setLoading(true);
    setFileName(file.name);
    setResult(null);

    try {
      let text = "";

      if (file.type === "application/pdf") text = await readPDF(file);
      else if (file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") text = await readDOCX(file);
      else if (file.type === "image/jpeg" || file.type === "image/png") text = await readImage(file);
      else {
        alert("Upload PDF, DOCX, JPG, JPEG, or PNG only");
        setLoading(false);
        return;
      }

      setResumeText(text);
    } catch (error) {
      alert("File reading failed");
      console.log(error);
    }

    setLoading(false);
  };

  const analyzeResume = () => {
    if (!resumeText.trim()) {
      alert("Upload resume or paste text first");
      return;
    }

    const text = resumeText.toLowerCase();
    const selectedSkills = roleSkills[role];

    const foundSkills = selectedSkills.filter((skill) => text.includes(skill));
    const missingSkills = selectedSkills.filter((skill) => !text.includes(skill));
    const score = Math.round((foundSkills.length / selectedSkills.length) * 100);

    let rank = score >= 85 ? "Excellent Match" : score >= 70 ? "Good Match" : score >= 50 ? "Average Match" : "Poor Match";

    const improvements = [
      `Add more ${role} related projects.`,
      missingSkills.length ? `Add missing skills like ${missingSkills.slice(0, 3).join(", ")}.` : "Your role-based keywords are strong.",
      "Use action words like developed, designed, implemented.",
      "Mention tools, technologies, and project outcomes clearly.",
      "Add certifications, internships, and achievements.",
    ];

    const mistakes = [];
    if (!text.includes("project")) mistakes.push("Projects section is missing.");
    if (!text.includes("internship")) mistakes.push("Internship experience is missing.");
    if (!text.includes("github")) mistakes.push("GitHub profile is missing.");
    if (!text.includes("linkedin")) mistakes.push("LinkedIn profile is missing.");
    if (resumeText.length < 500) mistakes.push("Resume content is too short.");

    setResult({
      score,
      rank,
      foundSkills,
      missingSkills,
      improvements,
      mistakes,
      jobs: jobSuggestions[role],
    });
  };

  const askAI = async () => {
    if (!chatQuestion.trim()) {
      alert("Ask a question first");
      return;
    }

    setChatLoading(true);
    setChatReply("");

    try {
      const res = await fetch("https://resume-analyzer-backend-vhxp.onrender.com/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          resumeText,
          role,
          question: `${chatQuestion}. Reply in ${language}.`,
        }),
      });

      const data = await res.json();
      setChatReply(data.reply || "No reply received.");
    } catch (error) {
      setChatReply("AI server not connected. Make sure backend is running.");
    }

    setChatLoading(false);
  };

  const startVoice = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Voice assistant not supported in this browser");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.start();

    recognition.onresult = (event) => {
      setChatQuestion(event.results[0][0].transcript);
    };
  };

  const downloadReport = () => {
    if (!result) {
      alert("Analyze resume first");
      return;
    }

    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("AI Resume Analyzer Report", 20, 20);

    doc.setFontSize(12);
    doc.text(`Role: ${role}`, 20, 35);
    doc.text(`ATS Score: ${result.score}%`, 20, 45);
    doc.text(`Resume Rank: ${result.rank}`, 20, 55);

    doc.text("Detected Skills:", 20, 75);
    doc.text(result.foundSkills.join(", ") || "None", 20, 85);

    doc.text("Missing Skills:", 20, 105);
    doc.text(result.missingSkills.join(", ") || "None", 20, 115);

    let y = 135;
    doc.text("Resume Improvements:", 20, y);
    y += 10;

    result.improvements.forEach((item, index) => {
      doc.text(`${index + 1}. ${item}`, 20, y);
      y += 10;
    });

    y += 5;
    doc.text("Resume Mistakes:", 20, y);
    y += 10;

    if (result.mistakes.length) {
      result.mistakes.forEach((item, index) => {
        doc.text(`${index + 1}. ${item}`, 20, y);
        y += 10;
      });
    } else {
      doc.text("No major mistakes found.", 20, y);
    }

    doc.save("resume-analysis-report.pdf");
  };

  const downloadTemplate = () => {
    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.text(template.name || "Your Name", 20, 20);

    doc.setFontSize(12);
    doc.text(template.title || "Your Role", 20, 32);
    doc.text(`Email: ${template.email}`, 20, 42);
    doc.text(`Phone: ${template.phone}`, 20, 52);

    doc.setFontSize(14);
    doc.text("Skills", 20, 70);
    doc.setFontSize(12);
    doc.text(template.skills || "Add your skills", 20, 80);

    doc.setFontSize(14);
    doc.text("Projects", 20, 100);
    doc.setFontSize(12);
    doc.text(template.projects || "Add your projects", 20, 110);

    doc.setFontSize(14);
    doc.text("Education", 20, 135);
    doc.setFontSize(12);
    doc.text(template.education || "Add your education", 20, 145);

    doc.save("resume-template.pdf");
  };

  const clearAll = () => {
    setResumeText("");
    setFileName("");
    setResult(null);
    setChatReply("");
    setChatQuestion("");
  };

  const theme = darkMode ? darkStyles : lightStyles;

  if (!user) {
    return (
      <div style={theme.page}>
        <div style={theme.loginCard}>
          <h1 style={theme.title}>AI Resume Analyzer</h1>
          <p style={theme.subtitle}>Login or Signup to continue</p>

          <input style={theme.input} placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input style={theme.input} placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />

          <button style={theme.analyzeBtn} onClick={authMode === "login" ? handleLogin : handleSignup}>
            {authMode === "login" ? "Login" : "Signup"}
          </button>

          <button style={theme.linkBtn} onClick={() => setAuthMode(authMode === "login" ? "signup" : "login")}>
            {authMode === "login" ? "Create new account" : "Already have account? Login"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={theme.page}>
      <div style={theme.card}>
        <div style={theme.topBar}>
          <button style={theme.darkBtn} onClick={() => setDarkMode(!darkMode)}>
            {darkMode ? "Light Mode" : "Dark Mode"}
          </button>
          <button style={theme.logoutBtn} onClick={handleLogout}>Logout</button>
        </div>

        <h1 style={theme.title}>AI Resume Analyzer</h1>
        <p style={theme.subtitle}>ATS checker + AI mentor + resume builder</p>

        <label style={theme.label}>Select Job Role</label>
        <select value={role} onChange={(e) => setRole(e.target.value)} style={theme.select}>
          {Object.keys(roleSkills).map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>

        <label style={theme.label}>Language</label>
        <select value={language} onChange={(e) => setLanguage(e.target.value)} style={theme.select}>
          <option>English</option>
          <option>Telugu</option>
          <option>Hindi</option>
        </select>

        <div style={theme.uploadBox}>
          <input type="file" accept=".pdf,.docx,.jpg,.jpeg,.png" onChange={handleFileUpload} />
          {fileName && <p style={theme.fileName}>Uploaded: {fileName}</p>}
          {loading && <p style={theme.loading}>Reading file...</p>}
        </div>

        <textarea
          style={theme.textarea}
          placeholder="Resume text will appear here. You can also paste text manually."
          value={resumeText}
          onChange={(e) => setResumeText(e.target.value)}
        />

        <div style={theme.buttons}>
          <button style={theme.analyzeBtn} onClick={analyzeResume}>Analyze Resume</button>
          <button style={theme.clearBtn} onClick={clearAll}>Clear</button>
        </div>

        {result && (
          <div style={theme.resultBox}>
            <h2 style={theme.reportTitle}>Resume Analysis Report</h2>

            <div style={theme.scoreCircle}>
              <h1>{result.score}%</h1>
              <p>ATS Score</p>
            </div>

            <h2 style={theme.rank}>{result.rank}</h2>

            <Section title="Detected Skills" items={result.foundSkills} styleObj={theme.goodSkill} theme={theme} />
            <Section title="Missing Skills" items={result.missingSkills} styleObj={theme.badSkill} theme={theme} />
            <ListSection title="Resume Improvements" items={result.improvements} theme={theme} />
            <ListSection title="Resume Mistakes" items={result.mistakes.length ? result.mistakes : ["No major mistakes found"]} theme={theme} />
            <Section title="Job Recommendations" items={result.jobs} styleObj={theme.job} theme={theme} />

            <button style={theme.downloadBtn} onClick={downloadReport}>Download PDF Report</button>
          </div>
        )}

        <div style={theme.resultBox}>
          <h2>AI Chatbot Suggestions</h2>
          <textarea
            style={theme.smallTextarea}
            placeholder="Ask AI: How can I improve my resume?"
            value={chatQuestion}
            onChange={(e) => setChatQuestion(e.target.value)}
          />

          <div style={theme.buttons}>
            <button style={theme.analyzeBtn} onClick={askAI}>{chatLoading ? "Thinking..." : "Ask AI"}</button>
            <button style={theme.clearBtn} onClick={startVoice}>Voice Input</button>
          </div>

          {chatReply && <div style={theme.aiReply}>{chatReply}</div>}
        </div>

        <div style={theme.resultBox}>
          <h2>Resume Template Builder</h2>

          {Object.keys(template).map((key) => (
            <input
              key={key}
              style={theme.input}
              placeholder={key.toUpperCase()}
              value={template[key]}
              onChange={(e) => setTemplate({ ...template, [key]: e.target.value })}
            />
          ))}

          <button style={theme.downloadBtn} onClick={downloadTemplate}>Download Resume Template</button>
        </div>
      </div>
    </div>
  );
}

function Section({ title, items, styleObj, theme }) {
  return (
    <div style={theme.section}>
      <h3>{title}</h3>
      <div style={theme.skillsWrap}>
        {items.length ? items.map((item, index) => (
          <span key={index} style={styleObj}>{item}</span>
        )) : <p>None</p>}
      </div>
    </div>
  );
}

function ListSection({ title, items, theme }) {
  return (
    <div style={theme.section}>
      <h3>{title}</h3>
      <ul style={theme.list}>
        {items.map((item, index) => <li key={index}>{item}</li>)}
      </ul>
    </div>
  );
}

const baseStyles = {
  page: { minHeight: "100vh", padding: "40px 20px", fontFamily: "Arial" },
  card: { maxWidth: "980px", margin: "auto", padding: "35px", borderRadius: "25px", boxShadow: "0 20px 40px rgba(0,0,0,0.12)" },
  loginCard: { maxWidth: "450px", margin: "auto", padding: "35px", borderRadius: "25px", boxShadow: "0 20px 40px rgba(0,0,0,0.12)" },
  topBar: { display: "flex", justifyContent: "flex-end", gap: "10px" },
  title: { textAlign: "center", fontSize: "40px" },
  subtitle: { textAlign: "center", marginBottom: "25px" },
  label: { fontWeight: "bold", marginBottom: "8px", display: "block" },
  input: { width: "100%", padding: "14px", marginBottom: "15px", borderRadius: "12px", border: "2px solid #ddd", fontSize: "16px" },
  select: { width: "100%", padding: "14px", marginBottom: "20px", borderRadius: "12px", fontSize: "16px" },
  uploadBox: { padding: "18px", borderRadius: "15px", marginBottom: "20px", border: "2px dashed #c7d2fe" },
  fileName: { marginTop: "10px", fontWeight: "bold" },
  loading: { marginTop: "10px", fontWeight: "bold" },
  textarea: { width: "100%", height: "230px", padding: "18px", borderRadius: "15px", fontSize: "16px", outline: "none", resize: "none" },
  smallTextarea: { width: "100%", height: "100px", padding: "18px", borderRadius: "15px", fontSize: "16px", outline: "none", resize: "none" },
  buttons: { display: "flex", gap: "15px", marginTop: "20px" },
  analyzeBtn: { flex: 1, padding: "14px", border: "none", borderRadius: "12px", fontSize: "16px", fontWeight: "bold", cursor: "pointer" },
  clearBtn: { flex: 1, padding: "14px", border: "none", borderRadius: "12px", fontSize: "16px", fontWeight: "bold", cursor: "pointer" },
  darkBtn: { padding: "10px 16px", border: "none", borderRadius: "20px", cursor: "pointer", fontWeight: "bold" },
  logoutBtn: { padding: "10px 16px", border: "none", borderRadius: "20px", cursor: "pointer", fontWeight: "bold", background: "#ef4444", color: "white" },
  linkBtn: { marginTop: "15px", width: "100%", background: "transparent", border: "none", cursor: "pointer", fontWeight: "bold" },
  downloadBtn: { width: "100%", padding: "14px", marginTop: "25px", background: "#16a34a", color: "white", border: "none", borderRadius: "12px", fontSize: "16px", fontWeight: "bold", cursor: "pointer" },
  resultBox: { marginTop: "30px", padding: "30px", borderRadius: "20px" },
  reportTitle: { textAlign: "center", marginBottom: "20px" },
  scoreCircle: { width: "160px", height: "160px", borderRadius: "50%", background: "linear-gradient(135deg,#4f46e5,#ec4899)", color: "white", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", margin: "auto" },
  rank: { textAlign: "center", margin: "20px 0" },
  section: { marginTop: "25px" },
  skillsWrap: { display: "flex", flexWrap: "wrap", gap: "10px", marginTop: "12px" },
  goodSkill: { background: "#dcfce7", color: "#166534", padding: "8px 14px", borderRadius: "20px", fontWeight: "bold" },
  badSkill: { background: "#fee2e2", color: "#991b1b", padding: "8px 14px", borderRadius: "20px", fontWeight: "bold" },
  job: { background: "#e0e7ff", color: "#3730a3", padding: "8px 14px", borderRadius: "20px", fontWeight: "bold" },
  list: { lineHeight: "1.8" },
  aiReply: { marginTop: "20px", padding: "18px", borderRadius: "15px", whiteSpace: "pre-wrap", lineHeight: "1.6" },
};

const lightStyles = {
  ...baseStyles,
  page: { ...baseStyles.page, background: "linear-gradient(135deg,#eef2ff,#fce7f3)", color: "#111827" },
  card: { ...baseStyles.card, background: "white" },
  loginCard: { ...baseStyles.loginCard, background: "white" },
  darkBtn: { ...baseStyles.darkBtn, background: "#111827", color: "white" },
  title: { ...baseStyles.title, color: "#4f46e5" },
  subtitle: { ...baseStyles.subtitle, color: "#555" },
  select: { ...baseStyles.select, border: "2px solid #ddd" },
  uploadBox: { ...baseStyles.uploadBox, background: "#f8fafc" },
  fileName: { ...baseStyles.fileName, color: "#4f46e5" },
  loading: { ...baseStyles.loading, color: "#db2777" },
  textarea: { ...baseStyles.textarea, border: "2px solid #ddd", background: "white", color: "#111827" },
  smallTextarea: { ...baseStyles.smallTextarea, border: "2px solid #ddd", background: "white", color: "#111827" },
  analyzeBtn: { ...baseStyles.analyzeBtn, background: "#4f46e5", color: "white" },
  clearBtn: { ...baseStyles.clearBtn, background: "#f43f5e", color: "white" },
  resultBox: { ...baseStyles.resultBox, background: "#f8fafc" },
  aiReply: { ...baseStyles.aiReply, background: "white" },
};

const darkStyles = {
  ...baseStyles,
  page: { ...baseStyles.page, background: "linear-gradient(135deg,#111827,#312e81)", color: "white" },
  card: { ...baseStyles.card, background: "#1f2937" },
  loginCard: { ...baseStyles.loginCard, background: "#1f2937" },
  darkBtn: { ...baseStyles.darkBtn, background: "white", color: "#111827" },
  title: { ...baseStyles.title, color: "#c4b5fd" },
  subtitle: { ...baseStyles.subtitle, color: "#d1d5db" },
  input: { ...baseStyles.input, background: "#111827", color: "white", border: "2px solid #4b5563" },
  select: { ...baseStyles.select, border: "2px solid #4b5563", background: "#111827", color: "white" },
  uploadBox: { ...baseStyles.uploadBox, background: "#111827" },
  fileName: { ...baseStyles.fileName, color: "#c4b5fd" },
  loading: { ...baseStyles.loading, color: "#f9a8d4" },
  textarea: { ...baseStyles.textarea, border: "2px solid #4b5563", background: "#111827", color: "white" },
  smallTextarea: { ...baseStyles.smallTextarea, border: "2px solid #4b5563", background: "#111827", color: "white" },
  analyzeBtn: { ...baseStyles.analyzeBtn, background: "#8b5cf6", color: "white" },
  clearBtn: { ...baseStyles.clearBtn, background: "#e11d48", color: "white" },
  resultBox: { ...baseStyles.resultBox, background: "#111827" },
  aiReply: { ...baseStyles.aiReply, background: "#1f2937" },
};