import { Card, Container, Section } from "@/components/ui";

export default function ResourcesLoading() {
  return (
    <Section className="pt-28 pb-12 sm:pt-32 md:pt-36">
      <Container className="space-y-8" aria-label="Loading resources">
        <div className="max-w-2xl space-y-3">
          <div className="h-4 w-36 animate-pulse rounded bg-soft" />
          <div className="h-12 w-full max-w-xl animate-pulse rounded bg-soft" />
          <div className="h-5 w-full max-w-lg animate-pulse rounded bg-soft" />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((item) => (
            <Card key={item} className="h-52 animate-pulse bg-card">
              <div className="h-full rounded-xl bg-soft" />
            </Card>
          ))}
        </div>
      </Container>
    </Section>
  );
}
