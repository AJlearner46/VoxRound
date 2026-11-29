import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { GlassCard } from "@/components/primitives/glass-card";
import { FREE_CREDITS } from "@/lib/config";

export const GENERAL_FAQ = [
  {
    q: "How does the voice interview work?",
    a: "You talk to the interviewer in your browser. It detects when you have finished speaking, transcribes your answer, decides what to ask next and replies in a synthetic voice. Scoring happens after you hang up.",
  },
  {
    q: "Do I need to upload a resume?",
    a: "No. A resume and job description are optional. If you add them, the interviewer grounds its questions in your skills and the role, and you can edit the extracted skills before you start.",
  },
  {
    q: "What does it cost?",
    a: `New accounts start with ${FREE_CREDITS} free credits. After that you buy credit packs; 1 credit is 1 interview minute. Pack prices shown today are placeholders while payments are being built.`,
  },
  {
    q: "Is my audio stored?",
    a: "You choose. In settings you can keep audio for 7, 30 or 90 days, or not store it at all. The transcript and scorecard are kept so you can review your history. You can export or delete your data at any time.",
  },
  {
    q: "Which AI models does it use?",
    a: "You can pick the language model, speech-to-text and text-to-speech per session, from hosted providers or local ones. Sensible defaults are pre-selected, so you never have to choose.",
  },
  {
    q: "How is the score calculated?",
    a: "After the call, a rubric pass scores five dimensions: technical depth, problem solving, communication, ownership and impact, and role fit. Each score comes with evidence from your own answers. It is practice feedback, not a prediction of a real hiring decision.",
  },
];

export const PRICING_FAQ = [
  {
    q: "What happens if a session fails?",
    a: "A session that fails on our side is free. Credits are only used for the minutes you actually interview.",
  },
  {
    q: "Do credits expire?",
    a: "Expiry rules are not finalised yet and will be stated here before paid packs launch.",
  },
  {
    q: "Is scoring charged separately?",
    a: "No. Analysis, the scorecard and suggested answers are included in the per-minute credit.",
  },
  {
    q: "Are the prices final?",
    a: "No. The prices shown are placeholders until payments are connected. Credit amounts and the credit rule are how the product is designed to work.",
  },
  ...GENERAL_FAQ.slice(2, 4),
];

export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  return (
    <GlassCard padding="none" className="px-5 sm:px-7">
      <Accordion type="single" collapsible>
        {items.map((f, i) => (
          <AccordionItem key={f.q} value={`q${i}`}>
            <AccordionTrigger>{f.q}</AccordionTrigger>
            <AccordionContent>{f.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </GlassCard>
  );
}
