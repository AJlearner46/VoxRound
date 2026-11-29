import { Reveal } from "@/components/marketing/reveal";
import { Section, SectionHeader } from "@/components/marketing/section";
import { FaqList, GENERAL_FAQ } from "@/components/marketing/faq";

export function FaqSection() {
  return (
    <Section id="faq" labelledBy="faq-title">
      <div className="mx-auto max-w-3xl">
        <SectionHeader id="faq-title" eyebrow="FAQ" title="Questions, answered" />
        <Reveal>
          <FaqList items={GENERAL_FAQ} />
        </Reveal>
      </div>
    </Section>
  );
}
