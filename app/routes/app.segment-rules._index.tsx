import type { LoaderFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import SegmentRulesView from "../components/SegmentRulesView";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);
  return null;
};

export default function SegmentRules() {
  return <SegmentRulesView basePath="/app" />;
}
