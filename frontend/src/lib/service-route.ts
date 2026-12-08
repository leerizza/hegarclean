import type { Metadata } from "next";
import { getServiceByPath, isServicePublic, visibleServices } from "@/lib/catalog";
import { buildMetadata } from "@/lib/seo";

/** Static params for services whose path is "<prefix>/<slug>". */
export function serviceParams(prefix: string, key: string): Record<string, string>[] {
  return visibleServices()
    .filter((s) => s.path.startsWith(`${prefix}/`) && s.path.split("/").length === prefix.split("/").length + 1)
    .map((s) => ({ [key]: s.path.slice(prefix.length + 1) }));
}

export function serviceMetadata(path: string): Metadata {
  const service = getServiceByPath(path);
  if (!service) return {};
  return buildMetadata({
    title: service.seo.title,
    description: service.seo.description,
    path: service.path,
    noindex: !isServicePublic(service),
  });
}
