// Step-by-step maths helper: the student types a problem, picks what they
// want and their class, and gets a ready prompt for any chat AI. Built in the
// browser; nothing is stored or sent. Our own wording.

export type MathMode = "solve" | "check" | "practice" | "explain";
export type MathInput = { problem: string; working: string; mode: MathMode; level: string; language: string };

export const PROBLEM_MAX = 600;
export const WORKING_MAX = 1200;

export const MATH_MODES: { id: MathMode; label: string }[] = [
  { id: "solve", label: "Solve it step by step" },
  { id: "check", label: "Check my working" },
  { id: "practice", label: "Give me practice problems like this" },
  { id: "explain", label: "Explain the idea behind it" },
];

export const MATH_LEVELS = ["Class 6 to 8", "Class 9 and 10", "Class 11 and 12", "College", "Competitive exam (JEE, NEET, CAT and similar)"] as const;
export const MATH_LANGUAGES = ["English", "Tamil", "Tamil and English", "Hindi", "Hindi and English", "Telugu", "Kannada", "Malayalam"] as const;

export const DEFAULT_MATH_INPUT: MathInput = { problem: "", working: "", mode: "solve", level: "Class 9 and 10", language: "English" };

function clean(value: string, max: number): string {
  return value.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, max).trim();
}

const RULES =
  "Use plain words and show every step on its own line, with one short reason for each step. Do not skip steps that a student at this level would find hard. At the end, check the answer by putting it back into the original problem, and show that check. If the problem is unclear or has a typo, say so and ask me before solving.";

export function buildMathPrompt(input: MathInput): string {
  const problem = clean(input.problem, PROBLEM_MAX) || "[type the problem here, for example 2x + 5 = 17]";
  const level = MATH_LEVELS.includes(input.level as (typeof MATH_LEVELS)[number]) ? input.level : DEFAULT_MATH_INPUT.level;
  const language = MATH_LANGUAGES.includes(input.language as (typeof MATH_LANGUAGES)[number]) ? input.language : "English";
  const who = `I am a student at the ${level} level. Answer in ${language}.`;
  switch (input.mode) {
    case "check": {
      const working = clean(input.working, WORKING_MAX) || "[paste your working, one step per line]";
      return [
        `Act as a patient maths teacher. ${who}`,
        `Here is the problem: ${problem}`,
        `Here is my working:\n${working}`,
        "Go through my working line by line. For each line, say if it is right. At the first mistake, stop and explain what went wrong and why, then show the correct step. Do not just give me the final answer: let me try the rest myself, and give one hint for the next step.",
        "Use plain words, and check the final answer by putting it back into the original problem.",
      ].join("\n\n");
    }
    case "practice":
      return [
        `Act as a maths teacher setting homework. ${who}`,
        `Here is a problem I am learning: ${problem}`,
        "Give me 5 practice problems of the same kind, from easy to hard. Number them. Do not show the answers yet. When I send my answers, check each one, show the correct steps for any I got wrong, and tell me which kind of mistake I keep making.",
      ].join("\n\n");
    case "explain":
      return [
        `Act as a friendly maths teacher. ${who}`,
        `Here is the problem: ${problem}`,
        "Before solving, explain the idea or rule this problem uses, as if I am seeing it for the first time, with one everyday example. Then solve this problem step by step using that idea, and end with one similar question for me to try.",
        RULES,
      ].join("\n\n");
    default:
      return [`Act as a patient maths teacher. ${who}`, `Solve this step by step: ${problem}`, RULES].join("\n\n");
  }
}
