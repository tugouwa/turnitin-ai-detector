// The sample the home tool's "Load sample" button loads: a real excerpt, not a
// synthetic demo — the lead of Wikipedia's "Artificial intelligence in
// education" article (CC BY-SA 4.0), lightly adapted (wiki markup and
// reference tags stripped). Credited as the licence asks; the source link is
// live. The credit renders under the paste box whenever the sample is loaded.
export const SAMPLE_DRAFT = {
  text: [
    "Artificial intelligence in education (often abbreviated as AIEd) is a subfield of educational technology that examines the integration, impact, and ethical boundaries of artificial intelligence (AI) in learning environments. This includes ongoing debates over how, when, and whether AI tools should be used in educational settings, alongside broader conversations of data-driven decision-making, AI ethics, data privacy, and AI literacy.",
    "Originating with computer-based instruction systems in the 1960s and 1970s, the field expanded rapidly in the 2020s with the release of generative AI and large language models. AI platforms used in educational settings include OpenAI's ChatGPT, Anthropic's Claude, Google's Gemini, and Microsoft Copilot, as well as specialized tutoring software and interactive textbooks.",
    "Classroom applications and usage includes tools for both teachers and students. Some teachers use AI for personalized studying, automated assessments, and Q&As. Some students use AI for tutoring, brainstorming ideas, learning languages, and accessibility support.",
    "The widespread use of AI has raised concerns about cheating, fairness for all students, and hidden bias in AI tools. In response, schools, universities, and governments have taken different approaches, including bans, AI detectors and official rules for classroom use.",
  ].join("\n\n"),
  credit: "Sample text: Wikipedia, “Artificial intelligence in education” (CC BY-SA 4.0), lightly adapted.",
  sourceUrl: "https://en.wikipedia.org/wiki/Artificial_intelligence_in_education",
} as const;
