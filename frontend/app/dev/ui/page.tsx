import { notFound } from "next/navigation";
import { UiShowcase } from "./showcase";

export const metadata = { title: "UI kit — VoxRound", robots: { index: false } };

/** Dev-only design-system gallery. Hidden in production unless NEXT_PUBLIC_ENABLE_DEV_UI=1. */
export default function DevUiPage() {
  if (process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_ENABLE_DEV_UI !== "1") notFound();
  return <UiShowcase />;
}
