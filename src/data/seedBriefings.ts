import type { BriefingItem, SourceCategory } from "../types";
import { countWords, estimateDurationSec } from "../utils/briefing";

const URBAN_SCRIPT = [
  "Over the past three summers, mid-sized cities from Lyon to Osaka have started treating shade as a piece of core transit infrastructure rather than an aesthetic afterthought. Urban planners studying morning commuter corridors noticed a consistent pattern: when walking routes between rail stations and offices lacked tree cover, foot traffic dropped by nearly a third before nine in the morning.",
  "What surprised researchers most was how little new land these cooling corridors required. By replacing single curb-side parking strips with continuous structural soil trenches, planners doubled the mature canopy volume along narrow blocks without narrowing bike lanes or emergency access. Surface temperatures measured at street level fell between four and seven degrees Celsius during peak afternoon heat.",
  "The secondary effect showed up in transit economics. Cooler approaches made shorter bus transfers far more tolerable, flattening peak demand inside crowded metro hubs. For city budgets, mature canopy maintenance remained a fraction of the energy cost of retrofitting every station platform with enclosed air conditioning.",
].join("\n\n");

const SOLID_STATE_DIALOGUE = [
  {
    speaker: "Alex",
    text: "Let's look at the latest pilot numbers on solid-state battery packs. For years the headlines promised double the range, so what actually shifted in manufacturing this past year?",
  },
  {
    speaker: "Sam",
    text: "The practical breakthrough wasn't energy density alone. It was pressure control inside the cell stack. Earlier prototypes needed heavy steel clamps to keep the solid electrolyte from cracking during fast charging.",
  },
  {
    speaker: "Alex",
    text: "And heavy clamps eat straight into the weight advantage you're trying to gain in the first place.",
  },
  {
    speaker: "Sam",
    text: "Exactly. The newest layered ceramic separators tolerate much lower external pressure and still hold over ninety percent capacity past eight hundred fast-charge cycles. That moves the technology from lab curiosity into small-run commuter vehicles.",
  },
  {
    speaker: "Alex",
    text: "So for ordinary drivers, the win we see first might actually be predictable cold-weather charging rather than a thousand-mile road trip battery.",
  },
  {
    speaker: "Sam",
    text: "That's the key takeaway from the engineering memo. Shorter, flatter charge curves in winter matter far more for daily reliability than headline range numbers.",
  },
];

const QUIET_HOURS_SCRIPT = [
  "Most teams talk about deep work as an individual willpower problem, yet calendar audits tell a very different story. When researchers reviewed six months of schedules across distributed engineering groups, uninterrupted two-hour blocks disappeared primarily because of small, well-intentioned check-ins scattered right through the middle of the morning.",
  "The groups that recovered focus did not ban meetings. They simply grouped collaborative sessions into predictable afternoon windows and treated the hours before eleven o'clock as quiet production time. Written status notes replaced ten-minute syncs, giving everyone room to read carefully before responding.",
  "Within six weeks, both shipping speed and decision quality improved. People stopped rushing through design reviews between calls, and commuters reported arriving at their desks knowing exactly which single problem deserved their full attention first.",
].join("\n\n");

export const STARTER_BRIEFINGS: BriefingItem[] = [
  {
    id: "starter-urban-canopy",
    title: "Why Shaded Corridors Are Reshaping Morning Transit",
    summary:
      "How narrow urban blocks are adding continuous tree canopy to lower heat and steady commuter rail ridership.",
    category: "Article",
    format: "single",
    scriptMode: "brief",
    voice: "Kore",
    style: "Calm, measured, clear morning radio narrator with warm natural phrasing",
    script: URBAN_SCRIPT,
    chapterTitles: ["Shade as transit infrastructure", "Structural soil trenches", "Rider comfort and budgets"],
    coverUrl: "/src/assets/images/cover_urban_canopy_1798804392737.jpg",
    wordCount: countWords(URBAN_SCRIPT),
    durationSec: estimateDurationSec(URBAN_SCRIPT),
    hasAudio: false,
    completed: false,
    playbackPosition: 0,
    createdAt: "2027-01-01T07:10:00.000Z",
    isStarter: true,
  },
  {
    id: "starter-solid-state",
    title: "Solid-State Battery Pilots Move Past Lab Clamps",
    summary:
      "Two hosts unpack why layered ceramic separators make winter fast charging the real near-term milestone.",
    category: "Research Note",
    format: "dialogue",
    scriptMode: "brief",
    voice: "Puck",
    secondaryVoice: "Kore",
    style: "Focused, articulate news briefing host with brisk confident pacing",
    script: SOLID_STATE_DIALOGUE.map((l) => `${l.speaker}: ${l.text}`).join("\n\n"),
    dialogueLines: SOLID_STATE_DIALOGUE,
    chapterTitles: ["Manufacturing shift", "Pressure control", "Weight tradeoff", "Cycle durability", "Winter advantage", "Daily takeaway"],
    coverUrl: "/src/assets/images/cover_solid_state_1798804392216.jpg",
    wordCount: countWords(SOLID_STATE_DIALOGUE.map((l) => l.text).join(" ")),
    durationSec: estimateDurationSec(SOLID_STATE_DIALOGUE.map((l) => l.text).join(" ")),
    hasAudio: false,
    completed: false,
    playbackPosition: 0,
    createdAt: "2027-01-01T07:05:00.000Z",
    isStarter: true,
  },
  {
    id: "starter-quiet-hours",
    title: "Designing Quiet Hours Across Distributed Teams",
    summary:
      "Notes from a six-month calendar audit showing why grouped afternoon meetings restore deep morning focus.",
    category: "Essay",
    format: "single",
    scriptMode: "brief",
    voice: "Charon",
    style: "Relaxed, engaging long-form essay narrator with gentle cadence",
    script: QUIET_HOURS_SCRIPT,
    chapterTitles: ["Calendar fragmentation", "Protected morning blocks", "Measurable focus gains"],
    coverUrl: "/src/assets/images/cover_quiet_hours_1798804392598.jpg",
    wordCount: countWords(QUIET_HOURS_SCRIPT),
    durationSec: estimateDurationSec(QUIET_HOURS_SCRIPT),
    hasAudio: false,
    completed: false,
    playbackPosition: 0,
    createdAt: "2027-01-01T07:00:00.000Z",
    isStarter: true,
  },
];

export const COMPOSER_SAMPLES: Array<{
  label: string;
  title: string;
  category: SourceCategory;
  text: string;
}> = [
  {
    label: "Grid storage memo",
    title: "Iron-Air Batteries and Multi-Day Grid Resilience",
    category: "Research Note",
    text: `Grid Storage Research Notes — Q4 Briefing

- Lithium-ion packs dominate 2-to-4 hour solar shifting, handling evening peak demand efficiently across California and Texas.
- Multi-day wind lulls create a completely different engineering gap: utilities need 60 to 100 hours of firm backup power without tripling substation land area.
- Iron-air systems operate through reversible rusting: discharging oxidizes iron pellets, charging turns iron oxide back into metallic iron using cheap off-peak electricity.
- Round-trip efficiency is much lower (around 40-45% vs. 85%+ for lithium), yet capital cost per kilowatt-hour of energy capacity is roughly one-tenth of lithium-ion racks.
- Key conclusion: iron-air will never power a car or compete on five-minute frequency regulation. Its economic niche is quiet seasonal insurance sitting behind industrial substations when storms knock out solar and wind for three straight days.
- Next milestone to watch: interconnection queue timelines and electrolyte replenishment maintenance costs during the first full winter commercial deployment in Minnesota.`,
  },
  {
    label: "Long-form essay",
    title: "Why Quiet Commutes Improve Complex Decision Making",
    category: "Essay",
    text: `For generations, the daily train or bus ride operated as an accidental buffer between domestic routines and office demands. Behavioral economists often assume travelers treat transit strictly as dead time to be minimized. Yet diary studies across London, Tokyo, and Chicago suggest something subtler: a predictable twenty-five minute window with low visual urgency gives the mind room to consolidate half-formed ideas.

When commuters replace frantic inbox triage with a single long-form audio briefing, comprehension scores on complex technical arguments stay remarkably high. Unlike scanning dense PDFs on a bouncing screen, paced narration forces linear attention. You cannot skim past the caveat in paragraph four or skip straight to the bolded conclusion without noticing the gap.

The practical lesson for knowledge workers is simple. Treat the commute as a curated listening shelf rather than a second desk. Choosing two well-edited pieces the night before—one outside your field and one directly relevant to the next day's memo—turns transit into the calmest hour of the working week.`,
  },
];
