import { useParams } from "@remix-run/react";
import SegmentEditorView from "../components/SegmentEditorView";
export default function PreviewSegmentEditor() {
  const { id } = useParams();
  return <SegmentEditorView id={id || "new"} basePath="/preview" />;
}
