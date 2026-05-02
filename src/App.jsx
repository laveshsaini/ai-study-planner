import React, { useState, useRef, useEffect } from 'react';
import { geminiService } from './services/geminiService';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { jsPDF } from "jspdf";
import { 
  Calendar, Clock, Star, Bell, Settings, DollarSign, 
  Activity, LayoutGrid, CheckCircle2, ChevronRight, 
  Play, BookOpen, BrainCircuit, Check, X,
  FileCheck2, Trophy, Zap, User, Lock, Mail, Plus, ArrowLeft,
  Trash2, PenTool, Sun, Moon, Download, Mic
} from 'lucide-react';


export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('app-theme') || 'dark');
  const [currentView, setCurrentView] = useState('splash');

  const [subjects, setSubjects] = useState(() => {
    const saved = localStorage.getItem('study_subjects');
    return saved ? JSON.parse(saved) : [];
  });
  const [examData, setExamData] = useState(() => {
    const saved = localStorage.getItem('exam_data');
    return saved ? JSON.parse(saved) : {
      examDate: '', studyTime: '', wakeUpTime: '07:00', sleepTime: '23:00', syllabusDetails: ''
    };
  });

  const [activeNotes, setActiveNotes] = useState('');
  const [activeSubject, setActiveSubject] = useState(null);

  const [quizConfig, setQuizConfig] = useState(null);
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('openaiKey') || '');
  const [geminiKey, setGeminiKey] = useState(() => localStorage.getItem('geminiKey') || '');
  const [geminiModel, setGeminiModel] = useState(() => localStorage.getItem('geminiModel') || 'gemini-pro');
  const [useMockAI, setUseMockAI] = useState(() => localStorage.getItem('use_mock_ai') === 'true');
  const [aiProvider, setAiProvider] = useState(() => localStorage.getItem('ai_provider') || 'mock');
  const [aiServerUrl, setAiServerUrl] = useState(() => localStorage.getItem('ai_server_url') || 'http://127.0.0.1:3001');
  
  const [stats, setStats] = useState(() => {
    const saved = localStorage.getItem('study_stats');
    return saved ? JSON.parse(saved) : { masteredCount: 14, TotalTopics: 25, streak: 12 };
  });

  const [alarmEnabled, setAlarmEnabled] = useState(() => localStorage.getItem('alarm_enabled') === 'true');
  const [activeAlarm, setActiveAlarm] = useState(null);
  
  const [userData, setUserData] = useState(() => {
    const saved = localStorage.getItem('user_profile_data');
    return saved ? JSON.parse(saved) : { name: 'Student', email: 'student@example.com' };
  });

  const [token, setToken] = useState(() => localStorage.getItem('auth_token') || '');

  // Check auth on load
  React.useEffect(() => {
    const checkAuth = async () => {
      if (!token) return;
      try {
        const res = await fetch(`${aiServerUrl}/api/auth/me`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setUserData(data.user);
        } else {
          // Token expired or invalid
          setToken('');
          localStorage.removeItem('auth_token');
          setCurrentView('login');
        }
      } catch (err) {
        console.error("Auth check failed:", err);
      }
    };
    checkAuth();
  }, [token, aiServerUrl]);

  // Save to localStorage whenever data changes
  React.useEffect(() => {
    localStorage.setItem('study_subjects', JSON.stringify(subjects));
    localStorage.setItem('exam_data', JSON.stringify(examData));
    localStorage.setItem('study_stats', JSON.stringify(stats));
    localStorage.setItem('user_profile_data', JSON.stringify(userData));
    localStorage.setItem('auth_token', token);
    localStorage.setItem('use_mock_ai', useMockAI);
    localStorage.setItem('ai_provider', aiProvider);
    localStorage.setItem('ai_server_url', aiServerUrl);
    localStorage.setItem('openaiKey', apiKey);
    localStorage.setItem('geminiKey', geminiKey);
    localStorage.setItem('geminiModel', geminiModel);
    localStorage.setItem('app-theme', theme);
    localStorage.setItem('alarm_enabled', alarmEnabled);
    document.documentElement.setAttribute('data-theme', theme);
  }, [subjects, examData, stats, useMockAI, aiProvider, apiKey, geminiKey, theme, alarmEnabled, userData, token]);

  const handleLogout = () => {
    setToken('');
    localStorage.removeItem('auth_token');
    setCurrentView('login');
  };

  // Shared helper for timetable
  const getTimelineItems = () => {
    const wakeUpStr = examData?.wakeUpTime || "07:00";
    const [h, m] = wakeUpStr.split(':').map(Number);
    const studyHours = parseFloat(examData?.studyTime) || 4;
    const timePerSubject = subjects && subjects.length > 0 ? studyHours / subjects.length : 2;

    return subjects && subjects.length > 0 
      ? subjects.map((sub, index) => {
          let currentH = Math.floor(h + 1 + (index * timePerSubject));
          let currentM = Math.floor(m + ((index * timePerSubject) % 1) * 60);
          if (currentM >= 60) { currentH += 1; currentM -= 60; }
          currentH = currentH % 24; // Fix for midnight wrapping
          return {
            time: `${String(currentH).padStart(2, '0')}:${String(currentM).padStart(2, '0')}`,
            title: sub.name
          }
        })
      : [];
  };

  // Alarm Engine
  const lastAlarmedRef = React.useRef(null);
  
  React.useEffect(() => {
    if (!alarmEnabled) return;
    
    let audioInterval = null;
    const checkTime = () => {
      const now = new Date();
      const currentStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      
      // Update at midnight reset
      if (currentStr === "00:00") lastAlarmedRef.current = null;

      const items = getTimelineItems();
      const currentTask = items.find(item => item.time === currentStr);

      if (currentTask && !activeAlarm && lastAlarmedRef.current !== currentStr) {
        setActiveAlarm(currentTask);
        lastAlarmedRef.current = currentStr;
        // Start Alarm Sound
        playAlarm();
        // Auto-stop after 1 minute
        setTimeout(() => stopAlarm(), 60000);
      }
    };

    const playAlarm = () => {
      try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        audioInterval = setInterval(() => {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.type = 'sine';
          osc.frequency.setValueAtTime(880, audioCtx.currentTime); 
          gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.5);
          osc.start();
          osc.stop(audioCtx.currentTime + 0.5);
        }, 1000);
      } catch (e) { console.log("Audio not allowed yet"); }
    };

    const stopAlarm = () => {
      if (audioInterval) clearInterval(audioInterval);
    };

    const interval = setInterval(checkTime, 10000); // Check every 10s for accuracy
    const handleVis = () => { if (document.visibilityState === 'visible') checkTime(); };
    document.addEventListener('visibilitychange', handleVis);
    
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVis);
      stopAlarm();
    };
  }, [alarmEnabled, subjects, examData]);

  const dismissAlarm = () => {
    setActiveAlarm(null);
  };


  // Built-in notes engine — generates real structured study notes from syllabus topics
  const generateBuiltInNotes = (subject, syllabusText) => {
    const topics = syllabusText
      ? syllabusText.split(/[,\n]+/).map(t => t.trim()).filter(Boolean)
      : [];

    if (topics.length === 0) {
      return `# ${subject} — Study Notes\n\nPlease add your syllabus topics in "Exams & Syllabus" settings to get topic-specific notes.`;
    }

    const sectionData = {
      // Communication topics
      "interpersonal": {
        def: "Communication between two or a small number of people, usually face-to-face or one-on-one.",
        features: ["Face-to-face or online", "Immediate feedback possible", "Includes verbal + non-verbal cues", "Personal and direct"],
        examples: ["Talking with friends", "Teacher–student discussion", "Job interview", "Phone call"],
        importance: ["Builds relationships", "Resolves conflicts", "Improves teamwork", "Creates trust"],
        types: []
      },
      "intrapersonal": {
        def: "Communication with yourself — the internal thinking, self-talk, and decision-making process.",
        features: ["Happens inside the mind", "No external receiver", "Continuous process", "Influences behavior"],
        examples: ["Thinking before answering", "Planning your day mentally", "Self-motivation before exam", "Reflecting on a mistake"],
        importance: ["Builds self-confidence", "Improves emotional control", "Helps make better decisions", "Develops self-awareness"],
        types: []
      },
      "group": {
        def: "Communication among 3 or more people working together toward a shared goal.",
        features: ["Multiple participants", "Shared purpose", "Roles may be assigned", "Can be formal or informal"],
        types: ["Formal groups → meetings, project teams", "Informal groups → friends, classmates, hobby clubs"],
        examples: ["Team presentation", "Class discussion", "Office meeting", "Study group"],
        importance: ["More ideas through brainstorming", "Solves complex problems", "Builds team bonding", "Divides workload"],
      },
      "models": {
        def: "Models explain how communication works, showing the path from sender to receiver.",
        features: ["Explain the communication process", "Show roles of sender and receiver", "Highlight feedback and noise", "Used in theory and practice"],
        types: [
          "Linear Model: Sender → Message → Receiver (no feedback). Example: TV, Radio.",
          "Interactive Model: Sender → Message → Receiver → Feedback. Example: Email, Chat.",
          "Transactional Model: Simultaneous sending & receiving with context and emotions. Example: Face-to-face conversation."
        ],
        examples: ["Shannon-Weaver Linear Model", "Schramm's Interactive Model", "Barnlund's Transactional Model"],
        importance: ["Helps understand communication flow", "Identifies barriers", "Used in research and training", "Guides improvement"]
      },
      "feedback": {
        def: "The response given by the receiver to the sender after receiving a message.",
        features: ["Confirms message received", "Can be verbal or non-verbal", "Can be immediate or delayed", "Improves future communication"],
        types: [
          "Positive Feedback: Encouragement, shows understanding.",
          "Negative Feedback: Suggests improvement or correction.",
          "Immediate Feedback: Given instantly (e.g., face-to-face talk).",
          "Delayed Feedback: Given after time (e.g., letters, emails)."
        ],
        examples: ["Nodding during a lecture", "Reply to an email", "Grade on an assignment", "Applause after a speech"],
        importance: ["Improves communication quality", "Removes misunderstandings", "Motivates the sender", "Ensures message accuracy"]
      },
      "noise": {
        def: "Any interference or disturbance that disrupts the communication process and reduces message clarity.",
        features: ["Can occur at any stage", "Distorts the message", "Can be internal or external", "Reduces effectiveness"],
        types: [
          "Physical Noise: Loud sounds, traffic, poor internet, background noise.",
          "Psychological Noise: Stress, anger, fear, prejudice in the mind.",
          "Semantic Noise: Difficult vocabulary, jargon, language differences.",
          "Physiological Noise: Hearing problems, illness, fatigue."
        ],
        examples: ["Loud music during a call", "Being angry while listening", "Using technical jargon to a layman", "Headache while studying"],
        importance: ["Understanding noise helps reduce it", "Leads to clearer messages", "Improves listening skills", "Helps design better communication systems"]
      },
      "formal": {
        def: "Official communication that follows established rules, channels, and protocols within an organization.",
        features: ["Follows hierarchy", "Documented and recorded", "Uses official language", "Slow but accurate"],
        types: [
          "Downward: Boss to employees (orders, instructions).",
          "Upward: Employees to boss (reports, feedback).",
          "Horizontal: Between same-level staff (coordination)."
        ],
        examples: ["Notices", "Official emails", "Reports", "Business meetings", "Memos"],
        importance: ["Maintains order", "Ensures accountability", "Creates records", "Reduces confusion in large organizations"]
      },
      "informal": {
        def: "Unofficial, casual communication that occurs naturally without following the formal hierarchy.",
        features: ["No fixed channel or protocol", "Fast and flexible", "Often called 'grapevine'", "Can spread quickly"],
        types: ["Grapevine communication", "Casual office talk", "Friend chats", "Social media gossip"],
        examples: ["Friends chatting", "Office gossip", "Casual team discussions", "Lunch break talks"],
        importance: ["Fast flow of information", "Builds friendships", "Relieves stress", "Fills gaps left by formal communication"],
      },
      "non-verbal": {
        def: "Communication without using words — using body language, expressions, gestures, and other signals.",
        features: ["More powerful than words in many cases", "Continuous and unconscious", "Culturally influenced", "Supports verbal messages"],
        types: ["Facial expressions 😊", "Eye contact 👀", "Gestures 👍", "Posture", "Tone of voice", "Touch", "Appearance", "Space (proxemics)"],
        examples: ["Smiling to show agreement", "Crossing arms to show defensiveness", "Thumbs up for approval", "Leaning in to show interest"],
        importance: ["Shows true emotions", "Supports and reinforces verbal messages", "Builds confidence", "Reveals hidden feelings"]
      },
      "barriers": {
        def: "Obstacles that prevent effective communication between sender and receiver.",
        features: ["Can be physical, psychological, or social", "Often unintentional", "Reduce message clarity", "Can be overcome with effort"],
        types: [
          "Language Barrier: Different languages or vocabulary.",
          "Cultural Barrier: Different customs, values, beliefs.",
          "Emotional Barrier: Fear, anger, stress affecting communication.",
          "Physical Barrier: Distance, noise, poor technology.",
          "Perceptual Barrier: Different interpretation of the same message."
        ],
        examples: ["Misunderstanding due to accent", "Culture clash in international business", "Too stressed to listen", "Talking over a bad phone signal"],
        importance: ["Identifying barriers helps remove them", "Leads to clearer communication", "Improves relationships", "Increases productivity"]
      },
      "networks": {
        def: "The pattern or structure through which communication flows in a group or organization.",
        features: ["Shows direction of information flow", "Can be centralized or decentralized", "Affects speed and accuracy", "Varies by group structure"],
        types: [
          "Chain Network: One person → next → next. Slow but accurate.",
          "Wheel Network: Leader communicates with all others. Fast but leader-dependent.",
          "Circle Network: Members communicate with immediate neighbors only.",
          "All-Channel Network: Everyone communicates with everyone. Best for teamwork."
        ],
        examples: ["Military chain of command (Chain)", "Manager briefing team (Wheel)", "Neighbourhood WhatsApp group (Circle)", "Startup team (All-Channel)"],
        importance: ["Helps design efficient teams", "Improves information flow", "Identifies communication bottlenecks", "Boosts team performance"]
      }
    };

    // Generate formatted notes for each topic
    let output = `# ${subject} — Complete Study Notes\n\n`;
    output += `*Generated from your syllabus: ${topics.join(', ')}*\n\n---\n\n`;

    topics.forEach((topicRaw, index) => {
      const key = topicRaw.toLowerCase().replace(/[^a-z]/g, '');
      // Find best matching section
      const matchKey = Object.keys(sectionData).find(k => key.includes(k) || k.includes(key.slice(0, 5)));
      const data = matchKey ? sectionData[matchKey] : null;

      output += `## ${index + 1}) ${topicRaw}\n\n`;

      if (data) {
        output += `**${data.def}**\n\n`;
        if (data.features?.length) {
          output += `### Features\n${data.features.map(f => `- ${f}`).join('\n')}\n\n`;
        }
        if (data.types?.length) {
          output += `### Types\n${data.types.map(t => `- ${t}`).join('\n')}\n\n`;
        }
        if (data.examples?.length) {
          output += `### Examples\n${data.examples.map(e => `- ${e}`).join('\n')}\n\n`;
        }
        if (data.importance?.length) {
          output += `### Importance\n${data.importance.map(i => `- ${i}`).join('\n')}\n\n`;
        }
      } else {
        output += `Key topic in **${subject}**. Study the definition, types, features, and real-world examples for this in your textbook.\n\n`;
      }

      output += `---\n\n`;
    });

    return output;
  };

  // Helper to call AI via local proxy server (with fallback to mock)
  const fetchAI = async (prompt, context = '', onChunk = null) => {
    // --- MOCK MODE ---
    if (aiProvider === 'mock' || useMockAI) {
      let mockResult = "";
      if (prompt.includes("Daily Practice Test")) {
         // ... (keep section A, B, C, D logic)
         if (prompt.includes("Section A")) {
             mockResult = `Communication within oneself is called\na) Interpersonal\nb) Intrapersonal\nc) Group\nd) Formal\n\nWhich model has no feedback?\na) Linear\nb) Interactive\nc) Transactional\nd) Circular\n\nLoud traffic during conversation is an example of\na) Psychological noise\nb) Semantic noise\nc) Physical noise\nd) Cultural noise\n\nCommunication between boss and employees is\na) Informal\nb) Grapevine\nc) Formal\nd) Personal\n\nFacial expressions come under\na) Written communication\nb) Verbal communication\nc) Non-verbal communication\nd) Formal communication\n\nRumours spread through\na) Formal communication\nb) Informal communication\nc) Downward communication\nd) Written communication\n\nResponse from receiver is called\na) Message\nb) Noise\nc) Feedback\nd) Channel\n\nWhich network has a central leader?\na) Circle\nb) Wheel\nb) Chain\nd) All-channel\n\nStress and anger cause\na) Physical noise\nb) Psychological noise\nc) Semantic noise\nd) Mechanical noise\n\nCommunication among 3 or more people is\na) Group communication\nb) Interpersonal communication\nc) Intrapersonal communication\nd) Formal communication`;
         } else if (prompt.includes("Section B")) {
             mockResult = `⭐ 10 Very Short Questions (1–2 lines)\n1. Define interpersonal communication.\n2. What is feedback?\n3. Define noise in communication.\n4. What is non-verbal communication?\n5. What is formal communication?\n6. Define grapevine communication.\n7. What is group communication?\n8. What is semantic noise?\n9. What is communication network?\n10. Define intrapersonal communication.`;
         } else if (prompt.includes("Section C")) {
             mockResult = `⭐ 8 Short Answer Questions (3–4 marks)\n1. Explain types of feedback.\n2. Describe physical and psychological noise.\n3. Explain downward and upward communication.\n4. Write advantages of group communication.\n5. Explain barriers to communication.\n6. Describe informal communication and its features.\n7. Explain importance of non-verbal communication.\n8. Describe chain and wheel network.`;
         } else if (prompt.includes("Section D")) {
             mockResult = `⭐ 5 Long Questions (6–10 marks)\n1. Explain models of communication in detail.\n2. Discuss types of communication networks with diagrams.\n3. Explain barriers to communication and how to overcome them.\n4. Differentiate interpersonal, intrapersonal and group communication.\n5. Explain formal and informal communication with advantages and disadvantages.`;
         }
      } else if (prompt.includes("Predicted Question Paper")) {
         const subjectMatch = prompt.match(/subjects: "(.*?)"/) || ["", "Communication Skills"];
         const currentSubject = subjectMatch[1];
         
         mockResult = `# PREDICTED TOPIC ANALYSIS\n1. **Core Foundations**: High probability topics from the syllabus.\n2. **Applied Theory**: Practical application questions are expected.\n3. **Advanced Concepts**: Key focus areas identified for this term.\n4. **Recent Trends**: Topics gaining importance in recent exams.\n5. **Critical Barriers**: Essential troubleshooting and solution-based topics.\n\n# PREDICTED QUESTION PAPER\n\nSubject: ${currentSubject}\nTime: 3 Hours\nMax Marks: 70\n\nSection A – MCQs (1×10 = 10 Marks)\n1. Communication with oneself is known as: a) Interpersonal  b) Group  c) Intrapersonal  d) Formal\n2. Feedback is immediate in: a) Email  b) Face-to-face  c) Radio  d) Newspaper\n3. Grapevine communication is: a) Formal  b) Informal  c) Upward  d) Downward\n4. Semantic noise is related to: a) Sound  b) Language  c) Stress  d) Distance\n5. The Shannon-Weaver model is: a) Linear  b) Interactive  c) Transactional  d) Circular\n6. Kinesics is the study of: a) Time  b) Space  c) Body Language  d) Touch\n7. Horizontal communication is: a) Peer-to-peer  b) Boss-to-subordinate  c) Subordinate-to-boss  d) Official\n8. Which is a physical barrier? a) Anger  b) Culture  c) Loud Music  d) Technical Jargon\n9. Transactional model involves: a) One-way flow  b) Simultaneous flow  c) No feedback  d) Passive receiver\n10. All-channel network is best for: a) Speed  b) Accuracy  c) Teamwork  d) Hierarchy\n\nSection B – Very Short Answer (2×5 = 10 Marks)\n1. Define Intrapersonal Communication.\n2. What is Feedback?\n3. List two types of non-verbal cues.\n4. Define 'Grapevine' in communication.\n5. What is psychological noise?\n6. Define Proxemics.\n7. What is Encoding?\n\nSection C – Short Answer (5×4 = 20 Marks)\n1. Differentiate between Linear and Interactive models.\n2. Explain the importancia of non-verbal communication.\n3. Describe the wheel network in a group.\n4. What are the common cultural barriers to communication?\n5. Explain the role of context in the transactional model.\n6. How can semantic noise be reduced?\n\nSection D – Long Answer (10×3 = 30 Marks)\n1. Explain the models of communication in detail with examples.\n   OR Explain barriers to communication and how to overcome them.\n2. Discuss formal and informal communication networks in an organization.\n   OR Explain various communication networks with diagrams.\n3. Define Communication and explain its importance in professional life.\n   OR Explain the process of communication with a neat diagram.`;

         if (prompt.includes("ANSWER KEY")) {
            mockResult += `\n\n--- ANSWER KEY ---\nSection A (MCQs): \n1-c, 2-b, 3-b, 4-b, 5-a, 6-c, 7-a, 8-c, 9-b, 10-c\n\nSection B (Very Short):\n1. **Intrapersonal**: Thinking process or self-talk inside the mind.\n2. **Feedback**: The response from the receiver to the sender.\n3. **Non-verbal cues**: Body language, facial expressions, eye contact.\n4. **Grapevine**: Informal, unofficial communication network in a group.\n5. **Psychological noise**: Mental disturbances like stress, fear, or anger.\n6. **Proxemics**: The study of how people use space in communication.\n7. **Encoding**: Converting thoughts or information into a message.\n\nSection C (Short Answers):\n1. **Linear vs Interactive**: Linear is one-way (Radio/TV), whereas Interactive involves feedback (Email/Chat).\n2. **Importance of Non-verbal**: It adds emotional depth, supports verbal messages, and reveals true feelings.\n3. **Wheel Network**: A centralized leader communicates with all members, but members don't talk to each other.\n4. **Cultural Barriers**: Differences in language, traditions, values, and interpretation of symbols.\n5. **Context in Transactional**: It includes social, relational, and cultural backgrounds that influence the message.\n6. **Reducing Semantic Noise**: By using simple language, avoiding jargon, and defining technical terms clearly.\n\nSection D (Long Answers):\n1. **Communication Models**: Discuss Linear (Lasswell), Interactive (Schramm), and Transactional (Barnlund). Use diagrams showing source -> encoder -> channel -> decoder -> receiver.\n2. **Formal vs Informal**: Formal follows hierarchy (orders, reports). Informal (Grapevine) is casual but very fast for spreading info. Explain advantages/disadvantages of both.\n3. **Communication Process**: Draw the sender-receiver cycle. Explain components: Message, Encoding, Channel, Decoding, Feedback, and Noise context.`;
         }
      } else {
         const match = prompt.match(/subject: "(.*?)"/) || prompt.match(/topic "(.*?)"/);
         const subject = match ? match[1] : "General";
         mockResult = generateBuiltInNotes(subject, context);
      }

      if (onChunk) {
        const words = mockResult.split(' ');
        let current = "";
        for (let i = 0; i < words.length; i++) {
          current += words[i] + " ";
          if (i % 5 === 0 || i === words.length - 1) {
            onChunk(current);
            await new Promise(r => setTimeout(r, 15)); 
          }
        }
      }
      return mockResult;
    }

    // --- LIVE AI MODE ---
    const AI_SERVER = aiServerUrl;
    const endpoint = aiProvider === 'gemini' ? '/api/gemini' : '/api/ai';
    const currentKey = aiProvider === 'gemini' ? geminiKey : apiKey;

    try {
      const response = await fetch(`${AI_SERVER}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, stream: !!onChunk, apiKey: currentKey })
      });

      if (!response.ok) {
        const err = await response.json();
        const errStr = `AI Error: ${err.error || response.statusText}`;
        if (onChunk) onChunk(errStr);
        return errStr;
      }

      if (onChunk) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let fullText = '';
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');
          for (const line of lines) {
            if (line.trim() === 'data: [DONE]') continue;
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));
                if (data.choices?.[0]?.delta?.content) {
                  fullText += data.choices[0].delta.content;
                  onChunk(fullText);
                }
              } catch (e) {}
            }
          }
        }
        return fullText;
      } else {
        const data = await response.json();
        return data.content || '';
      }
    } catch (err) {
      console.error("AI connection error:", err);
      const errStr = "⚠️ AI Server connection failed. Make sure you have started the server on your computer and it's reachable.";
      if (onChunk) onChunk(errStr);
      return errStr;
    }
  };

  const renderView = () => {
    switch(currentView) {
      case 'splash': return <SplashView setView={setCurrentView} />;
      case 'login': return <LoginView setView={setCurrentView} setUserData={setUserData} setToken={setToken} aiServerUrl={aiServerUrl} />;
      case 'home': return <HomeView setView={setCurrentView} userData={userData} onLogout={handleLogout} />;
      case 'add_subject': return <AddSubjectView setView={setCurrentView} subjects={subjects} setSubjects={setSubjects} />;
      case 'syllabus': return <SyllabusView setView={setCurrentView} examData={examData} setExamData={setExamData} apiKey={apiKey} setApiKey={setApiKey} geminiKey={geminiKey} setGeminiKey={setGeminiKey} geminiModel={geminiModel} setGeminiModel={setGeminiModel} aiProvider={aiProvider} setAiProvider={setAiProvider} aiServerUrl={aiServerUrl} setAiServerUrl={setAiServerUrl} useMockAI={useMockAI} setUseMockAI={setUseMockAI} alarmEnabled={alarmEnabled} setAlarmEnabled={setAlarmEnabled} fetchAI={fetchAI} />;
      case 'dashboard': return <Dashboard setView={setCurrentView} stats={stats} />;
      case 'timeline': return <StudyTimeline setView={setCurrentView} subjects={subjects} examData={examData} />;
      case 'problem_solving': return <ProblemSolvingView setView={setCurrentView} subjects={subjects} setQuizConfig={setQuizConfig} examData={examData} fetchAI={fetchAI} activeNotes={activeNotes} setStats={setStats} stats={stats} />;
      case 'notes_gen': return <NotesGenView setView={setCurrentView} subjects={subjects} setActiveSubject={setActiveSubject} />;
      case 'generated_notes': return <GeneratedNotesView setView={setCurrentView} activeSubject={activeSubject} examData={examData} fetchAI={fetchAI} setStats={setStats} setActiveNotes={setActiveNotes} />;
      case 'quiz_view': return <QuizView setView={setCurrentView} activeSubject={activeSubject} quizConfig={quizConfig} examData={examData} />;
      case 'predictor': return <PredictorView setView={setCurrentView} examData={examData} subjects={subjects} fetchAI={fetchAI} activeNotes={activeNotes} aiProvider={aiProvider} aiServerUrl={aiServerUrl} />;
      case 'activity': return <ActivityView setView={setCurrentView} stats={stats} />;
      case 'ai_questions': return <AIQuestionView setView={setCurrentView} activeSubject={activeSubject} activeNotes={activeNotes} fetchAI={fetchAI} />;
      case 'profile': return <ProfileView setView={setCurrentView} userData={userData} setUserData={setUserData} />;
      case 'ai_chat': return <AIChatView setView={setCurrentView} examData={examData} subjects={subjects} />;

      default: return <LoginView setView={setCurrentView} setUserData={setUserData} />;
    }

  };

  return (
    <div className="mobile-wrapper">
      {['splash', 'login', 'home'].includes(currentView) && <CursorTracer />}
      <ThemeToggle theme={theme} setTheme={setTheme} />
      {activeAlarm && <AlarmModal alarm={activeAlarm} onDismiss={dismissAlarm} />}
      {renderView()}
      
      {['home', 'dashboard', 'timeline', 'activity'].includes(currentView) && (
        <TabBar currentView={currentView} setView={setCurrentView} />
      )}
    </div>
  );
}

function CursorTracer() {
  const [coords, setCoords] = useState({ x: 0, y: 0 });
  const [trail, setTrail] = useState([]);

  React.useEffect(() => {
    const handleMouseMove = (e) => {
      setCoords({ x: e.clientX, y: e.clientY });
      // Record points but we will render them with an offset/gap
      setTrail(prev => [{ x: e.clientX, y: e.clientY, id: `${performance.now()}-${Math.random()}` }, ...prev].slice(0, 20));
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const colors = ['#00E5FF', '#7B2CBF', '#F15BB5', '#FEE440', '#0077B6', '#64FFDA'];

  return (
    <>
      <div 
        className="cursor-dot" 
        style={{ 
          left: coords.x - 6, 
          top: coords.y - 6, 
          background: 'var(--primary)',
          boxShadow: '0 0 15px var(--primary)',
          border: '2px solid white'
        }} 
      />
      {trail.slice(8).map((point, index) => (
        <div 
          key={point.id}
          className="cursor-trail"
          style={{ 
            left: point.x - 4, 
            top: point.y - 4, 
            background: colors[index % colors.length],
            opacity: (20 - index) / 20,
            transform: `scale(${(20 - index) / 20})`,
            transition: 'all 0.15s ease-out'
          }} 
        />
      ))}
    </>
  );
}

function ThemeToggle({ theme, setTheme }) {
  return (
    <button 
      className="theme-toggle-btn"
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
    >
      {theme === 'dark' ? <Sun size={24} /> : <Moon size={24} />}
    </button>
  );
}


function LoginView({ setView, setUserData, setToken, aiServerUrl }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);

  const handleAuth = async () => {
    setError('');
    if (!email || !password || (isSignUp && !name)) {
      setError('Please fill in all fields.');
      return;
    }
    
    setLoading(true);
    try {
      const endpoint = isSignUp ? '/api/auth/signup' : '/api/auth/login';
      const body = isSignUp ? { name, email, password } : { email, password };
      
      const res = await fetch(`${aiServerUrl}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const data = await res.json();
      
      if (res.ok) {
        setToken(data.token);
        setUserData(data.user);
        setView('home');
      } else {
        setError(data.error || 'Authentication failed');
      }
    } catch (err) {
      setError('Failed to connect to server. Ensure backend is running.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-slide-up" style={{ padding: '2rem', paddingBottom: '4rem', display: 'flex', flexDirection: 'column', minHeight: '100%', justifyContent: 'center', position: 'relative', overflowX: 'hidden' }}>
      
      {/* Aesthetic Animated Orbs */}
      <div className="bg-orb orb-1"></div>
      <div className="bg-orb orb-2"></div>
      <div className="bg-orb orb-3"></div>

      <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center' }}>
        <div className="flex-col align-center stagger-1" style={{ marginBottom: '3rem' }}>
          <div className="logo-container animate-float">
            <BrainCircuit size={60} color="var(--accent-cyan)" />
            <div className="pulse-ring"></div>
            <div className="pulse-ring delay"></div>
          </div>
          <h1 className="neon-text-glow" style={{ fontSize: '2.5rem', margin: 0, textAlign: 'center', marginTop: '1.2rem' }}>AI Study Planner</h1>
          <p style={{ color: 'var(--text-muted)', letterSpacing: '1px', textTransform: 'uppercase', fontSize: '0.8rem', fontWeight: 600, marginTop: '8px' }}>Database & AI Powered</p>
        </div>

        <div className="glass-panel stagger-2">
          <h2 style={{ marginBottom: '1.5rem', textAlign: 'center' }}>
            {isSignUp ? 'Create an Account' : 'Welcome Back'}
          </h2>
          
          {isSignUp && (
            <div className="input-group">
              <label className="input-label flex-row align-center gap-2">
                <User size={14}/> Full Name
              </label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="input-field" placeholder="John Doe" />
            </div>
          )}

          <div className="input-group">
            <label className="input-label flex-row align-center gap-2">
              <Mail size={14}/> Email
            </label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field" placeholder="student@study.ai" />
          </div>

          <div className="input-group" style={{ marginBottom: '1.5rem' }}>
            <label className="input-label flex-row align-center gap-2">
              <Lock size={14}/> Password
            </label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="input-field" placeholder="••••••••" />
          </div>

          {error && <div style={{ color: 'var(--accent-pink)', marginBottom: '1rem', fontSize: '0.85rem', textAlign: 'center', background: 'rgba(241, 91, 181, 0.1)', padding: '8px', borderRadius: '8px' }}>{error}</div>}

          <button className="btn-primary hover-scale" onClick={handleAuth} disabled={loading}>
            {loading ? 'Processing...' : (isSignUp ? 'Sign Up' : 'Log In')}
          </button>

          <button 
            className="hover-scale" 
            style={{ 
              marginTop: '1rem', 
              background: 'transparent', 
              border: '1px dashed rgba(255,255,255,0.3)', 
              color: 'rgba(255,255,255,0.5)', 
              padding: '8px', 
              borderRadius: '10px',
              fontSize: '0.8rem',
              cursor: 'pointer',
              width: '100%'
            }} 
            onClick={() => {
              setUserData({ name: 'Guest User', email: 'guest@example.com' });
              setView('home');
            }}
          >
            Skip Login (Dev Bypass)
          </button>
          
          <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            {isSignUp ? 'Already have an account?' : "Don't have an account?"} <span className="hover-scale" style={{ color: 'var(--accent-cyan)', fontWeight: 'bold', cursor: 'pointer', display: 'inline-block' }} onClick={() => { setIsSignUp(!isSignUp); setError(''); }}>{isSignUp ? 'Log In' : 'Sign Up'}</span>
          </p>
        </div>
      </div>
    </div>
  );
}

function HomeView({ setView, userData }) {
  return (
    <div className="animate-slide-up" style={{ padding: '2rem', paddingBottom: '180px', minHeight: '100vh', position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      
      {/* Top Header Controls */}
      <div style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', zIndex: 10002 }}>
        <button 
          onClick={() => setView('profile')}
          className="hover-scale"
          style={{ 
            width: '48px', height: '48px', borderRadius: '14px', 
            background: 'var(--bg-card)', border: '1.5px solid var(--border-light)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'var(--primary)', boxShadow: 'var(--shadow-md)'
          }}
        >
          <User size={24} />
        </button>
      </div>

      <div className="header-area flex-col align-center w-100" style={{ marginTop: '3.5rem' }}>
        <div className="animate-float stagger-1 flex-center" style={{ 
          width: 150, height: 150, background: 'rgba(0,0,0,0.3)', 
          borderRadius: '50%', marginBottom: '2rem', border: '2px solid rgba(0, 229, 255, 0.3)' 
        }}>
          <span style={{ fontSize: '4rem' }}>🤖</span>
        </div>
        
        <h2 className="stagger-2 neon-text-glow" style={{ textAlign: 'center', fontSize: '1.8rem', lineHeight: '1.2' }}>
           Hi, {userData.name.split(' ')[0]}! 👋 <br/>
           <span style={{ fontSize: '1.2rem', opacity: 0.8 }}>Ready to crush it today?</span>
        </h2>
      </div>

      <div className="flex-col gap-4 w-100 stagger-3" style={{ marginTop: '2rem', width: '100%' }}>
        <button className="glass-panel hover-scale flex-row align-center gap-3" onClick={() => setView('add_subject')}>
          <div style={{ background: 'var(--accent-purple)', padding: '10px', borderRadius: '12px' }}>
            <BookOpen size={24} color="white"/>
          </div>
          <span style={{ fontSize: '1.2rem', fontWeight: 600 }}>1️⃣ Add Subjects</span>
        </button>

        <button className="glass-panel hover-scale flex-row align-center gap-3" onClick={() => setView('syllabus')}>
          <div style={{ background: 'var(--accent-blue)', padding: '10px', borderRadius: '12px' }}>
            <Calendar size={24} color="white"/>
          </div>
          <span style={{ fontSize: '1.2rem', fontWeight: 600 }}>2️⃣ Add Exam Date</span>
        </button>

        <button className="btn-primary hover-scale animate-pulse flex-row align-center justify-center gap-3" 
          onClick={() => setView('dashboard')} style={{ marginTop: '1rem', padding: '1.2rem' }}>
          <Zap size={24} fill="white" />
          <span style={{ fontSize: '1.2rem', fontWeight: 800 }}>3️⃣ Generate AI Plan</span>
        </button>

        <button className="glass-panel hover-scale flex-row align-center gap-3 animate-float" 
          onClick={() => setView('ai_chat')} 
          style={{ 
            marginTop: '1rem', 
            border: '1.5px solid var(--primary)',
            background: 'rgba(0, 229, 255, 0.05)'
          }}
        >
          <div style={{ background: 'var(--primary)', padding: '10px', borderRadius: '12px', boxShadow: '0 0 10px var(--primary)' }}>
            <BrainCircuit size={24} color="white"/>
          </div>
          <span style={{ fontSize: '1.2rem', fontWeight: 800, fontFamily: 'Rajdhani', letterSpacing: '1px' }}>AI CHAT CORE</span>
        </button>
      </div>

    </div>
  );
}

function AddSubjectView({ setView, subjects, setSubjects }) {
  const [name, setName] = useState('');
  const [diff, setDiff] = useState('Medium');

  const add = () => {
    if (name) {
      setSubjects([...subjects, { id: `${Date.now()}-${Math.random()}`, name, diff }]);
      setName('');
    }
  };

  return (
    <div className="animate-slide-up" style={{ padding: '2rem', paddingBottom: '100px', display: 'flex', flexDirection: 'column', minHeight: '100%' }}>
      <button onClick={() => setView('home')} style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-cyan)' }}>
        <ArrowLeft size={20}/> Back
      </button>

      <h2 style={{ marginTop: '1.5rem', marginBottom: '1.5rem' }}>Add Subjects</h2>

      <div className="glass-panel stagger-1 mb-4" style={{ marginBottom: '2rem' }}>
        <div className="input-group">
          <label className="input-label">Subject Name</label>
          <input value={name} onChange={(e)=>setName(e.target.value)} type="text" className="input-field" placeholder="e.g. Mathematics" />
        </div>
        
        <div className="input-group">
          <label className="input-label">Difficulty Level</label>
          <div className="flex-row gap-2">
            {['Easy', 'Medium', 'Hard'].map(d => (
              <button key={d} onClick={() => setDiff(d)} style={{ 
                flex: 1, padding: '10px', borderRadius: '10px', fontWeight: 'bold',
                background: diff === d ? 'var(--accent-cyan)' : 'rgba(120,120,120,0.1)',
                color: diff === d ? 'var(--bg-top)' : 'var(--text-primary)'
              }}>
                {d}
              </button>
            ))}
          </div>
        </div>

        <button className="btn-primary hover-scale mt-4" style={{ marginTop: '1rem' }} onClick={add}>
          <Plus size={18}/> Add Subject
        </button>
      </div>

      <div className="flex-col gap-2 stagger-2">
        {subjects.map(s => (
          <div key={s.id} className="glass-panel p-3 flex-row justify-between align-center" style={{ padding: '1rem' }}>
            <div className="flex-col">
              <span style={{ fontWeight: 'bold', fontSize: '1.1rem', color: 'var(--text-primary)' }}>{s.name}</span>
              <span style={{ 
                fontSize: '0.8rem', 
                fontWeight: 700,
                color: s.diff === 'Hard' ? '#EF4444' : s.diff === 'Medium' ? '#F59E0B' : '#10B981'
              }}>{s.diff}</span>
            </div>
            <button onClick={() => setSubjects(subjects.filter(sub => sub.id !== s.id))} style={{ color: 'var(--accent-pink)' }}>
              <Trash2 size={20} />
            </button>
          </div>
        ))}
        {subjects.length === 0 && <p style={{ textAlign: 'center', opacity: 0.5 }}>No subjects added yet.</p>}
      </div>
    </div>
  );
}

function SyllabusView({ setView, examData, setExamData, apiKey, setApiKey, geminiKey, setGeminiKey, geminiModel, setGeminiModel, aiProvider, setAiProvider, aiServerUrl, setAiServerUrl, useMockAI, setUseMockAI, alarmEnabled, setAlarmEnabled, fetchAI }) {
  const handleChange = (field, value) => {
    setExamData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="animate-slide-up" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto' }}>
      <button onClick={() => setView('home')} style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-cyan)', paddingBottom: '1rem' }}>
        <ArrowLeft size={20}/> Back
      </button>

      <h2 style={{ marginBottom: '1.5rem' }}>Exams & Syllabus</h2>

      <div className="glass-panel stagger-1" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div className="input-group">
          <label className="input-label">Exam Date</label>
          <input type="date" className="input-field" value={examData?.examDate || ''} onChange={(e) => handleChange('examDate', e.target.value)} />
        </div>

        <div className="input-group">
          <label className="input-label">Daily Available Study Time (Hours)</label>
          <input type="number" className="input-field" placeholder="e.g. 4" value={examData?.studyTime || ''} onChange={(e) => handleChange('studyTime', e.target.value)} />
        </div>

        <div className="input-group">
          <label className="input-label flex-row align-center justify-between">
            <span>Wake Up Time</span>
            <span style={{ fontSize: '0.7rem', opacity: 0.6, color: 'var(--text-muted)' }}>(24-Hour Format)</span>
          </label>
          <input type="time" className="input-field" value={examData?.wakeUpTime || '07:00'} onChange={(e) => handleChange('wakeUpTime', e.target.value)} />
        </div>

        <div className="input-group">
          <label className="input-label flex-row align-center justify-between">
            <span>Sleep Time</span>
            <span style={{ fontSize: '0.7rem', opacity: 0.6, color: 'var(--text-muted)' }}>(24-Hour Format)</span>
          </label>
          <input type="time" className="input-field" value={examData?.sleepTime || '23:00'} onChange={(e) => handleChange('sleepTime', e.target.value)} />
        </div>

        <div className="input-group">
          <label className="input-label">Syllabus Details (Multi-line)</label>
          <textarea className="input-field" rows="4" placeholder="Paste your syllabus topics here..." value={examData?.syllabusDetails || ''} onChange={(e) => handleChange('syllabusDetails', e.target.value)}></textarea>
        </div>





        <div className="input-group">
          <label className="input-label flex-row align-center gap-2">
            <BrainCircuit size={14}/> Gemini API Key
          </label>
          <input 
            type="password" 
            className="input-field" 
            placeholder="Paste your Gemini API key here..." 
            value={geminiKey} 
            onChange={(e) => setGeminiKey(e.target.value)} 
          />
        </div>

        <div className="input-group">
          <label className="input-label flex-row align-center gap-2">
            <BrainCircuit size={14}/> Gemini Model
          </label>
          <select 
            className="input-field" 
            value={geminiModel} 
            onChange={(e) => setGeminiModel(e.target.value)}
            style={{ appearance: 'none', background: 'var(--bg-subtle)' }}
          >
            <option value="gemini-3-flash-preview">Gemini 3 Flash (High Speed)</option>
            <option value="gemini-3.1-pro-preview">Gemini 3.1 Pro (High Intelligence)</option>
            <option value="gemini-1.5-flash">Gemini 1.5 Flash (Legacy)</option>
          </select>
        </div>

        <div className="flex-row align-center justify-between glass-panel p-3" style={{ border: '1px solid var(--accent-pink)' }}>
          <div className="flex-col">
            <span style={{ fontWeight: 'bold' }}>Smart Reminders (Alarm)</span>
            <span style={{ fontSize: '0.7rem', opacity: 0.6 }}>Alarm will ring for 1 min at study time</span>
          </div>
          <button onClick={() => setAlarmEnabled(!alarmEnabled)} style={{ 
            background: alarmEnabled ? 'var(--accent-pink)' : 'rgba(255,255,255,0.1)',
            color: alarmEnabled ? 'white' : 'white',
            padding: '8px 15px', borderRadius: '10px', fontSize: '0.8rem', fontWeight: 'bold'
          }}>
            {alarmEnabled ? 'ON' : 'OFF'}
          </button>
        </div>

        <button className="btn-primary hover-scale mt-2" onClick={() => setView('home')}>
          Save Data
        </button>
      </div>
    </div>
  );
}

function Dashboard({ setView, stats }) {
  const [toastMessage, setToastMessage] = useState("");
  const [time, setTime] = useState(new Date());

  React.useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3000);
  };

  return (
    <div className="animate-slide-up" style={{ paddingBottom: '100px', flex: 1, overflowY: 'auto' }}>
      <div className="header-area flex-row justify-between align-center">
        <div className="flex-col">
          <p style={{ color: 'var(--primary)', fontSize: '0.9rem', fontWeight: 800, letterSpacing: '1px', textShadow: '0 0 5px rgba(0,0,0,0.1)' }}>
            {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </p>
          <h2 style={{ margin: 0, fontSize: '1.5rem', color: 'var(--text-primary)' }}>Your Dashboard</h2>
        </div>
        <div 
          onClick={() => setView('profile')}
          className="hover-scale"
          style={{ cursor: 'pointer', width: 44, height: 44, borderRadius: '50%', background: 'rgba(0,229,255,0.2)', border: '2px solid var(--accent-cyan)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <User size={20} color="var(--accent-cyan)" />
        </div>
      </div>

      <div className="dashboard-content">
        <div className="glass-panel-light hover-scale stagger-1" style={{ cursor: 'pointer', background: 'rgba(255,255,255,1)' }} onClick={() => setView('timeline')}>
          <div className="flex-row justify-between align-center mb-1" style={{ marginBottom: '0.5rem' }}>
            <div className="flex-row gap-2 align-center">
              <div style={{ background: 'var(--accent-blue)', padding: '6px', borderRadius: '10px' }}>
                <Calendar size={18} color="white" />
              </div>
              <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text-dark)' }}>Today's AI Schedule</h3>
            </div>
            <span style={{ fontSize: '0.85rem', color: 'var(--accent-blue)', fontWeight: 700 }}>Smart Timetable</span>
          </div>
          <div className="progress-bar-container">
            <div className="progress-bar-fill" style={{ width: '25%' }}></div>
          </div>
        </div>

        <div className="flex-row gap-4 stagger-2">
          <div className="glass-panel hover-scale" style={{ flex: 1, padding: '1rem', cursor: 'pointer' }} onClick={() => setView('activity')}>
            <div className="flex-col gap-2">
              <Activity size={24} color="var(--accent-pink)" />
              <h3 style={{ margin: 0, fontSize: '1rem' }}>Study Hours</h3>
              <span style={{ fontSize: '1.2rem', color: 'white', fontWeight: 'bold' }}>24h total</span>
            </div>
          </div>
          
          <div className="glass-panel neon-border hover-scale" style={{ flex: 1, padding: '1rem', background: 'rgba(0, 119, 255, 0.1)', cursor: 'pointer' }} onClick={() => setView('activity')}>
            <div className="flex-col gap-2">
              <Zap size={24} color="var(--accent-yellow)" fill="var(--accent-yellow)" />
              <h3 style={{ margin: 0, fontSize: '1rem' }}>Study Streak 🔥</h3>
              <span style={{ fontSize: '1.2rem', color: 'var(--text-main)', fontWeight: 700 }}>{stats?.streak || 0} Days</span>
            </div>
          </div>
        </div>
        
        <div className="glass-panel hover-scale stagger-3 animate-float" style={{ 
          background: 'linear-gradient(135deg, rgba(123, 44, 191, 0.3), rgba(241, 91, 181, 0.2))',
          border: '1px solid var(--accent-pink)', marginTop: '0.5rem'
        }}>
          <div className="flex-row justify-between align-center">
            <div className="flex-row gap-3 align-center">
              <div style={{ background: 'var(--accent-purple)', padding: '10px', borderRadius: '12px' }}>
                <BrainCircuit size={24} color="white" />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'white' }}>AI Premium</h3>
                <p style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.8)', marginTop: '2px' }}>Instant notes & predictions</p>
              </div>
            </div>
            <div className="badge premium">TRY PRO</div>
          </div>
        </div>

        <div className="action-grid stagger-4" style={{ marginTop: '1rem' }}>
          <ActionIcon icon={<BookOpen size={24} color="var(--accent-cyan)" />} onClick={() => setView('notes_gen')} label="Notes Gen" />
          <ActionIcon icon={<PenTool size={24} color="var(--accent-blue)" />} onClick={() => setView('problem_solving')} label="Daily Test" />
          <ActionIcon icon={<Clock size={24} color="var(--accent-pink)" />} onClick={() => setView('predictor')} label="Predictor" />
          <ActionIcon icon={<Bell size={24} color="var(--accent-yellow)" />} onClick={() => showToast("AI Engine is monitoring your schedule! ⏰")} label="Reminders" />
        </div>
        
        {toastMessage && (
          <div className="animate-slide-up" style={{
             position: 'fixed', bottom: '120px', left: '50%', transform: 'translateX(-50%)',
             background: 'var(--accent-yellow)', color: 'black', padding: '12px 24px',
             borderRadius: '30px', fontWeight: 'bold', zIndex: 10000, whiteSpace: 'nowrap',
             boxShadow: '0 4px 15px rgba(254, 228, 64, 0.4)'
          }}>
            {toastMessage}
          </div>
        )}
      </div>
    </div>
  );
}

function ActionIcon({ icon, label, onClick }) {
  return (
    <div className="action-icon hover-scale" onClick={onClick} style={{ cursor: onClick ? 'pointer': 'default' }}>
      <div className="icon-circle">
        {icon}
      </div>
      <span style={{ marginTop: '4px' }}>{label}</span>
    </div>
  );
}

function ProblemSolvingView({ setView, subjects, setQuizConfig, examData, fetchAI, activeNotes, setStats, stats }) {
  const currentSubject = subjects && subjects.length > 0 ? subjects[0] : { name: "Calculus Derivatives" };
  const syllabus = examData?.syllabusDetails || "";
  const topics = syllabus ? syllabus.split(/[,|\n]+/).map(t => t.trim()).filter(Boolean) : ["Toeplitz Matrix"];
  const currentDayIndex = new Date().getDay();
  const problemOfTheDay = topics[currentDayIndex % topics.length] || "Toeplitz Matrix";

  const [timeLeft, setTimeLeft] = useState({ h: 0, m: 0, s: 0 });

  React.useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      const midnight = new Date();
      midnight.setHours(24, 0, 0, 0);
      const diff = midnight - now;
      
      const h = Math.floor(diff / (1000 * 60 * 60));
      const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const s = Math.floor((diff % (1000 * 60)) / 1000);
      setTimeLeft({ h, m, s });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [providedNotes, setProvidedNotes] = useState(activeNotes || "");
  const [solved, setSolved] = useState(false);

  const getAIQuestion = async (type) => {
    setLoading(true);
    setQuestion("");
    setSolved(false);
    
    let typeInstructions = "";
    if (type === 'mcq') typeInstructions = "Section A – MCQ\n• 10 Multiple Choice Questions (4 options each)";
    else if (type === 'very_short') typeInstructions = "Section B – Very Short Answer\n• 10 Very Short Questions (1–2 line answers)";
    else if (type === 'short') typeInstructions = "Section C – Short Answer\n• 8 Short Answer Questions (3–5 lines)";
    else if (type === 'long') typeInstructions = "Section D – Long Answer\n• 5 Long Answer Questions (detailed explanation)";

    const prompt = `Create a Daily Practice Test for the topic: "${problemOfTheDay}".

Requirements:
• Questions must be NEW and different every day
• Cover all important concepts related to this topic
• Maintain school exam level difficulty

Focus on generating this section ONLY:
${typeInstructions}

Important:
• Do NOT repeat questions from previous tests
• Focus on conceptual understanding
• Do not give answers unless I ask separately

${providedNotes.trim() ? "Here are additional notes to base the questions on:\n" + providedNotes : "Generate questions based on standard curriculum for this topic."}`;
    
    const res = await fetchAI(prompt, providedNotes, (chunk) => {
       setQuestion(chunk);
       setLoading(false);
    });
    setQuestion(res);
    setLoading(false);
  };

  return (
    <div className="animate-slide-up" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto', paddingBottom: '120px' }}>
      <button onClick={() => setView('dashboard')} style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-cyan)', paddingBottom: '1rem' }}>
        <ArrowLeft size={20}/> Back
      </button>

      <div className="flex-col mb-4 mt-2">
         <h2 style={{ margin: 0, fontSize: '1.5rem', marginBottom: '1rem' }}>Problem Of The Day</h2>
         <div className="flex-row gap-2 justify-end">
            <div style={{ background: 'rgba(255,255,255,0.1)', padding: '5px 10px', borderRadius: '5px', fontFamily: 'monospace', fontSize: '1.2rem' }}>
              {String(timeLeft.h).padStart(2,'0')}
            </div>
            <span style={{ fontSize: '1.2rem', paddingTop: '5px' }}>:</span>
            <div style={{ background: 'rgba(255,255,255,0.1)', padding: '5px 10px', borderRadius: '5px', fontFamily: 'monospace', fontSize: '1.2rem' }}>
              {String(timeLeft.m).padStart(2,'0')}
            </div>
            <span style={{ fontSize: '1.2rem', paddingTop: '5px' }}>:</span>
            <div style={{ background: 'rgba(255,255,255,0.1)', padding: '5px 10px', borderRadius: '5px', fontFamily: 'monospace', fontSize: '1.2rem', color: 'var(--accent-pink)' }}>
              {String(timeLeft.s).padStart(2,'0')}
            </div>
         </div>
      </div>

      <div className="glass-panel stagger-1 hover-scale" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-focus)', padding: '1.5rem' }}>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '10px' }}>Topic: {problemOfTheDay}</p>

        <div className="flex-col gap-3">
           {!question && !loading ? (
             <div className="flex-col gap-3 mt-2">
               <span style={{color: 'var(--text-muted)'}}>Select a practice type:</span>
               
               <div className="flex-row justify-between align-center glass-panel" style={{ padding: '0.8rem 1rem', background: 'rgba(0, 229, 255, 0.05)', borderRadius: '12px' }}>
                 <span style={{ fontWeight: 600 }}>Multiple Choice (MCQ)</span>
                 <button className="btn-primary" style={{ padding: '8px 16px', background: 'var(--accent-cyan)', color: 'black', width: 'auto', borderRadius: '8px' }} onClick={() => getAIQuestion('mcq')}>Start</button>
               </div>
               
               <div className="flex-row justify-between align-center glass-panel" style={{ padding: '0.8rem 1rem', background: 'rgba(0, 229, 255, 0.05)', borderRadius: '12px' }}>
                 <span style={{ fontWeight: 600 }}>Very Short Answer</span>
                 <button className="btn-primary" style={{ padding: '8px 16px', background: 'var(--accent-cyan)', color: 'black', width: 'auto', borderRadius: '8px' }} onClick={() => getAIQuestion('very_short')}>Start</button>
               </div>
               
               <div className="flex-row justify-between align-center glass-panel" style={{ padding: '0.8rem 1rem', background: 'rgba(0, 229, 255, 0.05)', borderRadius: '12px' }}>
                 <span style={{ fontWeight: 600 }}>Short Answer</span>
                 <button className="btn-primary" style={{ padding: '8px 16px', background: 'var(--accent-cyan)', color: 'black', width: 'auto', borderRadius: '8px' }} onClick={() => getAIQuestion('short')}>Start</button>
               </div>
               
               <div className="flex-row justify-between align-center glass-panel" style={{ padding: '0.8rem 1rem', background: 'rgba(0, 229, 255, 0.05)', borderRadius: '12px' }}>
                 <span style={{ fontWeight: 600 }}>Long Answer</span>
                 <button className="btn-primary" style={{ padding: '8px 16px', background: 'var(--accent-cyan)', color: 'black', width: 'auto', borderRadius: '8px' }} onClick={() => getAIQuestion('long')}>Start</button>
               </div>
             </div>
           ) : (
             <div className="flex-col gap-3">
               <div style={{ fontSize: '1rem', color: 'var(--text-primary)', lineHeight: '1.6', whiteSpace: 'pre-wrap' }}>
                 {loading && !question ? <div className="animate-pulse" style={{ color: 'var(--accent-cyan)' }}>Generating challenge...</div> : <InteractiveTestRenderer text={question} />}
               </div>
               {!loading && (
                 <div className="flex-col gap-2">
                   {!solved ? (
                     <button 
                       className="btn-primary" 
                       style={{ marginTop: '1rem', background: 'var(--accent-yellow)', color: 'black', fontWeight: 'bold' }}
                       onClick={() => {
                         setSolved(true);
                         setStats(prev => ({ ...prev, streak: (prev.streak || 0) + 1 }));
                       }}
                     >
                       ✅ Solve & Update Streak
                     </button>
                   ) : (
                     <div style={{ marginTop: '1rem', padding: '12px', background: 'rgba(0, 255, 100, 0.1)', border: '1px solid #00ff64', borderRadius: '12px', textAlign: 'center', color: '#00ff64', fontWeight: 'bold' }}>
                       🎉 Solved! Streak Updated
                     </div>
                   )}
                   <button className="btn-primary hover-scale" style={{ background: 'rgba(255,255,255,0.1)', color: 'var(--text-primary)', border: '1px solid rgba(255,255,255,0.2)', marginTop: '0.5rem' }} onClick={() => setQuestion("")}>
                     <ArrowLeft size={18}/> Back to Test Menu
                   </button>
                 </div>
               )}
             </div>
           )}
        </div>
      </div>

      <h3 className="stagger-2 mt-4">Your Streaks</h3>
      <div className="stagger-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginTop: '1rem' }}>
         <div className="glass-panel" style={{ padding: '1.2rem' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--accent-blue)' }}>Global Longest</span>
            <span style={{ fontSize: '1.8rem', fontWeight: 'bold' }}>1714</span>
         </div>
         <div className="glass-panel" style={{ padding: '1.2rem' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Personal Best</span>
            <span style={{ fontSize: '1.8rem', fontWeight: 'bold' }}>{stats?.streak || 0}</span>
         </div>
      </div>
    </div>
  );
}

function StudyTimeline({ setView, subjects, examData }) {
  const wakeUpStr = examData?.wakeUpTime || "07:00";
  const [h, m] = wakeUpStr.split(':').map(Number);
  const studyHours = parseFloat(examData?.studyTime) || 4;
  const timePerSubject = subjects && subjects.length > 0 ? studyHours / subjects.length : 2;

  const timelineItems = subjects && subjects.length > 0 
    ? subjects.map((sub, index) => {
        let currentH = Math.floor(h + 1 + (index * timePerSubject));
        let currentM = Math.floor(m + ((index * timePerSubject) % 1) * 60);
        if (currentM >= 60) { currentH += 1; currentM -= 60; }
        currentH = currentH % 24; // Fix for midnight wrapping
        return {
          time: `${String(currentH).padStart(2, '0')}:${String(currentM).padStart(2, '0')}`,
          title: sub.name,
          desc: `AI Scheduled Block for ${sub.name}. Difficulty: ${sub.diff}.`,
          done: index === 0,
          active: index === 1
        }
      })
    : [{ time: '08:00', title: 'Sample Block', desc: 'Add subjects to see your timeline.', done: false, active: true }];

  return (
    <div className="animate-slide-up" style={{ paddingBottom: '100px', flex: 1, overflowY: 'auto' }}>
      <div style={{ padding: '2rem 1.5rem' }}>
        <h1 className="neon-text-glow">AI Timetable</h1>
      </div>
      <div className="timeline" style={{ padding: '0 1.5rem' }}>
        {timelineItems.map((item, idx) => (
          <div key={idx} className="timeline-item">
            <div className={`timeline-dot flex-center ${item.done ? 'completed' : item.active ? 'active pulse' : ''}`}>
              {item.done && <Check size={8} color="#001233" strokeWidth={4} />}
            </div>
            <div className="flex-row gap-4">
              <div style={{ width: '55px', fontSize: '0.85rem' }}>{item.time}</div>
              <div className="glass-panel" style={{ flex: 1, padding: '1rem' }}>
                <h4 style={{ margin: 0 }}>{item.title}</h4>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>{item.desc}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function NotesGenView({ setView, subjects, setActiveSubject }) {
  return (
    <div className="animate-slide-up" style={{ padding: '2rem' }}>
      <button onClick={() => setView('dashboard')} style={{ color: 'var(--accent-cyan)' }}>Back</button>
      <h2 style={{ marginTop: '1.5rem' }}>AI Notes Gen</h2>
      <div className="flex-col gap-3 mt-4">
        {subjects.map(s => (
          <div key={s.id} className="glass-panel flex-row justify-between align-center p-3" onClick={() => { setActiveSubject(s); setView('generated_notes'); }}>
            <span>{s.name}</span>
            <button className="glass-panel hover-scale flex-row align-center gap-2 animate-float" 
              onClick={(e) => { e.stopPropagation(); setActiveSubject(s); setView('generated_notes'); }} 
              style={{ 
                border: '1.5px solid var(--primary)',
                background: 'rgba(0, 229, 255, 0.05)',
                margin: 0,
                padding: '6px 12px'
              }}
            >
              <div style={{ background: 'var(--primary)', padding: '6px', borderRadius: '8px', boxShadow: '0 0 10px var(--primary)' }}>
                <BrainCircuit size={18} color="white"/>
              </div>
              <span style={{ fontSize: '1rem', fontWeight: 800, fontFamily: 'Rajdhani', letterSpacing: '1px' }}>AI CHAT CORE</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// Simple Markdown-like Renderer
function ProfileView({ setView, userData, setUserData }) {
  const [localName, setLocalName] = useState(userData.name);
  const [localEmail, setLocalEmail] = useState(userData.email);
  const [saved, setSaved] = useState(false);
  const [photo, setPhoto] = useState(() => localStorage.getItem('user_profile_photo') || null);
  const [photoHover, setPhotoHover] = useState(false);
  const fileInputRef = React.useRef();

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target.result;
      setPhoto(dataUrl);
      localStorage.setItem('user_profile_photo', dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const save = () => {
    setUserData({ name: localName, email: localEmail });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="animate-slide-up" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto' }}>
      <button onClick={() => setView('home')} style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-cyan)', marginBottom: '2rem' }}>
        <ArrowLeft size={18}/> Back to Home
      </button>

      <div className="flex-col align-center" style={{ marginBottom: '2.5rem' }}>
        {/* Clickable Avatar with camera badge */}
        <div
          style={{ position: 'relative', marginBottom: '0.5rem', cursor: 'pointer' }}
          onClick={() => fileInputRef.current.click()}
          onMouseEnter={() => setPhotoHover(true)}
          onMouseLeave={() => setPhotoHover(false)}
        >
          <div style={{
            width: 110, height: 110, borderRadius: '50%',
            background: 'var(--bg-indigo-soft)',
            border: photoHover ? '4px solid var(--primary)' : '4px solid var(--accent-cyan)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: photoHover ? '0 0 30px rgba(79,70,229,0.5)' : '0 0 20px rgba(0,229,255,0.2)',
            overflow: 'hidden',
            transition: 'all 0.3s ease'
          }}>
            {photo
              ? <img src={photo} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
              : <User size={55} color="var(--accent-cyan)" />
            }
          </div>
          {/* Camera badge */}
          <div style={{
            position: 'absolute', bottom: 4, right: 4,
            width: 34, height: 34, borderRadius: '50%',
            background: 'var(--primary)',
            border: '2px solid var(--bg-card)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
            transition: 'transform 0.2s ease',
            transform: photoHover ? 'scale(1.15)' : 'scale(1)'
          }}>
            <span style={{ fontSize: '16px' }}>📷</span>
          </div>
        </div>

        {/* Hidden file input */}
        <input
          type="file"
          ref={fileInputRef}
          accept="image/*"
          style={{ display: 'none' }}
          onChange={handlePhotoChange}
        />

        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Tap photo to change</p>
        <h2 style={{ margin: 0, color: 'var(--text-primary)' }}>Edit Profile</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Manage your personal account</p>
      </div>

      <div className="glass-panel stagger-1" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div className="input-group">
          <label className="input-label flex-row align-center gap-2">
             <User size={14}/> Full Name
          </label>
          <input type="text" className="input-field" value={localName} onChange={(e) => setLocalName(e.target.value)} placeholder="Your Name" />
        </div>

        <div className="input-group">
          <label className="input-label flex-row align-center gap-2">
            <Mail size={14}/> Email Address (Gmail)
          </label>
          <input type="email" className="input-field" value={localEmail} onChange={(e) => setLocalEmail(e.target.value)} placeholder="student@gmail.com" />
        </div>

        <button className="btn-primary hover-scale" style={{ background: 'var(--accent-cyan)', color: 'black' }} onClick={save}>
           Save Changes
        </button>

        {saved && (
          <div className="animate-fade-in" style={{ padding: '12px', background: 'rgba(0, 229, 255, 0.1)', color: 'var(--accent-cyan)', borderRadius: '12px', textAlign: 'center', fontSize: '0.9rem', fontWeight: 600 }}>
             ✨ Profile updated successfully!
          </div>
        )}
      </div>

      <div className="stagger-2 mt-4" style={{ marginTop: '2.5rem' }}>
         <h3 style={{ fontSize: '1rem', marginBottom: '1rem' }}>Account Actions</h3>
         <button className="glass-panel w-100 flex-row align-center gap-3" style={{ border: '1px solid var(--accent-pink)', padding: '1rem', borderRadius: '16px', color: 'var(--accent-pink)' }} onClick={() => setView('login')}>
            <Lock size={18} /> Sign Out
         </button>
      </div>
    </div>
  );
}

function AlarmModal({ alarm, onDismiss }) {
  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
      background: 'rgba(15, 23, 42, 0.9)', backdropFilter: 'blur(10px)',
      zIndex: 20000, display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', padding: '2rem',
      textAlign: 'center'
    }}>
      <div className="animate-float" style={{ 
        width: '120px', height: '120px', background: 'var(--accent-pink)', 
        borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
        boxShadow: '0 0 50px var(--accent-pink)', marginBottom: '2rem'
      }}>
        <Bell size={60} color="white" />
      </div>
      
      <h1 style={{ color: 'white', marginBottom: '1rem', fontSize: '2.2rem' }}>Study Time! ⏰</h1>
      <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: '1.2rem', marginBottom: '3rem' }}>
        Bhai, it's time to study: <br/>
        <strong style={{ color: 'var(--accent-pink)', fontSize: '1.5rem' }}>{alarm.title}</strong>
      </p>

      <button 
        className="btn-primary" 
        style={{ background: 'var(--accent-pink)', maxWidth: '300px' }}
        onClick={onDismiss}
      >
        <div className="flex-row align-center gap-2">
          <CheckCircle2 size={24}/> Stop Alarm & Dismiss
        </div>
      </button>
      
      <p style={{ marginTop: '2rem', fontSize: '0.8rem', opacity: 0.5, color: 'white' }}>
        Alarm will automatically stop in 1 minute.
      </p>
    </div>
  );
}

function SimpleMarkdown({ text }) {
  const lines = text.split('\n');
  return (
    <>
      {lines.map((line, i) => {
        if (line.startsWith('###')) return <h3 key={i} style={{ color: 'var(--accent-cyan)', marginTop: '1.2rem', marginBottom: '0.8rem' }}>{line.replace('###', '')}</h3>;
        if (line.startsWith('##')) return <h2 key={i} style={{ color: 'var(--accent-cyan)', marginTop: '1.5rem', marginBottom: '1rem' }}>{line.replace('##', '')}</h2>;
        if (line.startsWith('#')) return <h1 key={i} style={{ color: 'var(--accent-cyan)', marginTop: '2rem', marginBottom: '1.2rem', textAlign: 'center' }}>{line.replace('#', '')}</h1>;
        if (line.trim().startsWith('-') || line.trim().startsWith('*')) {
          const content = line.trim().replace(/^[-*]\s*/, '');
          const parts = content.split(/(\*\*.*?\*\*)/g);
          return (
            <div key={i} style={{ marginLeft: '1rem', marginBottom: '0.5rem', display: 'flex', gap: '8px' }}>
              <div style={{ minWidth: '6px', height: '6px', background: 'var(--accent-cyan)', borderRadius: '50%', marginTop: '8px', flexShrink: 0 }}></div>
              <span style={{ flex: 1 }}>
                {parts.map((part, j) => {
                  if (part.startsWith('**') && part.endsWith('**')) {
                    return <strong key={j} style={{ color: 'var(--accent-cyan)' }}>{part.slice(2, -2)}</strong>;
                  }
                  return part;
                })}
              </span>
            </div>
          );
        }
        
        // Basic bolding check
        const parts = line.split(/(\*\*.*?\*\*)/g);
        return (
          <p key={i} style={{ marginBottom: '1rem' }}>
            {parts.map((part, j) => {
              if (part.startsWith('**') && part.endsWith('**')) {
                return <strong key={j} style={{ color: 'var(--accent-cyan)' }}>{part.slice(2, -2)}</strong>;
              }
              return part;
            })}
          </p>
        );
      })}
    </>
  );
}

function InteractiveTestRenderer({ text }) {
  const lines = text.split('\n');
  const [selections, setSelections] = useState({});
  const [writtenAnswers, setWrittenAnswers] = useState({});

  const hasMcq = lines.some(line => /^[a-dA-D][\)\.]\s/.test(line.trim()));
  let currentQuestionId = -1;

  return (
    <>
      {lines.map((line, i) => {
        const trimmed = line.trim();
        const isMcqOption = /^[a-dA-D][\)\.]\s/.test(trimmed);

        if (isMcqOption) {
           const qId = currentQuestionId;
           const isSelected = selections[qId] === i;
           return (
             <div 
               key={i} 
               onClick={() => setSelections(prev => ({ ...prev, [qId]: i }))}
               style={{ 
                 padding: '12px 18px', 
                 margin: '8px 0 8px 1rem', 
                 background: isSelected ? 'var(--accent-cyan)' : 'var(--bg-indigo-soft)',
                 color: isSelected ? 'var(--bg-main)' : 'var(--text-primary)',
                 borderRadius: '12px',
                 cursor: 'pointer',
                 border: '1px solid',
                 borderColor: isSelected ? 'var(--accent-cyan)' : 'var(--border-light)',
                 transition: 'all 0.2s',
                 display: 'flex',
                 alignItems: 'center',
                 gap: '12px'
               }}
               className="hover-scale"
             >
               <div style={{ width: '18px', height: '18px', borderRadius: '50%', border: isSelected ? '2px solid var(--bg-main)' : '2px solid var(--accent-cyan)', background: isSelected ? 'var(--bg-main)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                 {isSelected && <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent-cyan)' }}></div>}
               </div>
               <span style={{ fontWeight: isSelected ? '600' : 'normal', fontSize: '1.05rem' }}>{trimmed}</span>
             </div>
           );
        }

        if (trimmed !== "" && !trimmed.startsWith('#')) {
           currentQuestionId = i;
        }

        if (trimmed.startsWith('###')) return <h3 key={i} style={{ color: 'var(--accent-cyan)', marginTop: '1.2rem', marginBottom: '0.8rem' }}>{trimmed.replace('###', '')}</h3>;
        if (trimmed.startsWith('##')) return <h2 key={i} style={{ color: 'var(--accent-cyan)', marginTop: '1.5rem', marginBottom: '1rem' }}>{trimmed.replace('##', '')}</h2>;
        if (trimmed.startsWith('#')) return <h1 key={i} style={{ color: 'var(--accent-cyan)', marginTop: '2rem', marginBottom: '1.2rem', textAlign: 'center' }}>{trimmed.replace('#', '')}</h1>;
        if (trimmed === "") return <div key={i} style={{ height: '0.5rem' }}></div>;

        const isQuestion = /^(\d+[\.\)\-]?|Q:|Question:)\s*/i.test(trimmed) && trimmed.length > 5 && !trimmed.startsWith('###');

        return (
          <div key={i} style={{ marginBottom: '1rem', marginTop: '1.5rem' }}>
            <p style={{ fontWeight: 'bold', fontSize: '1.1rem', marginBottom: '10px' }}>
              {trimmed}
            </p>
            {isQuestion && !hasMcq && (
              <textarea 
                className="input-field"
                rows="3"
                placeholder="Type your answer here..."
                value={writtenAnswers[i] || ''}
                onChange={(e) => setWrittenAnswers(prev => ({ ...prev, [i]: e.target.value }))}
                style={{ 
                  background: 'rgba(255,255,255,0.05)', 
                  border: '1px solid rgba(0, 229, 255, 0.2)',
                  fontSize: '0.95rem'
                }}
              ></textarea>
            )}
          </div>
        );
      })}
    </>
  );
}

function GeneratedNotesView({ setView, activeSubject, examData, fetchAI, setStats, setActiveNotes }) {
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    const generate = async () => {
      setNotes("");
      setLoading(true);
      const syllabus = examData?.syllabusDetails || "No specific syllabus provided.";
      
      const prompt = `Act as an expert AI Study Planner. Generate comprehensive, highly structured study notes for the subject: "${activeSubject?.name}". 
Use the following syllabus topics as context: "${syllabus}".

For EVERY topic provided, explicitly cover:
1. Definition
2. Key Features / Characteristics
3. Types (if applicable)
4. Real-world Examples
5. Importance / Significance

Format your response strictly using Markdown:
- Use # for the main subject title.
- Use ## for each syllabus topic.
- Use ### for sub-sections.
- Use bullet points (-) for lists.
- Use **bold** for key terms.
Make it exhaustive and easy to study.`;

      try {
        const res = await geminiService.sendMessage(prompt);
        setNotes(res);
        setActiveNotes(res);
      } catch (err) {
        setNotes("⚠️ AI Error: " + err.message);
      } finally {
        setLoading(false);
      }
    };
    generate();
  }, []);

  return (
    <div className="animate-slide-up" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto' }}>
      <button onClick={() => setView('notes_gen')} style={{ color: 'var(--accent-cyan)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <ArrowLeft size={18}/> Back
      </button>

      <h2 style={{ marginBottom: '0.5rem' }}>AI Notes Genius</h2>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>Subject: {activeSubject?.name}</p>
      
      <div className="glass-panel mt-4" style={{ minHeight: '300px', lineHeight: '1.6', color: 'var(--text-primary)', flexShrink: 0 }}>
        {loading && !notes ? (
          <div className="flex-col align-center justify-center" style={{ height: '300px' }}>
            <div className="animate-pulse" style={{ background: 'var(--accent-purple)', width: '40px', height: '40px', borderRadius: '50%' }}></div>
            <p style={{ marginTop: '1rem', opacity: 0.6, color: 'var(--text-primary)' }}>AI is synthesizing your notes...</p>
          </div>
        ) : (
          <div className="animate-fade-in">
            <SimpleMarkdown text={notes} />
            {loading && <div className="animate-pulse" style={{ marginTop: '1rem', color: 'var(--accent-cyan)' }}>Generating more...</div>}
          </div>
        )}
      </div>

      {!loading && notes && (
        <div className="flex-col gap-3 mt-4">
          <button 
            className="btn-primary" 
            style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid var(--accent-pink)' }}
            onClick={() => {
              setStats(prev => ({ ...prev, masteredCount: prev.masteredCount + 1 }));
              setView('activity');
            }}
          >
            <Trophy size={20} /> Mastered This Topic
          </button>
        </div>
      )}

    </div>
  );
}

function AIQuestionView({ setView, activeSubject, activeNotes, fetchAI }) {
  const [questions, setQuestions] = useState("");
  const [loading, setLoading] = useState(true);
  const [expandedTopics, setExpandedTopics] = useState({});

  React.useEffect(() => {
    const generate = async () => {
      setQuestions("");
      setLoading(true);
      const prompt = `Based on the following study notes for "${activeSubject?.name}", generate a comprehensive set of practice questions. 

Requirements:
1. Identify EVERY key topic in the notes.
2. For EACH topic, generate:
   - Several MCQs (with 4 options).
   - Very Short Questions (1 sentence answers).
   - Short Questions (conceptual).
   - Long Questions (detailed explanations).
3. Provide the correct answer for every question.
4. Format the output clearly using Markdown:
   # Topic Name
   ## MCQs
   - Q: ...
     A) ... B) ... C) ... D) ...
     > Answer: ...
   ## Very Short
   - Q: ...
     > Answer: ...
   ## Short
   - Q: ...
     > Answer: ...
   ## Long
   - Q: ...
     > Answer: ...

Notes Context:
${activeNotes}`;

      const res = await fetchAI(prompt, activeNotes, (chunk) => {
         setQuestions(chunk);
         setLoading(false);
      });
      setQuestions(res);
      setLoading(false);
    };
    if (activeNotes) generate();
  }, [activeNotes]);

  // Enhanced Markdown Renderer for Questions with toggles
  const QuestionRenderer = ({ text }) => {
    const lines = text.split('\n');
    const [showAnswers, setShowAnswers] = useState({});

    const toggleAnswer = (key) => {
      setShowAnswers(prev => ({ ...prev, [key]: !prev[key] }));
    };

    return (
      <>
        {lines.map((line, i) => {
          if (line.startsWith('# ')) {
             return <h2 key={i} style={{ color: 'var(--accent-cyan)', marginTop: '2rem', borderBottom: '1px solid rgba(0,229,255,0.2)', paddingBottom: '8px' }}>{line.replace('# ', '')}</h2>;
          }
          if (line.startsWith('## ')) {
             return <h3 key={i} style={{ color: 'var(--accent-pink)', marginTop: '1.5rem', marginBottom: '0.8rem' }}>{line.replace('## ', '')}</h3>;
          }
          if (line.startsWith('- Q:') || line.startsWith('Q:')) {
             return <p key={i} style={{ fontWeight: '600', color: 'var(--text-primary)', marginTop: '1rem' }}>{line}</p>;
          }
          if (line.startsWith('  A)') || line.startsWith('  B)') || line.startsWith('  C)') || line.startsWith('  D)')) {
             return <p key={i} style={{ marginLeft: '1.5rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{line.trim()}</p>;
          }
          if (line.includes('> Answer:')) {
             const answerKey = `ans-${i}`;
             return (
               <div key={i} style={{ marginTop: '8px', marginBottom: '16px' }}>
                 <button 
                  onClick={() => toggleAnswer(answerKey)}
                  style={{ fontSize: '0.75rem', color: 'var(--accent-cyan)', background: 'rgba(0,229,255,0.1)', padding: '4px 10px', borderRadius: '6px' }}
                 >
                   {showAnswers[answerKey] ? "Hide Answer" : "Show Answer"}
                 </button>
                 {showAnswers[answerKey] && (
                   <div className="animate-fade-in" style={{ marginTop: '8px', padding: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', borderLeft: '3px solid var(--accent-cyan)' }}>
                     <span style={{ color: 'var(--accent-cyan)', fontWeight: 'bold' }}>Answer: </span>
                     {line.replace('> Answer:', '').trim()}
                   </div>
                 )}
               </div>
             );
          }
          return <p key={i} style={{ fontSize: '0.95rem', opacity: 0.8 }}>{line}</p>;
        })}
      </>
    );
  };

  return (
    <div className="animate-slide-up" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto' }}>
      <button onClick={() => setView('generated_notes')} style={{ color: 'var(--accent-cyan)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <ArrowLeft size={18}/> Back to Notes
      </button>

      <h1 className="neon-text-glow">AI Practice Zone</h1>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Exhaustive questions for all topics in {activeSubject?.name}</p>

      <div className="glass-panel mt-4" style={{ minHeight: '400px', padding: '1.5rem' }}>
        {loading ? (
          <div className="flex-col align-center justify-center" style={{ height: '300px' }}>
            <div className="animate-pulse" style={{ background: 'var(--accent-cyan)', width: '40px', height: '40px', borderRadius: '50%' }}></div>
            <p style={{ marginTop: '1rem', opacity: 0.6 }}>AI is analyzing all topics and creating questions...</p>
          </div>
        ) : (
          <div className="animate-fade-in">
            <QuestionRenderer text={questions} />
          </div>
        )}
      </div>
      
      {!loading && (
        <button className="btn-primary mt-4" onClick={() => setView('dashboard')}>
          Done Practice
        </button>
      )}
    </div>
  );
}

function QuizView({ setView, quizConfig }) {
  return (
    <div className="animate-slide-up" style={{ padding: '2rem' }}>
      <button onClick={() => setView('dashboard')} style={{ color: 'var(--accent-cyan)' }}>Back</button>
      <h2 className="neon-text-glow mt-4">AI Quiz</h2>
      <div className="glass-panel mt-4">
        <p>Topic: {quizConfig?.topic || 'General'}</p>
        <button className="btn-primary mt-4">Start Quiz</button>
      </div>
    </div>
  );
}


function PredictorView({ setView, subjects, examData, fetchAI, activeNotes, aiProvider, aiServerUrl }) {
  const [loading, setLoading] = useState(false);
  const [prediction, setPrediction] = useState("");
  const [includeAnswers, setIncludeAnswers] = useState(false);
  const [status, setStatus] = useState("ready"); // ready, analyzing, generating, completed

  const generatePredictor = async () => {
    setLoading(true);
    setPrediction("");
    setStatus("analyzing");
    
    const syllabus = examData?.syllabusDetails || "General topics";
    const subjectList = subjects.map(s => s.name).join(", ");
    
    // Build strong ChatGPT-ready prompt
    const prompt = `Act as an Expert Examiner. Based on the syllabus: "${syllabus}" and subjects: "${subjectList}", predict the MOST LIKELY topics and generate a PROFESSIONAL Predicted Question Paper.
    
    STRICTLY FOLLOW THIS FORMAT:
    
    # PREDICTED TOPIC ANALYSIS
    (Identify 5 high-probability topics and why they are likely)
    
    # PREDICTED QUESTION PAPER
    
    Subject: ${subjects.map(s => s.name).join(", ")}
    Time: 3 Hours
    Max Marks: 70
    
    Section A – MCQs (1×10 = 10 Marks)
    Attempt all questions. 
    (Generate 10 MCQs)
    
    Section B – Very Short Answer (2×5 = 10 Marks)
    Attempt any five.
    (Generate 7 questions)
    
    Section C – Short Answer (5×4 = 20 Marks)
    Attempt any four.
    (Generate 6 questions)
    
    Section D – Long Answer (10×3 = 30 Marks)
    Attempt all questions. Provide choices like "(Question) OR (Question)" for each.
    
    ${includeAnswers ? "--- ANSWER KEY --- (Provide detailed but concise answers for ALL sections at the end. Explain in simple English mixed with Hindi/Hinglish for better understanding as per student preference)" : ""}
    
    Use professional academic language. ${activeNotes ? "\nContext from recent notes: " + activeNotes : ""}`;


    try {
      // Set to generating after a short delay to simulate "thinking"
      setTimeout(() => setStatus("generating"), 800);

      // Force a better prompt for Real AI
      const finalPrompt = aiProvider !== 'mock' 
        ? `${prompt}\n\nIMPORTANT: Use the syllabus context: "${syllabus}" to generate UNIQUE questions. DO NOT use generic communication skills questions if the subject is different.`
        : prompt;

      const res = await fetchAI(finalPrompt, syllabus, (chunk) => {
         setPrediction(chunk);
         if (status !== "generating") setStatus("generating");
      });
      
      setPrediction(res);
      setLoading(false);
      setStatus("completed");
    } catch (err) {
      console.error("Predictor Error:", err);
      setPrediction("⚠️ Something went wrong while generating the paper. Please try again.");
      setLoading(false);
      setStatus("ready");
    }
  };

  const downloadPDF = () => {
    const doc = new jsPDF();
    const margin = 15;
    const pageWidth = doc.internal.pageSize.getWidth();
    let cursorY = 20;

    // Header
    doc.setFontSize(22);
    doc.setTextColor(0, 50, 100);
    doc.text("AI PREDICTED EXAM PAPER 2026", pageWidth / 2, cursorY, { align: 'center' });
    
    cursorY += 15;
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated for: ${subjects.map(s => s.name).join(", ")}`, margin, cursorY);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, pageWidth - margin - 30, cursorY);
    
    cursorY += 10;
    doc.setDrawColor(200);
    doc.line(margin, cursorY, pageWidth - margin, cursorY);

    cursorY += 15;
    doc.setFontSize(12);
    doc.setTextColor(0);
    
    // Split text into lines that fit the page width
    const lines = doc.splitTextToSize(prediction, pageWidth - (margin * 2));
    
    lines.forEach(line => {
      if (cursorY > 280) { // Page break
        doc.addPage();
        cursorY = 20;
      }
      doc.text(line, margin, cursorY);
      cursorY += 7;
    });

    doc.save(`Predicted_Paper_${new Date().getTime()}.pdf`);
  };

  return (
    <div className="animate-slide-up" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto', paddingBottom: '100px' }}>
      <button onClick={() => setView('dashboard')} style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-cyan)', marginBottom: '1.5rem' }}>
        <ArrowLeft size={18}/> Back to Dashboard
      </button>

      <div className="flex-row justify-between align-center mb-4">
        <h1 className="neon-text-glow" style={{ margin: 0 }}>Smart Predictor</h1>
        <div className="badge premium">AI PRO</div>
      </div>

      <div className="glass-panel mb-4" style={{ padding: '1.5rem', background: 'rgba(255, 119, 255, 0.05)', border: '1px solid rgba(255, 119, 255, 0.2)' }}>
        <h3 style={{ margin: 0, color: 'var(--accent-pink)', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <BrainCircuit size={20} /> How it works
        </h3>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: '8px', lineHeight: '1.4' }}>
          Our AI analyzes your syllabus patterns and history topics to predict what's most likely to appear in your next exam. 
          Generate a full mock paper to practice with.
        </p>

        <div className="flex-row gap-4 mt-4 align-center">
            <span style={{ fontSize: '0.9rem' }}>Include Answer Key?</span>
            <div 
                onClick={() => setIncludeAnswers(!includeAnswers)}
                style={{ 
                    width: '44px', 
                    height: '24px', 
                    background: includeAnswers ? 'var(--accent-cyan)' : 'rgba(255,255,255,0.1)', 
                    borderRadius: '12px', 
                    position: 'relative', 
                    cursor: 'pointer',
                    transition: 'all 0.3s'
                }}
            >
                <div style={{ 
                    width: '18px', 
                    height: '18px', 
                    background: 'white', 
                    borderRadius: '50%', 
                    position: 'absolute', 
                    top: '3px', 
                    left: includeAnswers ? '23px' : '3px',
                    transition: 'all 0.3s'
                }}></div>
            </div>
        </div>
      </div>

      {status === "ready" ? (
        <div className="flex-col align-center justify-center p-4" style={{ flex: 1 }}>
            <Zap size={48} color="var(--accent-yellow)" style={{ marginBottom: '1.5rem' }} />
            <button 
                className="btn-primary" 
                style={{ padding: '1rem 2rem', fontSize: '1.1rem' }} 
                onClick={generatePredictor}
            >
                Start AI Prediction
            </button>
        </div>
      ) : (
        <div className="glass-panel" style={{ flex: 1, minHeight: '400px', display: 'flex', flexDirection: 'column' }}>
            <div className="flex-row justify-between align-center p-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                <div className="flex-row gap-2 align-center">
                    {loading ? (
                        <div className="animate-spin" style={{ width: '16px', height: '16px', border: '2px solid var(--accent-cyan)', borderTopColor: 'transparent', borderRadius: '50%' }}></div>
                    ) : <CheckCircle2 size={18} color="var(--accent-cyan)" />}
                    <span style={{ fontSize: '0.9rem', color: 'var(--accent-cyan)' }}>
                        {status === "analyzing" ? "Analyzing Syllabus..." : status === "generating" ? "Generating Paper..." : "Ready to Download"}
                    </span>
                </div>
                {status === "completed" && (
                    <button 
                        className="btn-primary hover-scale" 
                        style={{ padding: '6px 14px', width: 'auto', background: 'var(--accent-cyan)', color: 'black', fontSize: '0.85rem' }}
                        onClick={downloadPDF}
                    >
                        <Download size={16} /> Download PDF
                    </button>
                )}
            </div>
            
            <div style={{ padding: '1.5rem', overflowY: 'auto', maxHeight: '400px' }}>
                {loading && !prediction ? (
                    <div className="animate-pulse">
                        <div style={{ height: '20px', background: 'rgba(255,255,255,0.05)', marginBottom: '10px', borderRadius: '4px' }}></div>
                        <div style={{ height: '20px', background: 'rgba(255,255,255,0.05)', marginBottom: '10px', width: '80%', borderRadius: '4px' }}></div>
                        <div style={{ height: '20px', background: 'rgba(255,255,255,0.05)', marginBottom: '10px', width: '90%', borderRadius: '4px' }}></div>
                    </div>
                ) : (
                    <div className="animate-fade-in" style={{ fontSize: '0.9rem', lineHeight: '1.6', whiteSpace: 'pre-wrap' }}>
                        {prediction}
                    </div>
                )}
            </div>
        </div>
      )}
    </div>
  );
}

// Missing Reconstructed Components
function ActivityView({ setView, stats }) {
  return (
    <div className="animate-slide-up" style={{ padding: '2rem', flex: 1, overflowY: 'auto' }}>
      <h2 className="neon-text-glow">Activity Stats</h2>
      <div className="flex-col gap-4 mt-4">
        <div className="glass-panel">
          <h4 style={{ color: 'var(--accent-cyan)' }}>Success Rate</h4>
          <span style={{ fontSize: '2rem', fontWeight: 800 }}>88%</span>
        </div>
        <div className="glass-panel">
          <h4 style={{ color: 'var(--accent-pink)' }}>Topics Covered</h4>
          <span style={{ fontSize: '2rem', fontWeight: 800 }}>{stats?.masteredCount || 0}/{stats?.TotalTopics || 25}</span>
        </div>
      </div>
      <p style={{ marginTop: '2rem', color: 'var(--text-muted)' }}>Keep going! Your AI is tracking your focus patterns.</p>
    </div>
  );
}

function TabBar({ currentView, setView }) {
  const tabs = [
    { id: 'home', icon: BookOpen, label: 'Plan' },
    { id: 'dashboard', icon: LayoutGrid, label: 'Stats' },
    { id: 'timeline', icon: Calendar, label: 'Time' },
    { id: 'activity', icon: Activity, label: 'Goal' },
  ];

  return (
    <div style={{ position: 'fixed', bottom: 0, left: 0, width: '100%', padding: '1rem', background: 'rgba(2, 10, 26, 0.9)', backdropFilter: 'blur(10px)', borderTop: '1px solid rgba(255,255,255,0.1)', display: 'flex', justifyContent: 'space-around', zIndex: 10000 }}>
      {tabs.map(tab => (
        <div key={tab.id} className="flex-col align-center" style={{ cursor: 'pointer', opacity: currentView === tab.id ? 1 : 0.4 }} onClick={() => setView(tab.id)}>
          <tab.icon size={24} color={currentView === tab.id ? 'var(--accent-cyan)' : 'white'} />
          <span style={{ fontSize: '0.65rem', marginTop: '4px', color: currentView === tab.id ? 'var(--accent-cyan)' : 'white' }}>{tab.label}</span>
        </div>
      ))}
    </div>
  );
}

// PREMIUM SPLASH SCREEN COMPONENT
function SplashView({ setView }) {
  React.useEffect(() => {
    const timer = setTimeout(() => {
      const savedUser = localStorage.getItem('local_user_auth');
      // If already logged in, go to home, else login
      setView(savedUser ? 'home' : 'login');
    }, 3500); // 3.5 seconds for the full book animation experience
    return () => clearTimeout(timer);
  }, [setView]);

  return (
    <div className="splash-container">
      <div className="book">
        <div className="book-page"></div>
        <div className="book-page"></div>
        <div className="book-page"></div>
        <div className="book-page"></div>
        <div className="book-page"></div>
      </div>
      <div className="splash-text">AI Study Planner</div>
      <p style={{ marginTop: '1rem', opacity: 0.6, fontSize: '0.8rem', color: 'var(--text-primary)' }}>Opening your future...</p>
    </div>
  );
}

function AIChatView({ setView, examData, subjects }) {
  const [messages, setMessages] = useState([
    { text: "PLANNER AI CORE INITIALIZED. STUDY LINK ESTABLISHED. HOW MAY I ASSIST YOUR SESSION?", isUser: false }
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const [inputText, setInputText] = useState("");
  const [isNoteMode, setIsNoteMode] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const scrollRef = useRef(null);
  
  const hardcodedKey = "AIzaSyCD8qQ_H8GEVBSvjxEQahf656Me71hQyPg";
  const storedKey = localStorage.getItem('geminiKey');
  const hasKey = (storedKey && storedKey !== "PASTE_GEMINI_API_KEY_HERE") || !!hardcodedKey;

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  };

  const recognitionRef = useRef(null);

  const handleMicClick = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert("PLANNER AI AUDIO SENSORS OFFLINE (Browser doesn't support speech recognition)");
      return;
    }
    
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }
    
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-IN'; // Support Indian English/Hinglish better
    
    const currentInputSnapshot = inputText;
    
    recognition.onstart = () => setIsListening(true);
    
    recognition.onresult = (event) => {
      let fullTranscript = '';

      // Loop from 0 to capture the entire session's transcript every time it updates
      for (let i = 0; i < event.results.length; ++i) {
        fullTranscript += event.results[i][0].transcript;
      }
      
      const newText = currentInputSnapshot 
         ? `${currentInputSnapshot} ${fullTranscript}` 
         : fullTranscript;
         
      setInputText(newText);
    };
    
    recognition.onerror = (event) => {
      console.error("Speech recognition error:", event.error);
      setIsListening(false);
      
      if (event.error === 'not-allowed') {
        alert("PLANNER AI Error: Microphone permission denied. Please allow microphone access in your browser settings.");
      } else if (event.error === 'network') {
        alert("PLANNER AI Error: Speech recognition requires an internet connection.");
      } else if (event.error !== 'no-speech') {
        // We ignore 'no-speech' because it just means the user was quiet for a few seconds.
        // Alerting on it is too annoying.
        console.warn("PLANNER AI Audio info: " + event.error);
      }
    };
    
    recognition.onend = () => setIsListening(false);
    
    try {
      recognition.start();
    } catch (e) {
      console.warn("Recognition already started");
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSend = async () => {
    if (!inputText.trim()) return;
    
    if (!hasKey) {
      setMessages(prev => [...prev, { text: "⚠️ PLANNER AI LINK FAILED: Gemini API Key not found. Please go to 'Exams & Syllabus' settings.", isUser: false }]);
      return;
    }

    const userMsg = inputText.trim();
    setInputText("");
    setMessages(prev => [...prev, { text: userMsg, isUser: true }]);
    setIsTyping(true);

    try {
      // If note mode is on, prepend a specialized instruction
      const finalPrompt = isNoteMode 
        ? `Generate exhaustive, highly structured study notes for the following topic: "${userMsg}". Use bullet points, bold key terms, and sections like Definition, Key Concepts, and Summary.`
        : userMsg;

      const response = await geminiService.sendMessage(finalPrompt);
      setMessages(prev => [...prev, { text: response, isUser: false }]);
    } catch (error) {
      setMessages(prev => [...prev, { text: error.message, isUser: false }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleQuickTopic = (topic) => {
    setIsNoteMode(true); // Ensure note generation prompt is applied visually
    const userMsg = topic;
    setMessages(prev => [...prev, { text: `[AUTO-TOPIC]: ${userMsg}`, isUser: true }]);
    setIsTyping(true);

    const finalPrompt = `Generate exhaustive, highly structured study notes for the following topic: "${userMsg}". Use bullet points, bold key terms, and sections like Definition, Key Concepts, and Summary.`;

    geminiService.sendMessage(finalPrompt).then(res => {
      setMessages(prev => [...prev, { text: res, isUser: false }]);
      setIsTyping(false);
    }).catch(err => {
      setMessages(prev => [...prev, { text: err.message, isUser: false }]);
      setIsTyping(false);
    });
  };

  const syllabusTopics = (examData?.syllabusDetails || '')
    .split(/[\n,]/)
    .map(t => t.trim())
    .filter(t => t.length > 2);
  const subjectTopics = (subjects || []).map(s => s.name);
  const allTopics = Array.from(new Set([...subjectTopics, ...syllabusTopics]));

  return (
    <div className="ai-chat-container animate-fade-in">
      <div className="chat-header">
        <button onClick={() => setView('home')} style={{ color: 'var(--primary-light)', background: 'transparent', border: 'none', cursor: 'pointer' }}>
          <ArrowLeft size={24} />
        </button>
        <div className="flex-col">
          <div className="flex-row align-center gap-2">
            <div className={`pulse-ring ${hasKey ? 'active' : ''}`} style={{ width: '10px', height: '10px', background: hasKey ? '#00e5ff' : '#ff4444' }}></div>
            <h2 style={{ margin: 0, fontSize: '1.4rem', letterSpacing: '3px', fontWeight: 800, color: '#fff', textShadow: '0 0 10px var(--primary)' }}>PLANNER AI</h2>
          </div>
          <span style={{ fontSize: '0.6rem', letterSpacing: '2px', color: 'var(--primary)', fontWeight: 'bold', opacity: 0.8 }}>STUDY CORE ACTIVE</span>
        </div>
        
        <button 
          onClick={() => setIsNoteMode(!isNoteMode)}
          style={{ 
            marginLeft: 'auto',
            background: isNoteMode ? 'var(--primary)' : 'rgba(255,255,255,0.05)',
            border: `1px solid ${isNoteMode ? 'white' : 'var(--primary)'}`,
            color: isNoteMode ? 'black' : 'white',
            padding: '4px 10px',
            borderRadius: '6px',
            fontSize: '0.7rem',
            fontWeight: 'bold',
            transition: 'all 0.3s ease'
          }}
        >
          {isNoteMode ? '📓 NOTE MODE' : '💬 CHAT MODE'}
        </button>
      </div>

      <div className="quick-topics-row" style={{ 
        display: 'flex', gap: '8px', overflowX: 'auto', padding: '10px 15px', 
        background: 'rgba(0,0,0,0.2)', borderTop: '1px solid rgba(0,229,255,0.1)' 
      }}>
        <div style={{ fontSize: '0.7rem', color: 'var(--primary)', fontWeight: 'bold', alignSelf: 'center', marginRight: '5px', whiteSpace: 'nowrap' }}>AUTO-NOTES:</div>
        {allTopics.map((topic, i) => (
          <button 
            key={i} 
            className="chip-btn hover-scale"
            style={{ 
              whiteSpace: 'nowrap', padding: '5px 12px', background: 'rgba(0,229,255,0.1)', 
              border: '1px solid var(--primary)', borderRadius: '15px', color: '#fff', fontSize: '0.8rem', flexShrink: 0, cursor: 'pointer' 
            }}
            onClick={() => handleQuickTopic(topic)}
            disabled={!hasKey || isTyping}
          >
            {topic}
          </button>
        ))}
        {allTopics.length === 0 && <span style={{fontSize: '0.7rem', color: 'gray', fontStyle: 'italic', alignSelf: 'center'}}>Add subjects/topics in Syllabus settings...</span>}
      </div>

      <div className="chat-messages" ref={scrollRef}>
        {messages.map((msg, idx) => (
          <div key={idx} className={`message-bubble ${msg.isUser ? 'message-user' : 'message-ai'}`}>
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.text}</ReactMarkdown>
          </div>
        ))}
        {isTyping && (
          <div className="typing-indicator" style={{ marginLeft: '1.5rem', marginBottom: '1.5rem' }}>
            <div className="typing-dot"></div>
            <div className="typing-dot"></div>
            <div className="typing-dot"></div>
          </div>
        )}
      </div>

      <div className="chat-input-area" style={{ background: 'rgba(15, 23, 42, 0.95)', borderTop: '1px solid rgba(0,229,255,0.2)' }}>
        <input 
          type="text" 
          className="chat-input" 
          placeholder={isNoteMode ? "ENTER TOPIC FOR NOTE GENERATION..." : "TRANSMIT MESSAGE TO PLANNER AI..."}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSend()}
          disabled={!hasKey}
        />
        <button 
          className="chat-send-btn hover-scale" 
          onClick={handleMicClick} 
          disabled={!hasKey}
          style={{ 
            background: isListening ? '#ff4444' : 'rgba(0,229,255,0.1)', 
            marginRight: '8px', 
            borderRadius: '50%',
            transition: 'background 0.3s'
          }}
          title="Voice Command"
        >
          <Mic size={22} color={isListening ? '#fff' : 'var(--primary)'} className={isListening ? 'pulse' : ''} />
        </button>
        <button className="chat-send-btn hover-scale" onClick={handleSend} disabled={!hasKey || !inputText.trim()}>
          <Zap size={24} fill="currentColor" />
        </button>
      </div>
    </div>
  );
}

