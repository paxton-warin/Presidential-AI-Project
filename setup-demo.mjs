import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, "data", "cancercare.db");
const db = new Database(dbPath);

// Demo user credentials
const DEMO_EMAIL = "sarah.demo@example.com";
const DEMO_PASSWORD = "demo123";
const DEMO_USER_ID = uuidv4();

// Check if demo user already exists
const existingUser = db.prepare("SELECT id FROM users WHERE email = ?").get(DEMO_EMAIL);

if (existingUser) {
  console.log("🔄 Demo user already exists, removing old demo data...");
  db.prepare("DELETE FROM voice_journals WHERE userId = ?").run(existingUser.id);
  db.prepare("DELETE FROM symptom_logs WHERE userId = ?").run(existingUser.id);
  db.prepare("DELETE FROM appointments WHERE userId = ?").run(existingUser.id);
  db.prepare("DELETE FROM users WHERE id = ?").run(existingUser.id);
  console.log("✅ Old demo user data cleared");
}

console.log("\n📝 Creating demo user...");

// Hash password
const hashedPassword = await bcrypt.hash(DEMO_PASSWORD, 10);

// Create demo user with full profile
const ratings = {
  waitTime: 4,
  communication: 5,
  emotionalSupport: 5,
  knowledgeable: 4,
  insuranceNetwork: 3,
  personalConnection: 5,
  experience: 4,
  location: 3
};

db.prepare(`
  INSERT INTO users (
    id, email, password, name, age, location, address, city, state, zipCode,
    latitude, longitude, insurance, insurancePlans, cancerType, stage,
    previousTreatments, doctorStyles, ratings, hasCompletedOnboarding,
    selectedDoctorId, customDoctorContacts, financialAidProfile, supportGroupProfile
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(
  DEMO_USER_ID,
  DEMO_EMAIL,
  hashedPassword,
  "Sarah Mitchell",
  "42",
  "Baltimore, MD 21201",
  "1234 Oak Street",
  "Baltimore",
  "MD",
  "21201",
  39.2904,
  -76.6122,
  "blue-cross",
  JSON.stringify(["PPO"]),
  "breast",
  "2",
  "Lumpectomy (2024), Currently on Tamoxifen",
  JSON.stringify([]),
  JSON.stringify(ratings),
  1,
  "doc-1", // Dr. Sarah Chen
  JSON.stringify({}),
  JSON.stringify({
    annualIncome: "50000-75000",
    householdSize: 3,
    employmentStatus: "employed-part-time",
    needsMedicationAssistance: true,
    needsTravelAssistance: false
  }),
  JSON.stringify({
    emotionalSupport: 5,
    practicalAdvice: 4,
    peerConnection: 5,
    professionalModeration: 3,
    prefersOnline: false,
    needsCaregiverSupport: false
  })
);

console.log("✅ Demo user created");

// Create symptom logs over the past 30 days - with concerning trends for demo
console.log("\n📊 Creating symptom logs with concerning patterns...");

const moods = ["Okay", "Stressed", "Sad", "Anxious"];
const today = new Date();

for (let i = 30; i >= 0; i--) {
  // Skip some random days to make it realistic (but not many - consistent tracking)
  if (Math.random() > 0.85 && i > 0) continue;
  
  const date = new Date(today);
  date.setDate(date.getDate() - i);
  const dateISO = date.toISOString().split("T")[0];
  
  // Create CONCERNING trending values - pain increasing, energy decreasing over time
  // Pain starts low (~3) and trends upward to 7-8 recently
  const basePain = 3 + (30 - i) * 0.15 + Math.sin(i / 3) * 1.5;
  // Energy starts higher (~7) and trends down to 3-4 recently  
  const baseEnergy = 7 - (30 - i) * 0.12 - Math.sin(i / 4) * 1;
  // Sleep deteriorating - starts at 7hrs, now down to 4-5hrs
  const baseSleep = 7 - (30 - i) * 0.08;
  
  const log = {
    id: uuidv4(),
    userId: DEMO_USER_ID,
    dateISO,
    exerciseMin: Math.max(0, Math.floor(40 - (30 - i) * 0.8 + Math.random() * 15)), // Less exercise over time
    sleepHrs: parseFloat(Math.max(3.5, baseSleep + Math.random() * 1 - 0.5).toFixed(1)),
    dietQuality: Math.max(2, Math.floor(7 - (30 - i) * 0.1 + Math.random() * 2)),
    waterGlasses: Math.floor(3 + Math.random() * 4),
    energy: Math.min(10, Math.max(1, Math.floor(baseEnergy + Math.random() * 1.5))),
    pain: Math.min(10, Math.max(1, Math.floor(basePain + Math.random() * 1.5))),
    mood: i > 20 ? (Math.random() > 0.5 ? "Okay" : "Happy") : moods[Math.floor(Math.random() * moods.length)],
    temperatureF: parseFloat((98.0 + Math.random() * 1.5 + (i < 7 ? 0.5 : 0)).toFixed(1)), // Slight fever recently
    weightLbs: parseFloat((148 - (30 - i) * 0.15 + Math.random() * 2).toFixed(1)), // Weight loss trend
    notes: getConcerningNote(i)
  };
  
  db.prepare(`
    INSERT INTO symptom_logs (
      id, userId, dateISO, exerciseMin, sleepHrs, dietQuality, waterGlasses,
      energy, pain, mood, temperatureF, weightLbs, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    log.id, log.userId, log.dateISO, log.exerciseMin, log.sleepHrs,
    log.dietQuality, log.waterGlasses, log.energy, log.pain, log.mood,
    log.temperatureF, log.weightLbs, log.notes
  );
}

function getConcerningNote(daysAgo) {
  // Recent notes (last 10 days) - more concerning
  if (daysAgo < 10) {
    const recentNotes = [
      "Missed morning Tamoxifen dose - nausea too severe",
      "New tingling sensation in fingers started today",
      "Severe fatigue, couldn't get out of bed until noon",
      "Forgot to take evening medication - was too exhausted",
      "Woke up with intense joint pain, different from usual",
      "Nausea much worse after taking new supplement",
      "Missed dose again - vomiting this morning",
      "New symptom: blurred vision for about an hour",
      "Extreme fatigue, had to cancel plans",
      "Pain radiating to new areas - concerned"
    ];
    return recentNotes[Math.floor(Math.random() * recentNotes.length)];
  }
  // Middle period notes
  if (daysAgo < 20) {
    const middleNotes = [
      "Starting to feel more fatigued than usual",
      "Some nausea after medication but manageable",
      "Energy lower than last week",
      "Slight increase in pain today",
      "Having trouble sleeping through the night",
      "Appetite not as good as before",
      "Took medication but felt dizzy after",
      ""
    ];
    return middleNotes[Math.floor(Math.random() * middleNotes.length)];
  }
  // Earlier notes - more positive baseline
  const earlyNotes = [
    "Feeling good today, went for a walk",
    "Good energy, did some light yoga",
    "Slept well, feeling refreshed",
    "Medication routine going smoothly",
    "Feeling hopeful today",
    "Good appetite, ate well",
    ""
  ];
  return earlyNotes[Math.floor(Math.random() * earlyNotes.length)];
}

console.log("✅ Symptom logs created");

// Create voice journal entries
console.log("\n🎤 Creating voice journal entries...");

const voiceJournalEntries = [
  {
    daysAgo: 1,
    responses: [
      {
        promptId: 0,
        question: "How are you feeling physically today?",
        category: "physical",
        response: "I'm really struggling today. The pain is much worse - I'd say 8 out of 10. It's moved from just my chest to my whole right side now. I couldn't even take my morning walk. The fatigue is overwhelming, I've been in bed most of the day."
      },
      {
        promptId: 1,
        question: "How is your emotional state right now?",
        category: "emotional",
        response: "I'm scared honestly. The pain getting worse is really worrying me. I keep wondering if something is wrong. I've been crying on and off. My anxiety is through the roof."
      },
      {
        promptId: 2,
        question: "How did you sleep last night?",
        category: "sleep",
        response: "Terrible. Maybe 3 hours total. The pain kept waking me up and I couldn't get comfortable. I've been so exhausted but still can't sleep."
      },
      {
        promptId: 4,
        question: "Is there anything else you'd like to share with your care team?",
        category: "other",
        response: "I missed my Tamoxifen dose yesterday and today because of severe nausea. Also the tingling in my fingers has gotten much worse - now it's in both hands. And I noticed some blurred vision this morning that lasted about an hour. Is this normal?"
      }
    ],
    mood: "Anxious",
    painLevel: 8,
    energyLevel: 2,
    sleepQuality: "Poor"
  },
  {
    daysAgo: 4,
    responses: [
      {
        promptId: 0,
        question: "How are you feeling physically today?",
        category: "physical",
        response: "Pain has increased again to about 7 out of 10. It's becoming harder to ignore. The new joint pain that started after I began the Tamoxifen seems to be getting worse each day. I also noticed some new swelling in my ankles."
      },
      {
        promptId: 1,
        question: "How is your emotional state right now?",
        category: "emotional",
        response: "Feeling very down and frustrated. I was doing better a few weeks ago and now everything seems to be going backwards. I had to cancel lunch with my friend because I just didn't have the energy."
      },
      {
        promptId: 3,
        question: "How is your appetite and eating been today?",
        category: "nutrition",
        response: "Very poor appetite. The nausea is constant now and I'm only managing to eat crackers and some broth. I've lost about 5 pounds in the last two weeks. Even water is making me feel sick."
      }
    ],
    mood: "Sad",
    painLevel: 7,
    energyLevel: 3,
    sleepQuality: "Poor"
  },
  {
    daysAgo: 10,
    responses: [
      {
        promptId: 0,
        question: "How are you feeling physically today?",
        category: "physical",
        response: "The pain is creeping up, about a 5 today compared to 3 last week. I'm noticing some new symptoms too - there's this tingling sensation in my fingertips that started a few days ago. Energy is down to maybe 4 out of 10."
      },
      {
        promptId: 1,
        question: "How is your emotional state right now?",
        category: "emotional",
        response: "Worried about these new symptoms. The tingling came out of nowhere and it's making me anxious. I'm trying to stay positive but it's getting harder when I feel like things are getting worse instead of better."
      },
      {
        promptId: 2,
        question: "How did you sleep last night?",
        category: "sleep",
        response: "Sleep is getting worse. Only about 5 hours and I woke up multiple times. The hot flashes are intense and the joint pain makes it hard to find a comfortable position."
      }
    ],
    mood: "Stressed",
    painLevel: 5,
    energyLevel: 4,
    sleepQuality: "Fair"
  },
  {
    daysAgo: 18,
    responses: [
      {
        promptId: 0,
        question: "How are you feeling physically today?",
        category: "physical",
        response: "Starting to notice some changes. Pain is around 3-4 today, up from the usual 2. Energy isn't as good as last week. Started feeling some mild nausea in the mornings."
      },
      {
        promptId: 1,
        question: "How is your emotional state right now?",
        category: "emotional",
        response: "A little concerned about the uptick in symptoms but trying not to overthink it. Still managing to do my daily activities. Feeling okay overall but watchful."
      },
      {
        promptId: 4,
        question: "Is there anything else you'd like to share with your care team?",
        category: "other",
        response: "Just started a new vitamin supplement my sister recommended. Also the pharmacy gave me a different generic of Tamoxifen this month - not sure if that matters but wanted to mention it."
      }
    ],
    mood: "Okay",
    painLevel: 4,
    energyLevel: 5,
    sleepQuality: "Fair"
  },
  {
    daysAgo: 25,
    responses: [
      {
        promptId: 0,
        question: "How are you feeling physically today?",
        category: "physical",
        response: "Feeling pretty good today! Pain is minimal, maybe a 2. Good energy, went for my morning walk and even did some light gardening. The Tamoxifen side effects seem manageable."
      },
      {
        promptId: 1,
        question: "How is your emotional state right now?",
        category: "emotional",
        response: "In good spirits today. Had a lovely video call with my daughter and grandkids. Feeling hopeful about my progress and grateful for my support system."
      },
      {
        promptId: 2,
        question: "How did you sleep last night?",
        category: "sleep",
        response: "Great sleep, got a solid 7 hours. Only woke up once for the bathroom. Feeling rested and ready for the day."
      }
    ],
    mood: "Happy",
    painLevel: 2,
    energyLevel: 7,
    sleepQuality: "Good"
  }
];

for (const entry of voiceJournalEntries) {
  const date = new Date(today);
  date.setDate(date.getDate() - entry.daysAgo);
  const dateISO = date.toISOString().split("T")[0];
  
  const fullTranscript = entry.responses
    .map(r => `Q: ${r.question}\nA: ${r.response}`)
    .join("\n\n");
  
  const extractedData = {
    detectedMood: entry.mood,
    painLevel: entry.painLevel,
    energyLevel: entry.energyLevel,
    sleepQuality: entry.sleepQuality,
    symptoms: [],
    concerns: []
  };
  
  // Extract symptoms from responses
  const fullText = entry.responses.map(r => r.response.toLowerCase()).join(" ");
  if (fullText.includes("nausea")) extractedData.symptoms.push("nausea");
  if (fullText.includes("fatigue")) extractedData.symptoms.push("fatigue");
  if (fullText.includes("pain")) extractedData.symptoms.push("pain");
  if (fullText.includes("tingling")) extractedData.symptoms.push("tingling");
  if (fullText.includes("swelling")) extractedData.symptoms.push("swelling");
  if (fullText.includes("headache")) extractedData.symptoms.push("headache");
  
  db.prepare(`
    INSERT INTO voice_journals (
      id, userId, dateISO, responses, fullTranscript, extractedData,
      mood, painLevel, energyLevel, sleepQuality
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    uuidv4(),
    DEMO_USER_ID,
    dateISO,
    JSON.stringify(entry.responses),
    fullTranscript,
    JSON.stringify(extractedData),
    entry.mood,
    entry.painLevel,
    entry.energyLevel,
    entry.sleepQuality
  );
}

console.log("✅ Voice journal entries created");

// Summary
console.log("\n" + "=".repeat(50));
console.log("🎉 DEMO USER SETUP COMPLETE!");
console.log("=".repeat(50));
console.log("\n📧 Email:    " + DEMO_EMAIL);
console.log("🔑 Password: " + DEMO_PASSWORD);
console.log("\n📊 Data created:");
console.log("   • 1 user profile (Sarah Mitchell, Stage II Breast Cancer)");
console.log("   • ~20 symptom logs over 30 days");
console.log("   • 4 voice journal entries");
console.log("\n✨ You can now log in and explore the app with realistic data!");
console.log("=".repeat(50) + "\n");

db.close();
