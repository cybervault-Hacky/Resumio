import { SectionHeading } from "./section";

const EXCHANGE = [
  { who: "Your note", text: "handled customer complaints and made replies faster" },
  {
    who: "Resumio asks",
    text: "How many complaints did you handle in a typical week? How long did a reply take before and after?",
  },
  { who: "You add", text: "about 120 a week, went from 2 days to 6 hours" },
];

export function AiShowcase() {
  return (
    <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-16">
      <div>
        <SectionHeading title="AI that asks before it assumes">
          Suggestions come only from what you tell it. It will not add an employer, a degree or a number you
          did not give. When something important is missing, it asks.
        </SectionHeading>
        <p className="mt-4 max-w-xl leading-relaxed text-muted">
          Use it for summaries, work and project descriptions, achievements and skills. You decide what goes
          on the page, and everything stays editable.
        </p>
      </div>
      <figure className="overflow-hidden rounded-xl border border-line bg-surface">
        <figcaption className="border-b border-line px-5 py-3 text-sm text-muted">Example</figcaption>
        <dl className="flex flex-col gap-5 p-5 sm:p-6">
          {EXCHANGE.map((step) => (
            <div key={step.who} className="grid gap-1 sm:grid-cols-[7.5rem_1fr] sm:gap-4">
              <dt className="text-sm font-medium text-muted sm:pt-0.5">{step.who}</dt>
              <dd className="leading-relaxed">{step.text}</dd>
            </div>
          ))}
          <div className="grid gap-1 rounded-lg bg-primary-soft p-4 sm:grid-cols-[6.5rem_1fr] sm:gap-4">
            <dt className="text-sm font-medium text-primary sm:pt-0.5">Suggested line</dt>
            <dd className="leading-relaxed font-medium">
              Handled about 120 customer complaints a week and cut reply time from 2 days to 6 hours.
            </dd>
          </div>
        </dl>
      </figure>
    </div>
  );
}
