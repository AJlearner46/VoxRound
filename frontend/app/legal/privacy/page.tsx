import type { Metadata } from "next";
import Link from "next/link";
import { PageShell, PageHero, Prose, DraftNotice } from "@/components/marketing/page-shell";

export const metadata: Metadata = {
  title: "Privacy policy (draft): VoxRound",
  description: "What VoxRound collects, why, how long it is kept, and how you can export or delete it.",
};

export default function PrivacyPage() {
  return (
    <PageShell>
      <PageHero eyebrow="Legal" title="Privacy policy" description="Draft template. Last updated: to be set at publication." />
      <Prose>
        <DraftNotice />

        <h2>What we collect</h2>
        <ul>
          <li>
            <strong>Account data:</strong> your email address, name, a hashed password, and profile fields you choose to add (target role,
            experience level).
          </li>
          <li>
            <strong>Interview data:</strong> the interview setup, the text transcript of what you and the interviewer said, and the generated
            scorecard and analytics.
          </li>
          <li>
            <strong>Resume and job description:</strong> only if you provide them, used to personalise questions.
          </li>
          <li>
            <strong>Audio:</strong> your voice is streamed during the call so it can be transcribed. It is stored afterwards only if you opt in
            (see retention below).
          </li>
          <li>
            <strong>Credits:</strong> a ledger of credits granted and used.
          </li>
          <li>
            <strong>Technical data:</strong> the minimum needed to run and secure the service, such as session tokens, IP address and browser
            user-agent for sign-in sessions.
          </li>
        </ul>

        <h2>How we use it</h2>
        <p>
          To run interviews, generate your report, show your history and progress, keep your account secure and prevent abuse. We do not sell your
          data, and we do not use your recordings or transcripts to show advertising.
        </p>

        <h2>Third-party AI providers</h2>
        <p>
          To transcribe speech, generate interviewer replies and synthesise voice, parts of your interview (audio, transcript text, and any resume or
          job description text you added) are sent to the AI providers you or the defaults select, such as hosted language, speech-to-text and
          text-to-speech services. Those providers process the data under their own terms. If you choose local models, that processing stays on the
          operator&apos;s own infrastructure. The provider list shown in the app is the source of truth.
        </p>

        <h2>Retention</h2>
        <ul>
          <li>
            <strong>Audio:</strong> you choose 7, 30 or 90 days, or never store audio. Audio is deleted when the period ends.
          </li>
          <li>
            <strong>Transcripts and reports:</strong> kept until you delete the session or your account.
          </li>
          <li>
            <strong>Account data:</strong> kept while your account is active and removed when you delete it, except where we must keep limited
            records by law.
          </li>
        </ul>

        <h2>Your controls</h2>
        <p>
          From settings you can export your data, delete individual sessions, change audio retention, sign out of other devices and delete your
          account. Reports are private; a read-only link exists only if you create one, and you can revoke it.
        </p>

        <h2>Security</h2>
        <p>
          Passwords are hashed, access uses short-lived tokens, and every session is tied to your account so other users cannot read it. No system is
          perfectly secure, and we will describe incident handling here before launch.
        </p>

        <h2>Children</h2>
        <p>VoxRound is not intended for people under 16.</p>

        <h2>Contact and changes</h2>
        <p>
          A contact address for privacy requests will be added at publication. If this policy changes materially we will notify account holders. See
          also the <Link href="/legal/terms">terms</Link>.
        </p>
      </Prose>
    </PageShell>
  );
}
