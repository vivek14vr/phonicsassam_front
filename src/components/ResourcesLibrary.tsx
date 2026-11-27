"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DownloadIcon, PdfFileIcon, SearchIcon } from "@/components/ResourceIcons";
import {
  Button,
  Card,
  Container,
  EmptyState,
  Input,
  Section,
} from "@/components/ui";
import { api } from "@/lib/api";
import {
  formatFileSize,
  formatResourceDate,
  resourceDownloadUrl,
} from "@/lib/resources";
import type { PublicTeacherResource } from "@/lib/types";

function ResourceSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2" aria-label="Loading resources">
      {[0, 1, 2, 3].map((item) => (
        <Card key={item} className="animate-pulse space-y-4" aria-hidden="true">
          <div className="flex gap-4">
            <div className="h-12 w-12 shrink-0 rounded-xl bg-soft" />
            <div className="flex-1 space-y-2">
              <div className="h-5 w-3/4 rounded bg-soft" />
              <div className="h-4 w-1/3 rounded bg-soft" />
            </div>
          </div>
          <div className="h-4 w-full rounded bg-soft" />
          <div className="h-11 w-full rounded-lg bg-soft" />
        </Card>
      ))}
    </div>
  );
}

export function ResourcesLibrary() {
  const [search, setSearch] = useState("");
  const resourcesQuery = useQuery({
    queryKey: ["resources", "public"],
    queryFn: () =>
      api.get<{ resources: PublicTeacherResource[] }>("/resources/public"),
  });

  const resources = useMemo(
    () => resourcesQuery.data?.resources ?? [],
    [resourcesQuery.data?.resources]
  );
  const filteredResources = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return resources;
    return resources.filter((resource) =>
      [resource.title, resource.description, resource.fileName]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [resources, search]);

  return (
    <div className="bg-background">
      <Section className="pt-28 pb-12 sm:pt-32 md:pt-36">
        <Container className="space-y-8">
          <div className="grid items-end gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
                Teacher Resources
              </p>
              <h1 className="font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
                Classroom PDFs, ready to download
              </h1>
              <p className="max-w-xl text-base leading-7 text-muted">
                Find worksheets, guides, and teaching materials shared by
                Sketchy Phonics. Choose a resource and download the PDF to your
                phone or computer.
              </p>
            </div>

            {resources.length > 0 ? (
              <label className="relative block">
                <span className="sr-only">Search resources</span>
                <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
                <Input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search resources"
                  className="h-12 pl-11 text-base"
                />
              </label>
            ) : null}
          </div>

          {resourcesQuery.isLoading ? (
            <ResourceSkeleton />
          ) : resourcesQuery.error ? (
            <Card className="space-y-4 border-red-200 bg-red-50" role="alert">
              <div>
                <h2 className="font-semibold text-red-900">
                  Resources could not be loaded
                </h2>
                <p className="mt-1 text-sm text-red-700">
                  {(resourcesQuery.error as Error).message}. Please try again.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => resourcesQuery.refetch()}
              >
                Try again
              </Button>
            </Card>
          ) : resources.length === 0 ? (
            <EmptyState className="text-center">
              <PdfFileIcon className="mx-auto mb-4 h-10 w-10 text-accent" />
              <h2 className="font-display text-xl font-semibold text-ink">
                Resources are coming soon
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6">
                New classroom PDFs will appear here as soon as they are
                published.
              </p>
            </EmptyState>
          ) : filteredResources.length === 0 ? (
            <EmptyState className="text-center">
              <h2 className="font-display text-xl font-semibold text-ink">
                No matching resources
              </h2>
              <p className="mt-2 text-sm">Try a different word or clear the search.</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => setSearch("")}
              >
                Clear search
              </Button>
            </EmptyState>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-muted" aria-live="polite">
                {filteredResources.length}{" "}
                {filteredResources.length === 1 ? "resource" : "resources"}
                {search.trim() ? " found" : " available"}
              </p>
              <div className="grid gap-4 md:grid-cols-2">
                {filteredResources.map((resource) => (
                  <Card
                    key={resource._id}
                    className="flex h-full flex-col gap-5 transition-shadow hover:shadow-[0_14px_35px_-24px_rgba(17,17,17,0.35)]"
                  >
                    <div className="flex min-w-0 gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-soft text-accent">
                        <PdfFileIcon />
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-display text-xl font-semibold leading-snug text-ink">
                          {resource.title}
                        </h2>
                        <p className="mt-1 text-xs font-semibold uppercase tracking-[0.1em] text-muted">
                          PDF · {formatFileSize(resource.fileSize)}
                          {formatResourceDate(resource.createdAt)
                            ? ` · ${formatResourceDate(resource.createdAt)}`
                            : ""}
                        </p>
                      </div>
                    </div>

                    {resource.description ? (
                      <p className="flex-1 text-sm leading-6 text-muted">
                        {resource.description}
                      </p>
                    ) : (
                      <p className="flex-1 text-sm leading-6 text-muted">
                        Download this teaching resource as a PDF.
                      </p>
                    )}

                    <a
                      href={resourceDownloadUrl(resource._id)}
                      download={resource.fileName}
                      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                      aria-label={`Download ${resource.title} PDF`}
                    >
                      <DownloadIcon />
                      Download PDF
                    </a>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </Container>
      </Section>
    </div>
  );
}
