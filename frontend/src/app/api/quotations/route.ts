import { handleCreateQuotation } from "@/server/handlers";
import { runPublicPost } from "@/server/route-helpers";

export const dynamic = "force-dynamic";

export function POST(req: Request) {
  return runPublicPost(req, handleCreateQuotation);
}
