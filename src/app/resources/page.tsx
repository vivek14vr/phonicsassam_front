import type { Metadata } from "next";
import { ResourcesLibrary } from "@/components/ResourcesLibrary";

export const metadata: Metadata = {
  title: "Teacher Resources | Sketchy Phonics",
  description:
    "Download worksheets, guides, and classroom PDF resources from Sketchy Phonics.",
};

export default function ResourcesPage() {
  return <ResourcesLibrary />;
}
