import type { LoaderFunctionArgs } from "@remix-run/node";
import { useParams } from "@remix-run/react";
import { authenticate } from "../shopify.server";
import SegmentEditorView from "../components/SegmentEditorView";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);
  return null;
};

export default function SegmentEditor() {
  const { id } = useParams();
  return <SegmentEditorView id={id || "new"} basePath="/app" embedded />;
}
