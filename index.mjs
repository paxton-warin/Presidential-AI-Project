import { createServer, preview } from "vite";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
import Database from "better-sqlite3";
import fs from "node:fs";
import dotenv from "dotenv";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, ".env") });

const dbPath = path.join(__dirname, "data", "cancercare.db");
const db = new Database(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    name TEXT,
    age TEXT,
    location TEXT,
    address TEXT,
    city TEXT,
    state TEXT,
    zipCode TEXT,
    latitude REAL,
    longitude REAL,
    insurance TEXT,
    insurancePlan TEXT,
    cancerType TEXT,
    stage TEXT,
    previousTreatments TEXT,
    doctorStyles TEXT,
    ratings TEXT,
    hasCompletedOnboarding INTEGER DEFAULT 0,
    selectedDoctorId TEXT,
    customDoctorContact TEXT,
    financialAidProfile TEXT,
    supportGroupProfile TEXT,
    selectedSupportGroupId TEXT,
    selectedFinancialAidOption TEXT,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS geocode_cache (
    query TEXT PRIMARY KEY,
    latitude REAL,
    longitude REAL,
    formattedAddress TEXT,
    city TEXT,
    state TEXT,
    zipCode TEXT,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS route_cache (
    cacheKey TEXT PRIMARY KEY,
    distanceMiles REAL,
    durationMinutes REAL,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS symptom_logs (
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL,
    dateISO TEXT NOT NULL,
    exerciseMin INTEGER,
    sleepHrs REAL,
    dietQuality INTEGER,
    waterGlasses INTEGER,
    energy INTEGER,
    pain INTEGER,
    mood TEXT,
    temperatureF REAL,
    weightLbs REAL,
    notes TEXT,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS appointments (
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL,
    doctorId TEXT NOT NULL,
    doctorName TEXT,
    title TEXT,
    dateTime TEXT,
    status TEXT DEFAULT 'scheduled',
    notes TEXT,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS voice_journals (
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL,
    dateISO TEXT NOT NULL,
    responses TEXT,
    fullTranscript TEXT,
    extractedData TEXT,
    mood TEXT,
    painLevel INTEGER,
    energyLevel INTEGER,
    sleepQuality TEXT,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_symptom_logs_user ON symptom_logs(userId);
  CREATE INDEX IF NOT EXISTS idx_symptom_logs_date ON symptom_logs(dateISO);
  CREATE INDEX IF NOT EXISTS idx_appointments_user ON appointments(userId);
  CREATE INDEX IF NOT EXISTS idx_voice_journals_user ON voice_journals(userId);
  CREATE INDEX IF NOT EXISTS idx_voice_journals_date ON voice_journals(dateISO);
`);

try {
  const columnExists = db.prepare(`SELECT customDoctorContacts FROM users LIMIT 1`).get();
} catch (e) {
  db.exec(`ALTER TABLE users ADD COLUMN customDoctorContacts TEXT`);
  console.log("Added customDoctorContacts column to users table");
}

const columnsToAdd = [
  { table: "users", column: "address", type: "TEXT" },
  { table: "users", column: "city", type: "TEXT" },
  { table: "users", column: "state", type: "TEXT" },
  { table: "users", column: "latitude", type: "REAL" },
  { table: "users", column: "longitude", type: "REAL" },
  { table: "users", column: "insurancePlans", type: "TEXT" },
];

for (const { table, column, type } of columnsToAdd) {
  try {
    const tableInfo = db.prepare(`PRAGMA table_info(${table})`).all();
    const columnExists = tableInfo.some(col => col.name === column);
    if (!columnExists) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
      console.log(`Added column ${column} to ${table}`);
    }
  } catch (e) {
    console.log(`Column ${column} might already exist in ${table}`);
  }
}

const doctorsData = JSON.parse(fs.readFileSync(path.join(__dirname, "data", "doctors.json"), "utf-8"));
const supportGroupsData = JSON.parse(fs.readFileSync(path.join(__dirname, "data", "support_groups.json"), "utf-8"));

const GEOAPIFY_KEY = process.env.VITE_GEOAPIFY_KEY || "";

function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 3958.8;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

async function geocodeLocation(query) {
  if (!query) return null;
  
  const cached = db.prepare("SELECT * FROM geocode_cache WHERE query = ?").get(query);
  if (cached) {
    return {
      latitude: cached.latitude,
      longitude: cached.longitude,
      formattedAddress: cached.formattedAddress,
      city: cached.city,
      state: cached.state,
      zipCode: cached.zipCode
    };
  }
  
  if (!GEOAPIFY_KEY) {
    return null;
  }
  
  try {
    const url = `https://api.geoapify.com/v1/geocode/search?text=${encodeURIComponent(query)}&filter=countrycode:us&limit=1&apiKey=${GEOAPIFY_KEY}`;
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.features && data.features.length > 0) {
      const feature = data.features[0];
      const props = feature.properties;
      const result = {
        latitude: props.lat,
        longitude: props.lon,
        formattedAddress: props.formatted || "",
        city: props.city || props.county || "",
        state: props.state || "",
        zipCode: props.postcode || ""
      };
      
      db.prepare(`
        INSERT OR REPLACE INTO geocode_cache (query, latitude, longitude, formattedAddress, city, state, zipCode)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(query, result.latitude, result.longitude, result.formattedAddress, result.city, result.state, result.zipCode);
      
      return result;
    }
  } catch (error) {
    console.error("Geocoding error:", error);
  }
  
  return null;
}

async function getCoordinates(item) {
  if (item.latitude && item.longitude) {
    return { lat: item.latitude, lon: item.longitude };
  }
  
  let query = "";
  if (item.address && item.city && item.state) {
    query = `${item.address}, ${item.city}, ${item.state} ${item.zipCode || ""}`.trim();
  } else if (item.location && item.location.length > 5) {
    query = item.location;
  } else if (item.zipCode) {
    query = item.zipCode;
  }
  
  if (!query) return null;
  
  const geo = await geocodeLocation(query);
  if (geo) {
    return { lat: geo.latitude, lon: geo.longitude };
  }
  
  return null;
}

async function getRoutingDistance(lat1, lon1, lat2, lon2) {
  const cacheKey = `${lat1.toFixed(4)},${lon1.toFixed(4)}|${lat2.toFixed(4)},${lon2.toFixed(4)}`;
  
  const cached = db.prepare("SELECT * FROM route_cache WHERE cacheKey = ?").get(cacheKey);
  if (cached) {
    return { distanceMiles: cached.distanceMiles, durationMinutes: cached.durationMinutes };
  }
  
  if (!GEOAPIFY_KEY) {
    const fallbackDistance = haversineDistance(lat1, lon1, lat2, lon2) * 1.3;
    return { distanceMiles: fallbackDistance, durationMinutes: null };
  }
  
  try {
    const url = `https://api.geoapify.com/v1/routing?waypoints=${lat1},${lon1}|${lat2},${lon2}&mode=drive&type=short&apiKey=${GEOAPIFY_KEY}`;
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.features && data.features.length > 0) {
      const props = data.features[0].properties;
      const distanceMeters = props.distance;
      const durationSeconds = props.time;
      const distanceMiles = distanceMeters / 1609.344;
      const durationMinutes = durationSeconds / 60;
      
      db.prepare(`
        INSERT OR REPLACE INTO route_cache (cacheKey, distanceMiles, durationMinutes)
        VALUES (?, ?, ?)
      `).run(cacheKey, distanceMiles, durationMinutes);
      
      return { distanceMiles, durationMinutes };
    }
  } catch (error) {
    console.error("Routing API error:", error);
  }
  
  const fallbackDistance = haversineDistance(lat1, lon1, lat2, lon2) * 1.3;
  return { distanceMiles: fallbackDistance, durationMinutes: null };
}

async function calculateDistance(item1, item2) {
  const coords1 = await getCoordinates(item1);
  const coords2 = await getCoordinates(item2);
  
  if (!coords1 || !coords2) {
    return { distance: 9999, geocodeError: !coords1 ? "origin" : "destination" };
  }
  
  const routeResult = await getRoutingDistance(coords1.lat, coords1.lon, coords2.lat, coords2.lon);
  return { distance: Math.round(routeResult.distanceMiles), geocodeError: null };
}

async function calculateDoctorMatches(patientData, doctors) {
  const patientLocation = {
    address: patientData.address || "",
    city: patientData.city || "",
    state: patientData.state || "",
    zipCode: patientData.zipCode || patientData.location?.match(/\d{5}/)?.[0] || "",
    location: patientData.location || "",
    latitude: patientData.latitude,
    longitude: patientData.longitude
  };
  
  const rawDistances = {};
  const geocodeErrors = {};
  
  await Promise.all(doctors.map(async (doctor) => {
    const result = await calculateDistance(patientLocation, doctor);
    rawDistances[doctor.id] = result.distance;
    if (result.geocodeError) {
      geocodeErrors[doctor.id] = result.geocodeError;
    }
  }));

  // Patient's preference weights (1-5 scale)
  const ratings = patientData.ratings || {
    waitTime: 3,
    communication: 3,
    emotionalSupport: 3,
    knowledgeable: 3,
    insuranceNetwork: 3,
    personalConnection: 3,
    experience: 3,
    location: 3
  };

  // Normalize weights to importance multipliers (squared for stronger effect)
  const waitTimeWeight = Math.pow(ratings.waitTime || 3, 1.5);
  const communicationWeight = Math.pow(ratings.communication || 3, 1.5);
  const emotionalSupportWeight = Math.pow(ratings.emotionalSupport || 3, 1.5);
  const knowledgeableWeight = Math.pow(ratings.knowledgeable || 3, 1.5);
  const insuranceNetworkWeight = Math.pow(ratings.insuranceNetwork || 3, 1.5);
  const personalConnectionWeight = Math.pow(ratings.personalConnection || 3, 1.5);
  const experienceWeight = Math.pow(ratings.experience || 3, 1.5);
  const locationWeight = Math.pow(ratings.location || 3, 1.5);

  const patientCancerType = patientData.cancerType || "";
  const patientInsurance = patientData.insurance || "";
  const patientPlans = patientData.insurancePlans || [];

  const insuranceMapping = {
    "blue-cross": ["Blue Cross Blue Shield", "CareFirst BlueCross BlueShield", "Blue Cross Blue Shield of Michigan", "Blue Cross Blue Shield of Massachusetts", "Excellus BlueCross BlueShield"],
    "united": ["United Healthcare"],
    "aetna": ["Aetna"],
    "cigna": ["Cigna"],
    "humana": ["Humana"],
    "medicare": ["CMS Medicare", "Medicare"],
    "medicaid": ["Medicaid", "MD State Medicaid"]
  };

  // Calculate raw scores for all doctors first
  const doctorRawScores = doctors.map(doctor => {
    const scores = doctor.scores || {
      waitTime: 0.5,
      communication: 0.5,
      emotionalSupport: 0.5,
      knowledgeable: 0.5,
      personalConnection: 0.5,
      experience: 0.5
    };

    // Check insurance match
    let matchInsurance = false;
    if (doctor.insurance && doctor.insurance.plans) {
      const mappedInsurers = insuranceMapping[patientInsurance] || [patientInsurance];
      for (const insurer of mappedInsurers) {
        if (doctor.insurance.plans[insurer]) {
          if (patientPlans.length > 0) {
            const doctorPlans = doctor.insurance.plans[insurer];
            const hasMatchingPlan = patientPlans.some(plan => 
              doctorPlans.includes(plan) || 
              doctorPlans.includes(plan.toUpperCase()) ||
              doctorPlans.map(p => p.toLowerCase()).includes(plan.toLowerCase())
            );
            if (hasMatchingPlan) {
              matchInsurance = true;
              break;
            }
          } else {
            matchInsurance = true;
            break;
          }
        }
      }
    }

    const hasSpecialtyMatch = doctor.cancerSpecialties && doctor.cancerSpecialties.includes(patientCancerType);
    const distanceMiles = rawDistances[doctor.id] || 9999;

    // ============ IMPROVED SCORING ALGORITHM ============
    // Each component contributes to a weighted score
    // Raw scores range from 0-100 for each attribute
    
    // 1. WAIT TIME - Use actual score variance (0.2 to 0.95 in data)
    const waitTimeScore = scores.waitTime * 100;
    
    // 2. COMMUNICATION - Varies from ~0.24 to 0.92 in data
    const communicationScore = scores.communication * 100;
    
    // 3. EMOTIONAL SUPPORT - Varies from ~0.27 to 0.92 in data
    const emotionalSupportScore = scores.emotionalSupport * 100;
    
    // 4. KNOWLEDGEABLE - Varies from ~0.4 to 0.84 in data
    const knowledgeScore = scores.knowledgeable * 100;
    
    // 5. PERSONAL CONNECTION - Varies from ~0.28 to 0.87 in data
    const personalConnectionScore = scores.personalConnection * 100;
    
    // 6. EXPERIENCE - Combine years + patient count + experience score
    // Years: 8-25 in data, patient count: 600-1400
    const yearsExp = doctor.yearsExperience || 5;
    const patientCount = doctor.patientCount || 500;
    const yearsNormalized = Math.min((yearsExp - 5) / 20 * 100, 100); // 5-25 years range
    const patientsNormalized = Math.min((patientCount - 500) / 1000 * 100, 100); // 500-1500 range
    const experienceScore = (yearsNormalized * 0.4 + patientsNormalized * 0.3 + scores.experience * 100 * 0.3);
    
    // 7. LOCATION - Steep dropoff with distance
    let locationScore;
    if (distanceMiles <= 5) locationScore = 100;
    else if (distanceMiles <= 10) locationScore = 90;
    else if (distanceMiles <= 15) locationScore = 80;
    else if (distanceMiles <= 25) locationScore = 65;
    else if (distanceMiles <= 40) locationScore = 45;
    else if (distanceMiles <= 60) locationScore = 30;
    else locationScore = 15;
    
    // 8. INSURANCE - Binary but important
    const insuranceScore = matchInsurance ? 100 : 0;

    // Calculate total weight
    const totalWeight = waitTimeWeight + communicationWeight + emotionalSupportWeight + 
                        knowledgeableWeight + insuranceNetworkWeight + personalConnectionWeight + 
                        experienceWeight + locationWeight;

    // Calculate weighted base score (0-100)
    let baseScore = (
      (waitTimeWeight / totalWeight) * waitTimeScore +
      (communicationWeight / totalWeight) * communicationScore +
      (emotionalSupportWeight / totalWeight) * emotionalSupportScore +
      (knowledgeableWeight / totalWeight) * knowledgeScore +
      (insuranceNetworkWeight / totalWeight) * insuranceScore +
      (personalConnectionWeight / totalWeight) * personalConnectionScore +
      (experienceWeight / totalWeight) * experienceScore +
      (locationWeight / totalWeight) * locationScore
    );

    // ============ BONUS SYSTEM ============
    // These bonuses create differentiation between similar doctors
    
    // Specialty match - HUGE bonus (25 points - this is the main differentiator)
    const specialtyBonus = hasSpecialtyMatch ? 25 : 0;
    
    // Rating bonus (4.5-4.9 range gives 0-8 points)
    const ratingBonus = Math.max(0, ((doctor.rating || 4.0) - 4.5) * 20);
    
    // Awards bonus (0-8 points)
    const awardsBonus = doctor.awards ? Math.min(doctor.awards.length * 3, 8) : 0;
    
    // Clinical trials bonus (5+ trials gives up to 5 points)
    const trialsBonus = doctor.clinicalTrials ? Math.min((doctor.clinicalTrials - 4) * 1.5, 5) : 0;
    
    // Elite experience bonus (20+ years OR 1200+ patients)
    const eliteExpBonus = (yearsExp >= 20 ? 4 : 0) + (patientCount >= 1200 ? 3 : 0);

    // Calculate raw score (can exceed 100)
    const rawScore = baseScore + specialtyBonus + ratingBonus + awardsBonus + trialsBonus + eliteExpBonus;

    return {
      doctor,
      rawScore,
      baseScore,
      hasSpecialtyMatch,
      matchInsurance,
      distanceMiles,
      scores,
      waitTimeScore,
      communicationScore,
      emotionalSupportScore,
      knowledgeScore,
      personalConnectionScore,
      experienceScore,
      locationScore
    };
  });

  // Find min/max raw scores for normalization within distance brackets
  const allRawScores = doctorRawScores.map(d => d.rawScore);
  const maxRawScore = Math.max(...allRawScores);
  const minRawScore = Math.min(...allRawScores);
  const scoreRange = maxRawScore - minRawScore || 1;

  // Create final matches with normalized display scores
  const matches = doctorRawScores.map(({ 
    doctor, rawScore, hasSpecialtyMatch, matchInsurance, distanceMiles,
    waitTimeScore, communicationScore, emotionalSupportScore, 
    knowledgeScore, personalConnectionScore
  }) => {
    
    // Normalize to 0-100 relative to all doctors
    const normalizedRaw = ((rawScore - minRawScore) / scoreRange) * 100;
    
    // Apply display transformation
    // Bottom doctor gets ~78%, top doctor gets ~98%
    // This uses a curve that spreads the middle range more
    const displayMin = 78;
    const displayMax = 98;
    const displayRange = displayMax - displayMin;
    
    // Apply a slight curve to spread middle scores more
    const curvedScore = Math.pow(normalizedRaw / 100, 0.85) * 100;
    const displayScore = displayMin + (curvedScore / 100) * displayRange;
    
    // Round to whole number
    const normalizedScore = Math.round(displayScore);

    // Generate match reasons
    const matchReasons = [];
    
    if (hasSpecialtyMatch) {
      matchReasons.push(`Specializes in ${patientCancerType} cancer`);
    }
    
    if (matchInsurance) {
      matchReasons.push("In-network with your insurance");
    }
    
    if (distanceMiles <= 15) {
      matchReasons.push("Conveniently located nearby");
    } else if (distanceMiles <= 30) {
      matchReasons.push("Within reasonable distance");
    }
    
    if (waitTimeScore >= 85) {
      matchReasons.push("Short wait times");
    }
    
    if (communicationScore >= 80) {
      matchReasons.push("Excellent communicator");
    }
    
    if (emotionalSupportScore >= 75) {
      matchReasons.push("Compassionate care");
    }
    
    if (knowledgeScore >= 75) {
      matchReasons.push("Highly knowledgeable");
    }
    
    if (personalConnectionScore >= 70) {
      matchReasons.push("Great with patients");
    }
    
    if (doctor.yearsExperience >= 15) {
      matchReasons.push(`${doctor.yearsExperience} years of experience`);
    }
    if (doctor.patientCount >= 1000) {
      matchReasons.push(`Treated ${doctor.patientCount.toLocaleString()}+ patients`);
    }
    
    if (doctor.rating >= 4.8) {
      matchReasons.push("Exceptional patient reviews");
    }
    
    if (doctor.awards && doctor.awards.length >= 2) {
      matchReasons.push("Award-winning physician");
    }
    
    if (doctor.clinicalTrials >= 8) {
      matchReasons.push("Active in clinical research");
    }

    return {
      ...doctor,
      matchScore: normalizedScore,
      rawScore, // Keep for sorting
      matchReasons,
      matchInsurance,
      distanceMiles: distanceMiles < 9999 ? distanceMiles : null,
      geocodeError: geocodeErrors[doctor.id] || null,
      inNetwork: matchInsurance
    };
  });

  // Sort by distance brackets first, then by raw score within brackets
  matches.sort((a, b) => {
    const distA = a.distanceMiles ?? 9999;
    const distB = b.distanceMiles ?? 9999;
    
    // Group by distance brackets (20 mile increments)
    const bracketA = Math.floor(distA / 20);
    const bracketB = Math.floor(distB / 20);
    
    if (bracketA !== bracketB) {
      return bracketA - bracketB;
    }
    
    // Within same bracket, sort by raw score (higher is better)
    return b.rawScore - a.rawScore;
  });

  // Assign globally decreasing display scores
  // Start at 99% for the best match, go down to 35% for worst
  // This gives meaningful differentiation between doctors
  const totalDoctors = matches.length;
  const displayMax = 99;
  const displayMin = 35;
  const displayRange = displayMax - displayMin;
  
  // Calculate per-doctor decrement - spread evenly across all doctors
  const baseDecrement = displayRange / Math.max(totalDoctors - 1, 1);
  
  matches.forEach((match, index) => {
    // Linear decrease from top to bottom
    let score = displayMax - (index * baseDecrement);
    
    // Ensure we don't go below minimum
    score = Math.max(score, displayMin);
    
    // Round to whole number
    match.matchScore = Math.round(score);
  });

  // Ensure strictly decreasing scores (no ties)
  for (let i = 1; i < matches.length; i++) {
    if (matches[i].matchScore >= matches[i - 1].matchScore) {
      matches[i].matchScore = matches[i - 1].matchScore - 1;
    }
    // Ensure we don't go below minimum
    if (matches[i].matchScore < displayMin) {
      matches[i].matchScore = displayMin;
    }
  }

  // Remove rawScore from final output (internal use only)
  return matches.map(({ rawScore, ...rest }) => rest);
}

async function calculateSupportGroupMatches(userProfile, supportGroups) {
  const userLocation = {
    address: userProfile.address || "",
    city: userProfile.city || "",
    state: userProfile.state || "",
    zipCode: userProfile.zipCode || "",
    location: userProfile.location || "",
    latitude: userProfile.latitude,
    longitude: userProfile.longitude
  };
  
  const userCancerType = userProfile.cancerType || "";
  const userAge = parseInt(userProfile.age) || 40;
  
  const preferences = userProfile.supportGroupPreferences || {
    emotionalSupport: 3,
    practicalAdvice: 3,
    peerConnection: 3,
    professionalModeration: 3,
    prefersOnline: false,
    needsCaregiverSupport: false
  };

  const distanceResults = {};
  await Promise.all(supportGroups.map(async (group) => {
    const result = await calculateDistance(userLocation, group);
    distanceResults[group.id] = result;
  }));

  const matches = supportGroups.map(group => {
    let score = 0;
    const reasons = [];
    const distResult = distanceResults[group.id];
    const distance = distResult.distance;

    if (group.cancerTypes.includes(userCancerType) || group.cancerTypes.includes("other")) {
      score += 30;
      if (group.cancerTypes.includes(userCancerType)) {
        reasons.push(`Focused on ${userCancerType} cancer`);
      }
    }

    if (group.hasOnlineOption || group.meetingType === "online") {
      score += 15;
      reasons.push("Online option available");
    } else if (distance < 20) {
      score += 15;
      reasons.push("Convenient location");
    } else if (distance < 50) {
      score += 8;
    }

    score += (group.scores.emotionalSupport * preferences.emotionalSupport) * 3;
    score += (group.scores.practicalAdvice * preferences.practicalAdvice) * 3;
    score += (group.scores.peerConnection * preferences.peerConnection) * 3;
    score += (group.scores.professionalModeration * preferences.professionalModeration) * 2;

    if (preferences.prefersOnline && group.hasOnlineOption) {
      score += 10;
    }

    if (preferences.needsCaregiverSupport && group.hasCaregiverSupport) {
      score += 10;
      reasons.push("Offers caregiver support");
    }

    if (group.ageGroup === "18-39" && userAge >= 18 && userAge <= 39) {
      score += 15;
      reasons.push("Designed for young adults");
    } else if (group.ageGroup === "50+" && userAge >= 50) {
      score += 10;
    } else if (group.ageGroup === "all") {
      score += 5;
    }

    score += group.rating * 3;
    if (group.rating >= 4.8) {
      reasons.push("Highly rated by members");
    }

    if (group.memberCount >= 200) {
      score += 5;
      reasons.push("Large active community");
    } else if (group.memberCount >= 100) {
      score += 3;
    }

    const normalizedScore = Math.min(Math.round(score), 100);

    return {
      ...group,
      matchScore: normalizedScore,
      matchReasons: reasons,
      distanceMiles: distance < 9999 ? distance : null,
      geocodeError: distResult.geocodeError || null
    };
  });

  matches.sort((a, b) => b.matchScore - a.matchScore);
  return matches;
}

const app = express();
app.use(cors({
  origin: true, // Allow all origins
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

app.post("/api/auth/check-email", (req, res) => {
  try {
    const { email } = req.body;
    const existingUser = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
    res.json({ exists: !!existingUser });
  } catch (error) {
    console.error("Check email error:", error);
    res.status(500).json({ error: "Failed to check email" });
  }
});

app.post("/api/auth/register", async (req, res) => {
  try {
    const { email, password, name } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const existingUser = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
    if (existingUser) {
      return res.status(400).json({ error: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userId = uuidv4();

    db.prepare(`
      INSERT INTO users (id, email, password, name)
      VALUES (?, ?, ?, ?)
    `).run(userId, email, hashedPassword, name || "");

    res.json({ 
      success: true, 
      user: { id: userId, email, name, hasCompletedOnboarding: false }
    });
  } catch (error) {
    console.error("Register error:", error);
    res.status(500).json({ error: "Registration failed" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const userData = {
      id: user.id,
      email: user.email,
      name: user.name,
      age: user.age,
      location: user.location,
      address: user.address,
      city: user.city,
      state: user.state,
      zipCode: user.zipCode,
      latitude: user.latitude,
      longitude: user.longitude,
      insurance: user.insurance,
      insurancePlans: user.insurancePlans ? JSON.parse(user.insurancePlans) : [],
      cancerType: user.cancerType,
      stage: user.stage,
      previousTreatments: user.previousTreatments,
      doctorStyles: user.doctorStyles ? JSON.parse(user.doctorStyles) : [],
      ratings: user.ratings ? JSON.parse(user.ratings) : null,
      hasCompletedOnboarding: !!user.hasCompletedOnboarding,
      selectedDoctorId: user.selectedDoctorId,
      customDoctorContacts: user.customDoctorContacts ? JSON.parse(user.customDoctorContacts) : {},
      financialAidProfile: user.financialAidProfile ? JSON.parse(user.financialAidProfile) : null,
      supportGroupProfile: user.supportGroupProfile ? JSON.parse(user.supportGroupProfile) : null,
      selectedSupportGroupId: user.selectedSupportGroupId,
      selectedFinancialAidOption: user.selectedFinancialAidOption ? JSON.parse(user.selectedFinancialAidOption) : null
    };

    res.json({ success: true, user: userData });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Login failed" });
  }
});

app.post("/api/auth/verify", (req, res) => {
  const { code } = req.body;
  if (code && code.length === 6) {
    res.json({ success: true });
  } else {
    res.status(400).json({ error: "Invalid code" });
  }
});

app.post("/api/geocode", async (req, res) => {
  try {
    const { query } = req.body;
    if (!query) {
      return res.status(400).json({ error: "Query is required" });
    }
    
    const result = await geocodeLocation(query);
    if (result) {
      res.json(result);
    } else {
      res.status(404).json({ error: "Location not found", geocodeError: true });
    }
  } catch (error) {
    console.error("Geocode error:", error);
    res.status(500).json({ error: "Geocoding failed", geocodeError: true });
  }
});

app.post("/api/validate-location", async (req, res) => {
  try {
    const { address, city, state, zipCode } = req.body;
    
    let query = "";
    if (address && city && state) {
      query = `${address}, ${city}, ${state} ${zipCode || ""}`.trim();
    } else if (zipCode) {
      query = zipCode;
    } else {
      return res.status(400).json({ 
        valid: false, 
        error: "Please provide a valid address or zip code" 
      });
    }
    
    const result = await geocodeLocation(query);
    if (result && result.latitude && result.longitude) {
      res.json({
        valid: true,
        ...result
      });
    } else {
      res.status(400).json({ 
        valid: false, 
        error: "Could not validate this location. Please check your address or zip code." 
      });
    }
  } catch (error) {
    console.error("Validate location error:", error);
    res.status(500).json({ valid: false, error: "Location validation failed" });
  }
});

app.get("/api/users/:userId", (req, res) => {
  try {
    const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.params.userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const userData = {
      id: user.id,
      email: user.email,
      name: user.name,
      age: user.age,
      location: user.location,
      address: user.address,
      city: user.city,
      state: user.state,
      zipCode: user.zipCode,
      latitude: user.latitude,
      longitude: user.longitude,
      insurance: user.insurance,
      insurancePlans: user.insurancePlans ? JSON.parse(user.insurancePlans) : [],
      cancerType: user.cancerType,
      stage: user.stage,
      previousTreatments: user.previousTreatments,
      doctorStyles: user.doctorStyles ? JSON.parse(user.doctorStyles) : [],
      ratings: user.ratings ? JSON.parse(user.ratings) : null,
      hasCompletedOnboarding: !!user.hasCompletedOnboarding,
      selectedDoctorId: user.selectedDoctorId,
      customDoctorContacts: user.customDoctorContacts ? JSON.parse(user.customDoctorContacts) : {},
      financialAidProfile: user.financialAidProfile ? JSON.parse(user.financialAidProfile) : null,
      supportGroupProfile: user.supportGroupProfile ? JSON.parse(user.supportGroupProfile) : null,
      selectedSupportGroupId: user.selectedSupportGroupId,
      selectedFinancialAidOption: user.selectedFinancialAidOption ? JSON.parse(user.selectedFinancialAidOption) : null
    };

    res.json(userData);
  } catch (error) {
    console.error("Get user error:", error);
    res.status(500).json({ error: "Failed to get user" });
  }
});

app.put("/api/users/:userId", (req, res) => {
  try {
    const updates = req.body;
    const userId = req.params.userId;

    const allowedFields = [
      'name', 'age', 'location', 'address', 'city', 'state', 'zipCode',
      'latitude', 'longitude', 'insurance',
      'cancerType', 'stage', 'previousTreatments', 'hasCompletedOnboarding',
      'selectedDoctorId', 'selectedSupportGroupId'
    ];
    const jsonFields = [
      'doctorStyles', 'ratings', 'customDoctorContacts', 'insurancePlans',
      'financialAidProfile', 'supportGroupProfile', 'selectedFinancialAidOption'
    ];

    const setClauses = [];
    const values = [];

    for (const [key, value] of Object.entries(updates)) {
      if (allowedFields.includes(key)) {
        setClauses.push(`${key} = ?`);
        values.push(value);
      } else if (jsonFields.includes(key)) {
        setClauses.push(`${key} = ?`);
        values.push(JSON.stringify(value));
      }
    }

    if (setClauses.length === 0) {
      return res.status(400).json({ error: "No valid fields to update" });
    }

    setClauses.push("updatedAt = CURRENT_TIMESTAMP");
    values.push(userId);

    db.prepare(`
      UPDATE users SET ${setClauses.join(", ")} WHERE id = ?
    `).run(...values);

    res.json({ success: true });
  } catch (error) {
    console.error("Update user error:", error);
    res.status(500).json({ error: "Failed to update user" });
  }
});

app.post("/api/users/:userId/complete-onboarding", (req, res) => {
  try {
    const { patientData } = req.body;
    const userId = req.params.userId;

    db.prepare(`
      UPDATE users SET
        name = ?,
        age = ?,
        location = ?,
        address = ?,
        city = ?,
        state = ?,
        zipCode = ?,
        latitude = ?,
        longitude = ?,
        insurance = ?,
        insurancePlans = ?,
        cancerType = ?,
        stage = ?,
        previousTreatments = ?,
        doctorStyles = ?,
        ratings = ?,
        hasCompletedOnboarding = 1,
        updatedAt = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      patientData.name || "",
      patientData.age,
      patientData.location,
      patientData.address || "",
      patientData.city || "",
      patientData.state || "",
      patientData.zipCode || patientData.location?.match(/\d{5}/)?.[0] || "",
      patientData.latitude || null,
      patientData.longitude || null,
      patientData.insurance,
      JSON.stringify(patientData.insurancePlans || []),
      patientData.cancerType,
      patientData.stage,
      patientData.previousTreatments || "",
      JSON.stringify(patientData.doctorStyles || []),
      JSON.stringify(patientData.ratings || {}),
      userId
    );

    res.json({ success: true });
  } catch (error) {
    console.error("Complete onboarding error:", error);
    res.status(500).json({ error: "Failed to complete onboarding" });
  }
});

app.delete("/api/users/:userId", (req, res) => {
  try {
    db.prepare("DELETE FROM symptom_logs WHERE userId = ?").run(req.params.userId);
    db.prepare("DELETE FROM appointments WHERE userId = ?").run(req.params.userId);
    db.prepare("DELETE FROM voice_journals WHERE userId = ?").run(req.params.userId);
    db.prepare("DELETE FROM users WHERE id = ?").run(req.params.userId);
    res.json({ success: true });
  } catch (error) {
    console.error("Delete user error:", error);
    res.status(500).json({ error: "Failed to delete user" });
  }
});

app.post("/api/doctors/matches", async (req, res) => {
  try {
    const patientData = req.body;
    const matches = await calculateDoctorMatches(patientData, doctorsData.doctors);
    res.json(matches);
  } catch (error) {
    console.error("Doctor matches error:", error);
    res.status(500).json({ error: "Failed to calculate matches" });
  }
});

app.get("/api/doctors", (req, res) => {
  res.json(doctorsData.doctors);
});

app.get("/api/doctors/:doctorId", (req, res) => {
  const doctor = doctorsData.doctors.find(d => d.id === req.params.doctorId);
  if (!doctor) {
    return res.status(404).json({ error: "Doctor not found" });
  }
  res.json(doctor);
});

app.post("/api/users/:userId/select-doctor", (req, res) => {
  try {
    const { doctorId, customContact } = req.body;
    const userId = req.params.userId;
    
    if (customContact) {
      const user = db.prepare(`SELECT customDoctorContacts FROM users WHERE id = ?`).get(userId);
      const existingContacts = user?.customDoctorContacts ? JSON.parse(user.customDoctorContacts) : {};
      existingContacts[doctorId] = customContact;
      
      db.prepare(`
        UPDATE users SET 
          selectedDoctorId = ?,
          customDoctorContacts = ?,
          updatedAt = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(doctorId, JSON.stringify(existingContacts), userId);
    } else {
      db.prepare(`
        UPDATE users SET 
          selectedDoctorId = ?,
          updatedAt = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(doctorId, userId);
    }

    res.json({ success: true });
  } catch (error) {
    console.error("Select doctor error:", error);
    res.status(500).json({ error: "Failed to select doctor" });
  }
});

app.post("/api/users/:userId/doctors/:doctorId/custom-contact", (req, res) => {
  try {
    const { userId, doctorId } = req.params;
    const customContact = req.body;
    
    const user = db.prepare(`SELECT customDoctorContacts FROM users WHERE id = ?`).get(userId);
    const existingContacts = user?.customDoctorContacts ? JSON.parse(user.customDoctorContacts) : {};
    existingContacts[doctorId] = customContact;
    
    db.prepare(`
      UPDATE users SET 
        customDoctorContacts = ?,
        updatedAt = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(JSON.stringify(existingContacts), userId);

    res.json({ success: true });
  } catch (error) {
    console.error("Save custom contact error:", error);
    res.status(500).json({ error: "Failed to save custom contact" });
  }
});

app.get("/api/users/:userId/doctors/:doctorId/custom-contact", (req, res) => {
  try {
    const { userId, doctorId } = req.params;
    
    const user = db.prepare(`SELECT customDoctorContacts FROM users WHERE id = ?`).get(userId);
    const contacts = user?.customDoctorContacts ? JSON.parse(user.customDoctorContacts) : {};
    const contact = contacts[doctorId] || null;
    
    res.json(contact);
  } catch (error) {
    console.error("Get custom contact error:", error);
    res.status(500).json({ error: "Failed to get custom contact" });
  }
});

app.delete("/api/users/:userId/doctors/:doctorId/custom-contact", (req, res) => {
  try {
    const { userId, doctorId } = req.params;
    
    const user = db.prepare(`SELECT customDoctorContacts FROM users WHERE id = ?`).get(userId);
    const contacts = user?.customDoctorContacts ? JSON.parse(user.customDoctorContacts) : {};
    delete contacts[doctorId];
    
    db.prepare(`
      UPDATE users SET 
        customDoctorContacts = ?,
        updatedAt = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(JSON.stringify(contacts), userId);

    res.json({ success: true });
  } catch (error) {
    console.error("Delete custom contact error:", error);
    res.status(500).json({ error: "Failed to delete custom contact" });
  }
});

app.post("/api/support-groups/matches", async (req, res) => {
  try {
    const userProfile = req.body;
    const matches = await calculateSupportGroupMatches(userProfile, supportGroupsData.supportGroups);
    res.json(matches);
  } catch (error) {
    console.error("Support group matches error:", error);
    res.status(500).json({ error: "Failed to calculate matches" });
  }
});

app.get("/api/support-groups", (req, res) => {
  res.json(supportGroupsData.supportGroups);
});

app.post("/api/users/:userId/support-group-profile", (req, res) => {
  try {
    const profile = req.body;
    
    db.prepare(`
      UPDATE users SET 
        supportGroupProfile = ?,
        updatedAt = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(JSON.stringify(profile), req.params.userId);

    res.json({ success: true });
  } catch (error) {
    console.error("Save support group profile error:", error);
    res.status(500).json({ error: "Failed to save profile" });
  }
});

app.post("/api/users/:userId/select-support-group", (req, res) => {
  try {
    const { supportGroupId } = req.body;
    
    db.prepare(`
      UPDATE users SET 
        selectedSupportGroupId = ?,
        updatedAt = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(supportGroupId, req.params.userId);

    res.json({ success: true });
  } catch (error) {
    console.error("Select support group error:", error);
    res.status(500).json({ error: "Failed to select support group" });
  }
});

app.post("/api/users/:userId/financial-aid-profile", (req, res) => {
  try {
    const profile = req.body;
    
    db.prepare(`
      UPDATE users SET 
        financialAidProfile = ?,
        updatedAt = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(JSON.stringify(profile), req.params.userId);

    res.json({ success: true });
  } catch (error) {
    console.error("Save financial aid profile error:", error);
    res.status(500).json({ error: "Failed to save profile" });
  }
});

app.post("/api/users/:userId/select-financial-aid", (req, res) => {
  try {
    const option = req.body;
    
    db.prepare(`
      UPDATE users SET 
        selectedFinancialAidOption = ?,
        updatedAt = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(JSON.stringify(option), req.params.userId);

    res.json({ success: true });
  } catch (error) {
    console.error("Select financial aid error:", error);
    res.status(500).json({ error: "Failed to select financial aid option" });
  }
});

app.get("/api/doctors/:doctorId/financial-aid", (req, res) => {
  const doctor = doctorsData.doctors.find(d => d.id === req.params.doctorId);
  if (!doctor) {
    return res.status(404).json({ error: "Doctor not found" });
  }
  res.json(doctor.financialAid || {});
});

app.get("/api/users/:userId/symptom-logs", (req, res) => {
  try {
    const logs = db.prepare(`
      SELECT * FROM symptom_logs WHERE userId = ? ORDER BY dateISO DESC
    `).all(req.params.userId);
    res.json(logs);
  } catch (error) {
    console.error("Get symptom logs error:", error);
    res.status(500).json({ error: "Failed to get symptom logs" });
  }
});

app.post("/api/users/:userId/symptom-logs", (req, res) => {
  try {
    const log = req.body;
    const logId = uuidv4();

    // Allow unlimited logs per day (removed daily limit)
    db.prepare(`
      INSERT INTO symptom_logs (
        id, userId, dateISO, exerciseMin, sleepHrs, dietQuality,
        waterGlasses, energy, pain, mood, temperatureF, weightLbs, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      logId,
      req.params.userId,
      log.dateISO,
      log.exerciseMin,
      log.sleepHrs,
      log.dietQuality,
      log.waterGlasses,
      log.energy,
      log.pain,
      log.mood,
      log.temperatureF,
      log.weightLbs,
      log.notes || ""
    );

    res.json({ success: true, id: logId });
  } catch (error) {
    console.error("Save symptom log error:", error);
    res.status(500).json({ error: "Failed to save symptom log" });
  }
});

app.get("/api/users/:userId/appointments", (req, res) => {
  try {
    const appointments = db.prepare(`
      SELECT * FROM appointments WHERE userId = ? ORDER BY dateTime ASC
    `).all(req.params.userId);
    res.json(appointments);
  } catch (error) {
    console.error("Get appointments error:", error);
    res.status(500).json({ error: "Failed to get appointments" });
  }
});

app.post("/api/users/:userId/appointments", (req, res) => {
  try {
    const appointment = req.body;
    const appointmentId = uuidv4();

    db.prepare(`
      INSERT INTO appointments (id, userId, doctorId, doctorName, title, dateTime, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      appointmentId,
      req.params.userId,
      appointment.doctorId,
      appointment.doctorName,
      appointment.title,
      appointment.dateTime,
      appointment.status || "scheduled",
      appointment.notes || ""
    );

    res.json({ success: true, id: appointmentId });
  } catch (error) {
    console.error("Create appointment error:", error);
    res.status(500).json({ error: "Failed to create appointment" });
  }
});

// Voice Journal endpoints
app.get("/api/users/:userId/voice-journals", (req, res) => {
  try {
    const journals = db.prepare(`
      SELECT * FROM voice_journals WHERE userId = ? ORDER BY dateISO DESC
    `).all(req.params.userId);
    
    // Parse JSON fields
    const parsed = journals.map(j => ({
      ...j,
      responses: j.responses ? JSON.parse(j.responses) : [],
      extractedData: j.extractedData ? JSON.parse(j.extractedData) : {}
    }));
    
    res.json(parsed);
  } catch (error) {
    console.error("Get voice journals error:", error);
    res.status(500).json({ error: "Failed to get voice journals" });
  }
});

app.post("/api/users/:userId/voice-journals", (req, res) => {
  try {
    const journal = req.body;
    const journalId = uuidv4();

    db.prepare(`
      INSERT INTO voice_journals (
        id, userId, dateISO, responses, fullTranscript, extractedData,
        mood, painLevel, energyLevel, sleepQuality
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      journalId,
      req.params.userId,
      journal.dateISO,
      JSON.stringify(journal.responses || []),
      journal.fullTranscript || "",
      JSON.stringify(journal.extractedData || {}),
      journal.mood || null,
      journal.painLevel || null,
      journal.energyLevel || null,
      journal.sleepQuality || null
    );

    res.json({ success: true, id: journalId });
  } catch (error) {
    console.error("Save voice journal error:", error);
    res.status(500).json({ error: "Failed to save voice journal" });
  }
});

// Generate Health Summary for Clinicians using LLM
app.post("/api/users/:userId/generate-health-summary", async (req, res) => {
  try {
    const userId = req.params.userId;
    
    // Get all symptom logs
    const symptomLogs = db.prepare(`
      SELECT * FROM symptom_logs WHERE userId = ? ORDER BY dateISO DESC
    `).all(userId);
    
    // Get all voice journals
    const voiceJournals = db.prepare(`
      SELECT * FROM voice_journals WHERE userId = ? ORDER BY dateISO DESC
    `).all(userId);
    
    // Parse voice journal JSON fields
    const parsedJournals = voiceJournals.map(j => ({
      ...j,
      responses: j.responses ? JSON.parse(j.responses) : [],
      extractedData: j.extractedData ? JSON.parse(j.extractedData) : {}
    }));
    
    // Get user info
    const user = db.prepare("SELECT name, cancerType, stage FROM users WHERE id = ?").get(userId);
    
    // Check if there's any data
    if (symptomLogs.length === 0 && voiceJournals.length === 0) {
      return res.status(400).json({ 
        error: "No health data available",
        message: "Please log symptoms or record voice journals before generating a summary."
      });
    }
    
    // Build the prompt for the LLM
    const patientContext = user ? `Patient: ${user.name || "Unknown"}, Diagnosis: ${user.cancerType || "Unknown"} Cancer, Stage: ${user.stage || "Unknown"}` : "Patient information not available";
    
    // Format symptom logs
    let symptomLogSummary = "";
    if (symptomLogs.length > 0) {
      symptomLogSummary = "SYMPTOM LOGS:\n" + symptomLogs.map(log => {
        return `Date: ${log.dateISO}
- Pain: ${log.pain}/10
- Energy: ${log.energy}/10
- Sleep: ${log.sleepHrs} hours
- Mood: ${log.mood}
- Temperature: ${log.temperatureF}°F
- Weight: ${log.weightLbs} lbs
- Exercise: ${log.exerciseMin} minutes
- Diet Quality: ${log.dietQuality}/10
- Water: ${log.waterGlasses} glasses
- Notes: ${log.notes || "None"}`;
      }).join("\n\n");
    }
    
    // Format voice journals
    let voiceJournalSummary = "";
    if (parsedJournals.length > 0) {
      voiceJournalSummary = "\n\nVOICE JOURNAL ENTRIES:\n" + parsedJournals.map(journal => {
        const responses = journal.responses.map(r => `Q: ${r.question}\nA: ${r.response}`).join("\n");
        return `Date: ${journal.dateISO}
Mood: ${journal.mood || "Not specified"}
Pain Level: ${journal.painLevel !== undefined ? journal.painLevel + "/10" : "Not specified"}
Energy: ${journal.energyLevel !== undefined ? journal.energyLevel + "/10" : "Not specified"}
Sleep Quality: ${journal.sleepQuality || "Not specified"}
Detected Symptoms: ${journal.extractedData?.symptoms?.join(", ") || "None"}
Responses:
${responses}`;
      }).join("\n\n---\n\n");
    }
    
    const prompt = `You are a medical summary assistant. Based on the following patient health data, create a concise one-page summary for clinicians. The summary should help doctors quickly understand the patient's condition since their last appointment.

${patientContext}

${symptomLogSummary}
${voiceJournalSummary}

Please generate a summary with EXACTLY these three sections:

1. **Noteworthy Changes Since Last Visit** - Highlight any significant changes in symptoms, vitals, mood, or overall condition. Note any concerning trends.

2. **Most Disruptive Symptoms** - Identify the symptoms that appear to be most affecting the patient's quality of life, based on pain levels, sleep disturbances, energy levels, and patient descriptions.

3. **Medications Taken** - List any medications mentioned in notes or voice journals. If none are mentioned, state "No medications explicitly mentioned in logs."

Keep the summary professional, concise, and actionable for clinicians. Use bullet points where appropriate.`;

    // Prepare raw data for PDF generation
    const rawData = {
      symptomLogs,
      voiceJournals: parsedJournals,
      patientInfo: {
        name: user?.name || "Unknown",
        cancerType: user?.cancerType || "Unknown",
        stage: user?.stage || "Unknown"
      }
    };

    // Try to call OpenAI API
    const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
    
    if (!OPENAI_API_KEY) {
      // Generate a simple summary without LLM if no API key
      const summary = generateBasicSummary(symptomLogs, parsedJournals, user);
      return res.json({ 
        success: true, 
        summary,
        generatedAt: new Date().toISOString(),
        dataRange: {
          symptomLogs: symptomLogs.length,
          voiceJournals: voiceJournals.length
        },
        rawData
      });
    }
    
    try {
      const openaiResponse = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: "You are a medical summary assistant that creates concise clinical summaries." },
            { role: "user", content: prompt }
          ],
          max_tokens: 1500,
          temperature: 0.3
        })
      });
      
      const openaiData = await openaiResponse.json();
      
      if (openaiData.choices && openaiData.choices[0]) {
        return res.json({ 
          success: true, 
          summary: openaiData.choices[0].message.content,
          generatedAt: new Date().toISOString(),
          dataRange: {
            symptomLogs: symptomLogs.length,
            voiceJournals: voiceJournals.length
          },
          rawData
        });
      } else {
        throw new Error("Invalid OpenAI response");
      }
    } catch (llmError) {
      console.error("LLM API error:", llmError);
      // Fallback to basic summary
      const summary = generateBasicSummary(symptomLogs, parsedJournals, user);
      return res.json({ 
        success: true, 
        summary,
        generatedAt: new Date().toISOString(),
        dataRange: {
          symptomLogs: symptomLogs.length,
          voiceJournals: voiceJournals.length
        },
        rawData
      });
    }
  } catch (error) {
    console.error("Generate health summary error:", error);
    res.status(500).json({ error: "Failed to generate health summary" });
  }
});

// Helper function to generate basic summary without LLM
function generateBasicSummary(symptomLogs, voiceJournals, user) {
  const sections = [];
  
  // Header
  sections.push(`# Patient Health Summary`);
  sections.push(`**Generated:** ${new Date().toLocaleDateString()}`);
  if (user) {
    sections.push(`**Patient:** ${user.name || "Unknown"}`);
    sections.push(`**Diagnosis:** ${user.cancerType || "Unknown"} Cancer, Stage ${user.stage || "Unknown"}`);
  }
  sections.push("");
  
  // Noteworthy Changes
  sections.push("## Noteworthy Changes Since Last Visit");
  if (symptomLogs.length > 1) {
    const latest = symptomLogs[0];
    const previous = symptomLogs[symptomLogs.length - 1];
    const painChange = latest.pain - previous.pain;
    const energyChange = latest.energy - previous.energy;
    const sleepChange = latest.sleepHrs - previous.sleepHrs;
    
    sections.push(`- Pain level: ${latest.pain}/10 (${painChange > 0 ? "increased" : painChange < 0 ? "decreased" : "stable"} from ${previous.pain}/10)`);
    sections.push(`- Energy level: ${latest.energy}/10 (${energyChange > 0 ? "improved" : energyChange < 0 ? "decreased" : "stable"} from ${previous.energy}/10)`);
    sections.push(`- Sleep: ${latest.sleepHrs.toFixed(1)} hours (${sleepChange > 0 ? "improved" : sleepChange < 0 ? "decreased" : "stable"})`);
    sections.push(`- Current mood: ${latest.mood}`);
    sections.push(`- Weight: ${latest.weightLbs} lbs`);
  } else if (symptomLogs.length === 1) {
    const log = symptomLogs[0];
    sections.push(`- Single log recorded on ${log.dateISO}`);
    sections.push(`- Pain: ${log.pain}/10, Energy: ${log.energy}/10, Sleep: ${log.sleepHrs} hrs`);
    sections.push(`- Mood: ${log.mood}`);
  } else {
    sections.push("- No symptom logs recorded");
  }
  sections.push("");
  
  // Most Disruptive Symptoms
  sections.push("## Most Disruptive Symptoms");
  if (symptomLogs.length > 0) {
    const avgPain = symptomLogs.reduce((sum, l) => sum + l.pain, 0) / symptomLogs.length;
    const avgEnergy = symptomLogs.reduce((sum, l) => sum + l.energy, 0) / symptomLogs.length;
    const avgSleep = symptomLogs.reduce((sum, l) => sum + l.sleepHrs, 0) / symptomLogs.length;
    
    const issues = [];
    if (avgPain >= 5) issues.push(`High pain levels (avg: ${avgPain.toFixed(1)}/10)`);
    if (avgEnergy <= 4) issues.push(`Low energy levels (avg: ${avgEnergy.toFixed(1)}/10)`);
    if (avgSleep < 6) issues.push(`Poor sleep (avg: ${avgSleep.toFixed(1)} hours)`);
    
    if (issues.length > 0) {
      issues.forEach(issue => sections.push(`- ${issue}`));
    } else {
      sections.push("- No major disruptive symptoms identified");
    }
    
    // Add symptoms from voice journals
    const allSymptoms = voiceJournals.flatMap(j => j.extractedData?.symptoms || []);
    const uniqueSymptoms = [...new Set(allSymptoms)];
    if (uniqueSymptoms.length > 0) {
      sections.push(`- Reported symptoms: ${uniqueSymptoms.join(", ")}`);
    }
  } else {
    sections.push("- Insufficient data to assess");
  }
  sections.push("");
  
  // Medications
  sections.push("## Medications Taken");
  const allNotes = [
    ...symptomLogs.map(l => l.notes || ""),
    ...voiceJournals.flatMap(j => j.responses?.map(r => r.response) || [])
  ].join(" ");
  
  const medicationPatterns = /\b(aspirin|ibuprofen|tylenol|acetaminophen|morphine|oxycodone|metformin|insulin|chemo|chemotherapy|radiation|immunotherapy|tamoxifen|letrozole|herceptin|keytruda|opdivo|avastin|xeloda|taxol|carboplatin|cisplatin|doxorubicin|vincristine|prednisone|dexamethasone|zofran|compazine|ativan|xanax|ambien|melatonin|vitamin|supplement)/gi;
  
  const medications = [...new Set((allNotes.match(medicationPatterns) || []).map(m => m.toLowerCase()))];
  
  if (medications.length > 0) {
    medications.forEach(med => sections.push(`- ${med.charAt(0).toUpperCase() + med.slice(1)}`));
  } else {
    sections.push("- No medications explicitly mentioned in logs");
  }
  
  return sections.join("\n");
}

const mode = (process.argv[2] || "dev").toLowerCase();
const root = path.resolve(__dirname, "static");
const host = process.env.HOST ?? "0.0.0.0";
const vitePort = Number(process.env.VITE_PORT ?? process.env.PORT ?? 5173);
const apiPort = Number(process.env.VITE_API_PORT ?? 3001);

async function main() {
  app.listen(apiPort, host, () => {
    console.log(`API server running at http://${host}:${apiPort}`);
  });

  if (mode === "preview" || mode === "prod" || mode === "production") {
    const server = await preview({ root, preview: { host, port: vitePort } });
    server.printUrls();
    return;
  }

  const server = await createServer({
    root,
    server: { host, port: vitePort },
  });

  await server.listen();
  server.printUrls();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
