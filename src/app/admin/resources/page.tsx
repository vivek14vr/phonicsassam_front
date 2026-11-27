"use client";

import { FormEvent, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminShell } from "@/components/AdminShell";
import { useAuth } from "@/components/AuthProvider";
import { DownloadIcon, PdfFileIcon } from "@/components/ResourceIcons";
import {
  AdminListSkeleton,
  Button,
  Card,
  EmptyState,
  Input,
  Label,
  Textarea,
} from "@/components/ui";
import { api } from "@/lib/api";
import {
  formatFileSize,
  formatResourceDate,
  resourceDownloadUrl,
} from "@/lib/resources";
import type { TeacherResource } from "@/lib/types";

type ResourceChanges = Pick<TeacherResource, "title" | "description"> & {
  isPublished?: boolean;
};

function ResourceEditor({
  resource,
  saving,
  deleting,
  onSave,
  onTogglePublished,
  onDelete,
}: {
  resource: TeacherResource;
  saving: boolean;
  deleting: boolean;
  onSave: (changes: Pick<ResourceChanges, "title" | "description">) => void;
  onTogglePublished: () => void;
  onDelete: () => void;
}) {
  const [title, setTitle] = useState(resource.title);
  const [description, setDescription] = useState(resource.description);

  return (
    <Card className="space-y-4">
      <div className="flex min-w-0 items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-soft text-accent">
          <PdfFileIcon />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink" title={resource.fileName}>
            {resource.fileName}
          </p>
          <p className="mt-1 text-xs text-muted">
            {formatFileSize(resource.fileSize)} · Uploaded{" "}
            {formatResourceDate(resource.createdAt)}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
            resource.isPublished
              ? "bg-green-100 text-green-800"
              : "bg-soft text-muted"
          }`}
        >
          {resource.isPublished ? "Published" : "Hidden"}
        </span>
      </div>

      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          onSave({ title: title.trim(), description: description.trim() });
        }}
      >
        <Label htmlFor={`resource-title-${resource._id}`}>
          Title
          <Input
            id={`resource-title-${resource._id}`}
            value={title}
            maxLength={120}
            required
            onChange={(event) => setTitle(event.target.value)}
          />
        </Label>
        <Label htmlFor={`resource-description-${resource._id}`}>
          Description
          <Textarea
            id={`resource-description-${resource._id}`}
            value={description}
            maxLength={600}
            placeholder="What will teachers find in this PDF?"
            onChange={(event) => setDescription(event.target.value)}
          />
        </Label>
        <Button type="submit" size="sm" variant="accent" disabled={saving || !title.trim()}>
          {saving ? "Saving…" : "Save details"}
        </Button>
      </form>

      <div className="flex flex-wrap gap-2 border-t border-line pt-4">
        {resource.isPublished ? (
          <a
            href={resourceDownloadUrl(resource._id)}
            download={resource.fileName}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-ink bg-white px-3 py-2 text-sm font-semibold text-ink transition-colors hover:bg-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <DownloadIcon className="h-4 w-4" />
            Download
          </a>
        ) : null}
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={saving}
          onClick={onTogglePublished}
        >
          {resource.isPublished ? "Hide from website" : "Publish"}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="danger"
          disabled={deleting}
          onClick={onDelete}
        >
          {deleting ? "Deleting…" : "Delete"}
        </Button>
      </div>
    </Card>
  );
}

export default function AdminResourcesPage() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");
  const [actionError, setActionError] = useState("");

  const resourcesQuery = useQuery({
    queryKey: ["admin", "resources"],
    enabled: Boolean(token),
    queryFn: () =>
      api.get<{ resources: TeacherResource[] }>("/resources", token),
  });

  const refreshResources = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin", "resources"] });
    await queryClient.invalidateQueries({ queryKey: ["resources", "public"] });
  };

  const uploadMutation = useMutation({
    mutationFn: (form: FormData) =>
      api.post<{ resource: TeacherResource }>("/resources", form, token),
    onSuccess: async () => {
      setTitle("");
      setDescription("");
      setFile(null);
      setFormError("");
      setFormSuccess("PDF uploaded and published successfully.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      await refreshResources();
    },
    onError: (error: Error) => {
      setFormSuccess("");
      setFormError(error.message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: Partial<ResourceChanges> }) =>
      api.put<{ resource: TeacherResource }>(`/resources/${id}`, changes, token),
    onSuccess: async () => {
      setActionError("");
      await refreshResources();
    },
    onError: (error: Error) => setActionError(error.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      api.delete<{ message: string }>(`/resources/${id}`, undefined, token),
    onSuccess: async () => {
      setActionError("");
      await refreshResources();
    },
    onError: (error: Error) => setActionError(error.message),
  });

  function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setFormSuccess("");

    if (!title.trim()) {
      setFormError("Add a title for the resource.");
      return;
    }
    if (!file) {
      setFormError("Choose a PDF file to upload.");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setFormError("The PDF must be 20 MB or smaller.");
      return;
    }

    const form = new FormData();
    form.append("title", title.trim());
    form.append("description", description.trim());
    form.append("file", file);
    uploadMutation.mutate(form);
  }

  const resources = resourcesQuery.data?.resources ?? [];

  return (
    <AdminShell
      title="Teacher Resources"
      description="Upload and manage PDF materials that teachers can download from the public Resources page."
    >
      <Card>
        <form className="space-y-4" onSubmit={handleUpload}>
          <div>
            <h2 className="font-display text-xl font-semibold text-ink">
              Upload a PDF
            </h2>
            <p className="mt-1 text-sm text-muted">
              The PDF is published immediately. Maximum file size: 20 MB.
            </p>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Label htmlFor="resource-title">
              Title <span className="text-red-600">*</span>
              <Input
                id="resource-title"
                value={title}
                required
                maxLength={120}
                placeholder="Example: Phonics worksheet — Level 1"
                onChange={(event) => setTitle(event.target.value)}
              />
            </Label>
            <Label htmlFor="resource-file">
              PDF file <span className="text-red-600">*</span>
              <Input
                ref={fileInputRef}
                id="resource-file"
                type="file"
                accept="application/pdf,.pdf"
                required
                className="cursor-pointer file:mr-3 file:rounded-md file:border-0 file:bg-soft file:px-3 file:py-1 file:font-semibold file:text-ink"
                onChange={(event) => {
                  const nextFile = event.target.files?.[0] || null;
                  setFile(nextFile);
                  if (nextFile && !title.trim()) {
                    setTitle(nextFile.name.replace(/\.pdf$/i, "").replace(/[-_]+/g, " "));
                  }
                }}
              />
            </Label>
          </div>

          <Label htmlFor="resource-description">
            Description
            <Textarea
              id="resource-description"
              value={description}
              maxLength={600}
              placeholder="Briefly explain what the PDF contains and who it is for."
              onChange={(event) => setDescription(event.target.value)}
            />
          </Label>

          {file ? (
            <p className="text-sm text-muted">
              Selected: <span className="font-semibold text-ink">{file.name}</span>{" "}
              ({formatFileSize(file.size)})
            </p>
          ) : null}
          {formError ? (
            <p className="text-sm text-red-700" role="alert">
              {formError}
            </p>
          ) : null}
          {formSuccess ? (
            <p className="text-sm text-green-800" role="status">
              {formSuccess}
            </p>
          ) : null}

          <Button type="submit" variant="accent" disabled={uploadMutation.isPending}>
            {uploadMutation.isPending ? "Uploading PDF…" : "Upload and publish"}
          </Button>
        </form>
      </Card>

      <div className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-ink">
              Resource library ({resources.length})
            </h2>
            <p className="mt-1 text-sm text-muted">
              Edit details, hide a PDF, or remove it permanently.
            </p>
          </div>
          <Button href="/resources" variant="outline" size="sm">
            View public page
          </Button>
        </div>

        {actionError ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
            {actionError}
          </p>
        ) : null}

        {resourcesQuery.isLoading ? (
          <AdminListSkeleton />
        ) : resourcesQuery.error ? (
          <Card className="border-red-200 bg-red-50 text-sm text-red-700" role="alert">
            {(resourcesQuery.error as Error).message}
          </Card>
        ) : resources.length === 0 ? (
          <EmptyState>No PDFs yet. Upload the first resource above.</EmptyState>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {resources.map((resource) => (
              <ResourceEditor
                key={`${resource._id}-${resource.updatedAt}`}
                resource={resource}
                saving={
                  updateMutation.isPending &&
                  updateMutation.variables?.id === resource._id
                }
                deleting={
                  deleteMutation.isPending &&
                  deleteMutation.variables === resource._id
                }
                onSave={(changes) =>
                  updateMutation.mutate({ id: resource._id, changes })
                }
                onTogglePublished={() =>
                  updateMutation.mutate({
                    id: resource._id,
                    changes: { isPublished: !resource.isPublished },
                  })
                }
                onDelete={() => {
                  if (
                    window.confirm(
                      `Delete “${resource.title}” and its PDF permanently?`
                    )
                  ) {
                    deleteMutation.mutate(resource._id);
                  }
                }}
              />
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
