import { notFound } from "next/navigation";

// Session delivery is not implemented. Do not expose a misleading upload flow.
export default function SessionUploadPage() { notFound(); }
