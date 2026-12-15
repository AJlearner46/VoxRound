import type { Metadata } from "next";
import Link from "next/link";
import { PageShell, PageHero, Prose } from "@/components/marketing/page-shell";
import { CREDIT_RULE } from "@/lib/packs";
import { FREE_CREDITS } from "@/lib/config";

export const metadata: Metadata = {
  title: "How VoxRound works: docs",
  description: "Interview stages, the scoring rubric, credits and privacy, in plain language.",
};

const RUBRIC = [
  ["Communication", "Clarity, pace and how well you stay on the question."],
  ["Technical depth", "Accuracy and depth of the technical content in your answers."],
  ["Problem solving", "How you break down a problem and reason about trade-offs."],
  ["Ownership and impact", "Whether you describe your own contribution and its outcome."],
  ["Role fit", "How well your answers match the role and level you chose."],
];

export default function DocsPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow="Docs"
        title="How VoxRound works"
        description="A short tour of an interview, how it is scored, what credits are and what happens to your data."
      />
      <Prose>
        <h2>Setting up</h2>
        <p>
          Choose a role, a level (junior to staff), an interview type (technical, behavioral, system design or mixed) and a length. You can add a
          resume and a job description; the app extracts skills from them and lets you edit the list before you start. Then pick an interviewer
          persona. Language model, speech-to-text and text-to-speech defaults are pre-selected, and you can change them under Advanced.
        </p>

        <h2>Interview stages</h2>
        <p>An interview moves through stages, shown as a progress track in the room. Which stages appear depends on the interview type.</p>
        <ol>
          <li>
            <strong>Intro.</strong> A scripted greeting, so the first words need no model round-trip.
          </li>
          <li>
            <strong>Resume.</strong> Questions about your background, when you provided one.
          </li>
          <li>
            <strong>Technical.</strong> Role-specific questions. Follow-ups are generated from your previous answer.
          </li>
          <li>
            <strong>Behavioral.</strong> Situation-based questions about how you work.
          </li>
          <li>
            <strong>Wrap-up.</strong> Your questions and a closing line.
          </li>
        </ol>
        <p>
          The interviewer waits for you to finish speaking before it replies. If you pause to think, it should wait rather than jump in; this is
          still being tuned. Everything expensive, including scoring, runs after you hang up.
        </p>

        <h2>Scoring rubric</h2>
        <p>After the call, your transcript is scored on five dimensions, each with a short justification quoted from your answers.</p>
        <ul>
          {RUBRIC.map(([k, v]) => (
            <li key={k}>
              <strong>{k}.</strong> {v}
            </li>
          ))}
        </ul>
        <p>
          The report also shows an overall score out of 100, a hiring-signal band (strong hire, hire, lean no, no), speaking analytics (pace, filler
          words, pauses, talk-time ratio), question-by-question feedback with a stronger answer, and three actions for next time. The score is
          practice feedback from an AI model. It is not a prediction of a real hiring decision, and it can be wrong.
        </p>

        <h2>Credits</h2>
        <p>
          {CREDIT_RULE} New accounts receive {FREE_CREDITS} free credits. See <Link href="/pricing">pricing</Link> for packs; prices are placeholders
          for now.
        </p>

        <h2>Privacy</h2>
        <p>
          Your account, transcripts and reports are private to you. Audio retention is your choice: 7, 30 or 90 days, or not at all. You can export or
          delete your data from settings. Read the full <Link href="/legal/privacy">privacy policy</Link> draft.
        </p>
      </Prose>
    </PageShell>
  );
}
