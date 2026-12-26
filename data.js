// All people and records here are fictional. A few are hand-written; the rest are generated below.
const EDU = ["Diploma", "Bachelors", "Masters", "Doctorate"];

// Order of columns for the compact rows below.
const FIELDS = ["age", "height", "city", "education", "income", "diet", "marital", "smoking", "children"];

const CLIENTS = [
  { id: "ananya", name: "Ananya R.", about: "31, Mumbai, looking for a man", seeks: "M",
    prefs: { age: { min: 31, max: 36 }, height: { min: 173 }, city: { any: ["Mumbai", "Pune"] }, education: { min: "Masters" },
             diet: { any: ["Vegetarian"] }, smoking: { any: ["Never"] }, children: { any: ["Wants"] } },
    dealbreakers: ["smoking", "children"], interests: ["Travel", "Running", "Books"] },
  { id: "rohan", name: "Rohan M.", about: "34, Gurugram, looking for a woman", seeks: "F",
    prefs: { age: { min: 27, max: 32 }, city: { any: ["Delhi NCR"] }, education: { min: "Bachelors" },
             marital: { any: ["Never married"] }, smoking: { any: ["Never", "Occasionally"] }, children: { any: ["Wants", "Open"] } },
    dealbreakers: ["marital", "children"], interests: ["Cricket", "Cooking", "Music"] },
  { id: "meera", name: "Meera S.", about: "37, Bengaluru, looking for a man", seeks: "M",
    prefs: { age: { min: 36, max: 45 }, city: { any: ["Bengaluru", "Chennai"] }, income: { min: 40 },
             smoking: { any: ["Never"] }, children: { any: ["Does not want", "Open"] } },
    dealbreakers: ["smoking", "children"], interests: ["Trekking", "Films", "Books"],
    // Outside the nine fields. Added by the matchmaker after talking to her.
    custom: [{ topic: "Pets", want: false, words: ["pet", "pets", "dog", "dogs", "cat", "cats"] }] },
  { id: "kabir", name: "Kabir T.", about: "30, Hyderabad, looking for a woman", seeks: "F",
    prefs: { age: { min: 25, max: 30 }, height: { min: 160 }, city: { any: ["Bengaluru", "Hyderabad"] }, education: { min: "Masters" },
             diet: { any: ["Vegetarian", "Eggetarian"] }, smoking: { any: ["Never"] } },
    dealbreakers: ["diet", "smoking"], interests: ["Music", "Travel", "Fitness"],
    unclear: { smoking: ["Occasionally"] } }, // said "no smokers", but nobody asked about occasional smoking
];

// Ten matchmakers. Each one sees only their own clients.
const MATCHMAKERS = ["Farah", "Joseph", "Lata", "Mohan", "Nisha", "Omar", "Pallavi", "Rajesh", "Sunita", "Thomas"];
CLIENTS.forEach((c, i) => { c.matchmaker = MATCHMAKERS[i < 2 ? 0 : 1]; });

const row = (r) => Object.fromEntries(FIELDS.map((f, i) => [f, r[i]]));

// Profiles a matchmaker could send now. null = we never recorded it.
const POOL = [
  ["Arjun K.", "M", 33, 178, "Mumbai", "Masters", 45, "Vegetarian", "Never married", "Never", "Wants"],
  ["Dev P.", "M", 34, 180, "Bengaluru", "Masters", 52, "Vegetarian", "Never married", "Never", "Wants"],
  ["Nikhil S.", "M", 35, 176, "Pune", "Masters", 38, "Vegetarian", "Never married", "Occasionally", "Wants"],
  ["Sameer J.", "M", 32, 170, "Mumbai", "Bachelors", 60, "Non-vegetarian", "Never married", "Never", "Wants"],
  ["Vikram N.", "M", 40, 175, "Chennai", "Masters", 34, "Non-vegetarian", "Divorced", "Never", "Open"],
  ["Rahul B.", "M", 38, 182, "Bengaluru", "Doctorate", 55, "Vegetarian", "Never married", "Never", null],
  ["Imran A.", "M", 42, 177, "Bengaluru", "Masters", 70, "Non-vegetarian", "Divorced", "Never", "Does not want"],
  ["Karan G.", "M", 36, 174, "Mumbai", "Masters", 48, "Vegetarian", "Never married", null, "Wants"],
  ["Priya V.", "F", 29, 163, "Delhi NCR", "Masters", 28, "Vegetarian", "Never married", "Never", "Wants"],
  ["Sneha D.", "F", 33, 160, "Delhi NCR", "Bachelors", 32, "Non-vegetarian", "Never married", "Never", "Open"],
  ["Tara L.", "F", 30, 165, "Hyderabad", "Masters", 26, "Eggetarian", "Never married", "Never", "Wants"],
  ["Ishita C.", "F", 31, 158, "Delhi NCR", "Masters", 40, "Vegetarian", "Divorced", "Never", "Open"],
  ["Nandini F.", "F", 28, 162, "Bengaluru", "Bachelors", 22, "Vegetarian", "Never married", "Never", "Wants"],
  ["Zoya H.", "F", 27, 168, "Hyderabad", "Masters", 30, "Non-vegetarian", "Never married", "Never", "Open"],
  ["Ritu E.", "F", 28, 164, "Bengaluru", "Doctorate", 35, "Vegetarian", "Never married", "Never", "Does not want"],
  ["Leela W.", "F", 29, 161, "Mumbai", "Masters", 33, null, "Never married", "Never", "Wants"],
  ["Aditya R.", "M", 34, 179, "Mumbai", "Masters", 50, "Vegetarian", "Never married", "Daily", "Wants"],
  ["Maya I.", "F", 28, 165, "Bengaluru", "Masters", 30, "Vegetarian", "Never married", "Occasionally", "Wants"],
].map(([name, gender, ...rest], i) => ({ id: "p" + i, name, gender, ...row(rest) }));

// Free-form details: interests, a short About text, and answers someone has confirmed.
const MORE = {
  "Arjun K.": [["Travel", "Cooking"], "Product manager. Takes two trips a year."],
  "Dev P.": [["Cricket", "Gaming"], "Software engineer. Plays weekend cricket."],
  "Nikhil S.": [["Books", "Films"], "Consultant. Reads a lot of history."],
  "Sameer J.": [["Travel", "Running"], "Works in finance. Runs marathons."],
  "Vikram N.": [["Trekking", "Films"], "Treks most weekends. Has two dogs."],
  "Rahul B.": [["Books"], "Researcher. Likes quiet evenings and long reads."],
  "Imran A.": [["Trekking"], "Architect. Likes slow weekends.", { Pets: false }],
  "Karan G.": [["Music"], "Banker. Plays the guitar."],
  "Priya V.": [["Cooking", "Music"], "Teacher. Loves cooking for friends."],
  "Sneha D.": [["Cricket"], "Lawyer. Never misses a match."],
  "Tara L.": [["Music", "Travel"], "Designer. Sings in a choir."],
  "Ishita C.": [["Books"], "Doctor. Reads on night shifts."],
  "Nandini F.": [["Fitness"], "Analyst. Up at six for yoga."],
  "Zoya H.": [["Travel", "Fitness"], "Marketer. Plans a new trip every year."],
  "Ritu E.": [["Music"], "Scientist. Learning the violin."],
  "Leela W.": [["Films"], "Journalist. Writes about cinema."],
  "Aditya R.": [["Running"], "Sales lead. Runs every morning."],
  "Maya I.": [["Travel", "Music"], "Architect. Backpacked across the north-east."],
};
for (const p of POOL) [p.interests, p.about, p.confirmed] = MORE[p.name];

// ---- Scale: everything below is generated with a fixed seed, so every run gives the same people. ----
function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = seeded(7);
const pick = (list) => list[Math.floor(rand() * list.length)];
const between = (min, max) => min + Math.floor(rand() * (max - min + 1));
const blank = (value, chance) => (rand() < chance ? null : value); // some answers were never recorded
const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const CITIES = ["Mumbai", "Pune", "Bengaluru", "Chennai", "Hyderabad", "Delhi NCR"];
const INTERESTS = ["Travel", "Running", "Books", "Cricket", "Cooking", "Music", "Trekking", "Films", "Fitness", "Gaming"];
const JOBS = ["Engineer", "Doctor", "Teacher", "Designer", "Lawyer", "Analyst", "Architect", "Banker", "Consultant", "Researcher", "Marketer", "Founder"];
const LINES = ["Likes slow weekends.", "Has a dog.", "Has two cats.", "Plays the guitar.", "Close to family.", "Recently moved cities.", "Volunteers on Sundays.", "Loves long drives.", "Learning to bake.", "Early riser."];
const fullNames = (firsts) => shuffle(firsts.flatMap((f) => [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map((l) => `${f} ${l}.`)));
const NAMES = {
  M: fullNames(["Aarav", "Rohit", "Vivek", "Manish", "Siddharth", "Ankit", "Farhan", "Gautam", "Naveen", "Tarun", "Varun", "Yash", "Harsh", "Kunal", "Pranav", "Rishi", "Suresh", "Tejas", "Uday", "Zubin"]),
  F: fullNames(["Aditi", "Bhavna", "Divya", "Fatima", "Gauri", "Isha", "Kavya", "Lakshmi", "Megha", "Neha", "Pooja", "Riya", "Sana", "Tanvi", "Uma", "Vidya", "Anjali", "Shreya", "Swati", "Jaya"]),
};

function person(gender) {
  const line = pick(LINES), man = gender === "M";
  return {
    id: "p" + POOL.length, name: NAMES[gender].pop(), gender,
    age: between(24, 44), height: between(man ? 165 : 152, man ? 188 : 172), city: pick(CITIES),
    education: pick(["Diploma", "Bachelors", "Bachelors", "Masters", "Masters", "Doctorate"]), income: between(12, 75),
    diet: blank(pick(["Vegetarian", "Vegetarian", "Eggetarian", "Non-vegetarian"]), 0.05),
    marital: pick(["Never married", "Never married", "Never married", "Never married", "Divorced"]),
    smoking: blank(pick(["Never", "Never", "Never", "Never", "Never", "Never", "Occasionally", "Occasionally", "Daily"]), 0.08),
    children: blank(pick(["Wants", "Wants", "Wants", "Open", "Open", "Does not want"]), 0.1),
    interests: shuffle(INTERESTS).slice(0, between(1, 3)), about: `${pick(JOBS)}. ${line}`,
    confirmed: /dog|cats/.test(line) ? undefined : rand() < 0.7 ? { Pets: false } : undefined,
  };
}
while (POOL.length < 1000) POOL.push(person(POOL.length % 2 ? "F" : "M"));

// Two generated clients for each of the other eight matchmakers. They have no past shares yet.
for (const matchmaker of MATCHMAKERS.slice(2)) {
  for (let n = 0; n < 2; n++) {
    const self = rand() < 0.5 ? "M" : "F", seeks = self === "M" ? "F" : "M", age = between(27, 40), city = pick(CITIES);
    CLIENTS.push({
      id: "c" + CLIENTS.length, name: NAMES[self].pop(), matchmaker, seeks,
      about: `${age}, ${city}, looking for a ${seeks === "M" ? "man" : "woman"}`,
      prefs: {
        age: seeks === "M" ? { min: age - 2, max: age + 5 } : { min: age - 6, max: age },
        city: { any: [...new Set([city, pick(CITIES)])] },
        education: { min: pick(["Bachelors", "Masters"]) },
        smoking: { any: pick([["Never"], ["Never", "Occasionally"]]) },
        children: { any: pick([["Wants"], ["Wants", "Open"], ["Does not want", "Open"]]) },
      },
      dealbreakers: shuffle(["smoking", "children", "city"]).slice(0, between(1, 2)),
      interests: shuffle(INTERESTS).slice(0, 3),
    });
  }
}

// Past shares, oldest first. Last two columns: accepted? and what the client wrote back.
const HISTORY = {
  ananya: [
    [33, 175, "Bengaluru", "Masters", 40, "Vegetarian", "Never married", "Never", "Wants", 0, "Bengaluru is too far for me right now"],
    [34, 179, "Mumbai", "Masters", 50, "Vegetarian", "Never married", "Occasionally", "Wants", 0, "He smokes, I was clear about this"],
    [32, 176, "Mumbai", "Masters", 35, "Vegetarian", "Never married", "Never", "Wants", 0, "Nice profile but I did not feel a spark"],
    [35, 181, "Bengaluru", "Masters", 60, "Vegetarian", "Never married", "Never", "Wants", 1, ""],
    [33, 174, "Pune", "Masters", 42, "Vegetarian", "Never married", "Never", "Wants", 0, "Not really drawn to his photos"],
    [36, 178, "Bengaluru", "Doctorate", 48, "Vegetarian", "Never married", "Never", "Wants", 1, ""],
    [31, 177, "Mumbai", "Masters", 39, "Vegetarian", "Never married", "Never", "Does not want", 0, "He doesn't want kids and I do"],
    [34, 175, "Mumbai", "Masters", 55, "Vegetarian", "Never married", "Never", "Wants", 0, "Work is hectic, travelling this month"],
    [33, 177, "Mumbai", "Masters", 49, "Vegetarian", "Never married", "Occasionally", "Wants", 1, ""],
    [35, 180, "Pune", "Masters", 53, "Vegetarian", "Never married", "Occasionally", "Wants", 1, ""],
    [33, 180, "Pune", "Masters", 44, "Vegetarian", "Never married", "Never", "Wants", 1, ""],
    [35, 176, "Mumbai", "Masters", 41, "Vegetarian", "Never married", "Never", "Wants", 0, "Our families seem very different"],
    [34, 180, "Bengaluru", "Masters", 58, "Vegetarian", "Never married", "Never", "Wants", 1, ""],
    [35, 177, "Hyderabad", "Masters", 46, "Vegetarian", "Never married", "Never", "Wants", 0, "Hyderabad is too far for me"],
    [33, 171, "Mumbai", "Masters", 43, "Vegetarian", "Never married", "Never", "Wants", 0, "He is shorter than I would like"],
    [32, 178, "Pune", "Masters", 47, "Vegetarian", "Never married", "Never", "Wants", 1, ""],
    [36, 176, "Mumbai", "Masters", 51, "Vegetarian", "Never married", "Never", "Wants", 0, "Our interests are quite different"],
  ],
  rohan: [
    [33, 162, "Delhi NCR", "Masters", 30, "Vegetarian", "Never married", "Never", "Wants", 0, "A bit older than I wanted"],
    [29, 160, "Delhi NCR", "Masters", 25, "Vegetarian", "Divorced", "Never", "Open", 0, "I said I'm not looking for someone divorced"],
    [31, 165, "Delhi NCR", "Masters", 45, "Non-vegetarian", "Never married", "Never", "Wants", 1, ""],
    [30, 158, "Delhi NCR", "Bachelors", 28, "Vegetarian", "Never married", "Never", "Wants", 0, "Her parents want things to move very fast"],
    [33, 163, "Delhi NCR", "Bachelors", 35, "Vegetarian", "Never married", "Never", "Open", 1, ""],
    [28, 161, "Delhi NCR", "Masters", 24, "Vegetarian", "Never married", "Never", "Wants", 0, "Conversation in the bio felt flat, no vibe"],
    [31, 166, "Delhi NCR", "Masters", 38, "Non-vegetarian", "Never married", "Never", "Wants", 0, "I don't think our careers fit"],
    [33, 164, "Delhi NCR", "Masters", 42, "Vegetarian", "Never married", "Never", "Wants", 1, ""],
    [29, 159, "Delhi NCR", "Masters", 31, "Vegetarian", "Never married", "Never", "Does not want", 0, "She does not want children"],
    [30, 162, "Delhi NCR", "Masters", 29, "Vegetarian", "Never married", "Never", "Wants", 0, "Not sure, something did not click"],
    [33, 161, "Delhi NCR", "Masters", 36, "Vegetarian", "Never married", "Never", "Wants", 1, ""],
    [34, 160, "Delhi NCR", "Masters", 33, "Vegetarian", "Never married", "Never", "Open", 0, "I don't think we would connect"],
    [30, 163, "Delhi NCR", "Masters", 27, "Vegetarian", "Divorced", "Never", "Wants", 0, "Divorced is a no for me, as I said"],
    [28, 162, "Delhi NCR", "Masters", 39, "Vegetarian", "Never married", "Never", "Wants", 0, "Her job has her travelling too much"],
    [31, 164, "Delhi NCR", "Masters", 34, "Vegetarian", "Never married", "Never", "Wants", 1, ""],
  ],
  meera: [
    [41, 176, "Bengaluru", "Masters", 32, "Vegetarian", "Divorced", "Never", "Open", 1, ""],
    [39, 174, "Bengaluru", "Masters", 50, "Non-vegetarian", "Never married", "Never", "Wants", 0, "He wants kids, I don't"],
    [43, 178, "Chennai", "Bachelors", 35, "Vegetarian", "Divorced", "Never", "Does not want", 0, "Salary is lower than I was hoping"],
    [40, 180, "Bengaluru", "Masters", 65, "Vegetarian", "Divorced", "Never", "Does not want", 0, "He came across as very traditional"],
    [38, 175, "Chennai", "Masters", 45, "Vegetarian", "Never married", "Never", "Open", 1, ""],
    [44, 173, "Bengaluru", "Masters", 48, "Non-vegetarian", "Divorced", "Never", "Open", 0, "Looks wise not my type"],
    [37, 177, "Delhi NCR", "Masters", 58, "Vegetarian", "Never married", "Never", "Open", 0, "I can't relocate to Delhi"],
    [42, 179, "Bengaluru", "Doctorate", 34, "Vegetarian", "Divorced", "Never", "Does not want", 1, ""],
    [40, 172, "Bengaluru", "Masters", 52, "Vegetarian", "Never married", "Never", "Open", 0, "Good profile but no spark for me"],
    [39, 181, "Chennai", "Masters", 61, "Vegetarian", "Divorced", "Never", "Open", 0, "I need a pause for a few weeks"],
    [41, 177, "Bengaluru", "Masters", 38, "Vegetarian", "Divorced", "Never", "Open", 1, ""],
    [43, 175, "Chennai", "Masters", 36, "Vegetarian", "Divorced", "Never", "Open", 0, "Looks wise not for me"],
    [39, 178, "Bengaluru", "Masters", 55, "Vegetarian", "Never married", "Occasionally", "Open", 0, "He smokes socially, that is a no"],
    [40, 176, "Chennai", "Masters", 60, "Vegetarian", "Divorced", "Never", "Open", 0, "Too busy with a move right now"],
    [37, 180, "Bengaluru", "Masters", 62, "Vegetarian", "Never married", "Never", "Open", 0, "I was hoping for a spark"],
  ],
  kabir: [
    [27, 164, "Hyderabad", "Masters", 20, "Non-vegetarian", "Never married", "Never", "Wants", 0, "She eats meat, that won't work at home"],
    [28, 162, "Bengaluru", "Masters", 25, "Vegetarian", "Never married", "Never", "Wants", 1, ""],
    [29, 163, "Hyderabad", "Masters", 18, "Vegetarian", "Never married", "Never", "Open", 0, "Can we take a break till next month"],
    [26, 165, "Hyderabad", "Masters", 22, "Eggetarian", "Never married", "Never", "Wants", 0, "Did not feel we would connect"],
    [30, 161, "Bengaluru", "Masters", 30, "Vegetarian", "Never married", "Never", "Wants", 0, "Her family is based abroad and very involved"],
    [28, 162, "Hyderabad", "Masters", 27, "Vegetarian", "Never married", "Never", "Wants", 1, ""],
    [27, 166, "Bengaluru", "Doctorate", 32, "Vegetarian", "Never married", "Never", "Open", 0, "Too busy at work to talk to anyone new"],
    [29, 162, "Hyderabad", "Masters", 26, "Vegetarian", "Never married", "Never", "Wants", 0, "Looks wise I was not drawn to her"],
    [25, 160, "Bengaluru", "Masters", 19, "Eggetarian", "Never married", "Never", "Wants", 1, ""],
    [28, 163, "Hyderabad", "Masters", 24, "Vegetarian", "Never married", "Never", "Wants", 0, "Our interests are too different"],
    [27, 163, "Hyderabad", "Masters", 28, "Vegetarian", "Never married", "Never", "Wants", 0, "Work is hectic, not the right time"],
    [29, 162, "Bengaluru", "Masters", 31, "Non-vegetarian", "Never married", "Never", "Wants", 0, "I can't do a non-veg household"],
    [28, 165, "Bengaluru", "Masters", 29, "Eggetarian", "Never married", "Never", "Wants", 1, ""],
    [26, 161, "Hyderabad", "Masters", 23, "Vegetarian", "Never married", "Never", "Open", 0, "Her parents wanted a quick answer"],
    [30, 164, "Bengaluru", "Masters", 35, "Vegetarian", "Never married", "Never", "Wants", 0, "Not drawn to her photos"],
  ],
};
for (const id in HISTORY) HISTORY[id] = HISTORY[id].map((r) => ({ ...row(r), accepted: !!r[9], feedback: r[10] }));
for (const c of CLIENTS) HISTORY[c.id] ||= [];

if (typeof module !== "undefined") module.exports = { EDU, CLIENTS, POOL, HISTORY, MATCHMAKERS };
