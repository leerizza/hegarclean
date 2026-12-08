import { notFound } from "next/navigation";
import { ServiceDetail } from "@/components/sections/ServiceDetail";
import { getServiceByPath } from "@/lib/catalog";
import { serviceMetadata, serviceParams } from "@/lib/service-route";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return serviceParams("/jasa-cleaning", "slug");
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return serviceMetadata(`/jasa-cleaning/${slug}`);
}

export default async function CleaningServicePage({ params }: Props) {
  const { slug } = await params;
  const service = getServiceByPath(`/jasa-cleaning/${slug}`);
  if (!service) notFound();
  return <ServiceDetail service={service} />;
}
