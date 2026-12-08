import { notFound } from "next/navigation";
import { ServiceDetail } from "@/components/sections/ServiceDetail";
import { getServiceByPath } from "@/lib/catalog";
import { serviceMetadata, serviceParams } from "@/lib/service-route";

type Props = { params: Promise<{ service: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return serviceParams("", "service");
}

export async function generateMetadata({ params }: Props) {
  const { service } = await params;
  return serviceMetadata(`/${service}`);
}

export default async function TopLevelServicePage({ params }: Props) {
  const { service: slug } = await params;
  const service = getServiceByPath(`/${slug}`);
  if (!service) notFound();
  return <ServiceDetail service={service} />;
}
