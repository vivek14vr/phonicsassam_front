"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { FormEvent, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { useAuth } from "@/components/AuthProvider";
import {
  Button,
  Card,
  Input,
  Label,
  Select,
  Textarea,
  AdminListSkeleton,
} from "@/components/ui";
import { api } from "@/lib/api";
import type { City } from "@/lib/types";

export default function AdminCitiesPage() {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  const [selectedCityId, setSelectedCityId] = useState("");
  const [cityName, setCityName] = useState("");
  const [cityState, setCityState] = useState("");
  const [cityDescription, setCityDescription] = useState("");
  const [cityCover, setCityCover] = useState<File | null>(null);
  const [formError, setFormError] = useState("");

  const citiesQuery = useQuery({
    queryKey: ["admin", "cities"],
    enabled: Boolean(token),
    queryFn: () => api.get<{ cities: City[] }>("/cities", token),
  });

  const cities = citiesQuery.data?.cities ?? [];
  const activeCityId = selectedCityId || cities[0]?._id || "";

  const activeCity = cities.find((city) => city._id === activeCityId);

  const createCity = useMutation({
    mutationFn: async () => {
      const form = new FormData();
      form.append("name", cityName);
      form.append("state", cityState);
      form.append("description", cityDescription);
      form.append("isPublished", "true");
      if (cityCover) form.append("coverImage", cityCover);
      return api.post<{ city: City }>("/cities", form, token);
    },
    onSuccess: async (data) => {
      setCityName("");
      setCityState("");
      setCityDescription("");
      setCityCover(null);
      setFormError("");
      setSelectedCityId(data.city._id);
      await queryClient.invalidateQueries({ queryKey: ["admin", "cities"] });
    },
    onError: (error: Error) => setFormError(error.message),
  });

  const deleteCity = useMutation({
    mutationFn: (id: string) => api.delete(`/cities/${id}`, undefined, token),
    onSuccess: async () => {
      setSelectedCityId("");
      await queryClient.invalidateQueries({ queryKey: ["admin", "cities"] });
      await queryClient.invalidateQueries({ queryKey: ["admin", "events"] });
      await queryClient.invalidateQueries({ queryKey: ["events"] });
    },
  });

  return (
    <AdminShell
      title="Cities"
      description="Add the cities used to organize location galleries."
    >
      {formError ? (
        <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {formError}
        </p>
      ) : null}

      <div className="max-w-2xl">
        <Card>
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              createCity.mutate();
            }}
            className="space-y-3"
          >
            <h2 className="text-lg font-bold text-ink">Add city</h2>
            <p className="text-xs text-muted">
              Add the city and state visitors will see on gallery cards.
            </p>
            <Label>
              <span>City name</span>
              <Input
                placeholder="e.g. Guwahati"
                value={cityName}
                onChange={(e) => setCityName(e.target.value)}
                required
              />
            </Label>
            <Label>
              <span>State</span>
              <Input
                placeholder="e.g. Assam"
                value={cityState}
                onChange={(e) => setCityState(e.target.value)}
                required
              />
            </Label>
            <Label>
              <span>Description (optional)</span>
              <Textarea
                placeholder="Short details about this location"
                value={cityDescription}
                onChange={(e) => setCityDescription(e.target.value)}
              />
            </Label>
            <Label>
              <span>Cover image (optional)</span>
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => setCityCover(e.target.files?.[0] ?? null)}
              />
            </Label>
            <Button type="submit" disabled={createCity.isPending}>
              {createCity.isPending ? "Saving..." : "Add city"}
            </Button>
          </form>
        </Card>
      </div>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-ink">Manage cities</h2>
            <p className="text-sm text-muted">
              Select a city to review or delete it.
            </p>
          </div>
          {cities.length > 0 ? (
            <Select
              aria-label="Select city to manage"
              value={activeCityId}
              onChange={(e) => setSelectedCityId(e.target.value)}
              className="max-w-xs"
            >
              {cities.map((city) => (
                <option key={city._id} value={city._id}>
                  {city.name}, {city.state}
                </option>
              ))}
            </Select>
          ) : null}
        </div>

        {citiesQuery.isLoading ? (
          <AdminListSkeleton rows={2} />
        ) : cities.length === 0 ? (
          <p className="text-sm text-muted">No cities yet.</p>
        ) : activeCity ? (
          <Card className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                {activeCity.coverImage?.url ? (
                  <Image
                    src={activeCity.coverImage.url}
                    alt={activeCity.name}
                    width={56}
                    height={56}
                    className="h-14 w-14 rounded-xl object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-soft text-xs text-muted">
                    N/A
                  </div>
                )}
                <div>
                  <p className="font-semibold text-ink">{activeCity.name}</p>
                  <p className="text-sm text-muted">{activeCity.state}</p>
                  {activeCity.description ? (
                    <p className="mt-1 max-w-xl text-sm text-muted">
                      {activeCity.description}
                    </p>
                  ) : null}
                </div>
              </div>
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  if (
                    confirm(
                      `Delete ${activeCity.name} and all its location galleries?`
                    )
                  ) {
                    deleteCity.mutate(activeCity._id);
                  }
                }}
              >
                Delete city
              </Button>
            </div>
          </Card>
        ) : null}
      </section>
    </AdminShell>
  );
}
