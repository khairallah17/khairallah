"use client";

import type { ComponentType } from "react";
import type { PostWidget as PostWidgetData } from "@/types/content";
import Convergence from "./Convergence";
import CostSurface from "./CostSurface";
import { DeleteCascade, FileTree, LexiconArchitecture, RagFlow, TicketFlow } from "./Diagrams";
import { LogLossExplorer, SigmoidScrubber, ThresholdLab } from "./Logistic";
import Normalisation from "./Normalisation";
import RegressionPlayground from "./RegressionPlayground";

/* eslint-disable @typescript-eslint/no-explicit-any */
const REGISTRY: Record<string, ComponentType<any>> = {
  "regression-playground": RegressionPlayground,
  "cost-surface": CostSurface,
  convergence: Convergence,
  normalisation: Normalisation,
  sigmoid: SigmoidScrubber,
  "log-loss": LogLossExplorer,
  "threshold-lab": ThresholdLab,
  "ticket-flow": TicketFlow,
  "rag-flow": RagFlow,
  "lexicon-architecture": LexiconArchitecture,
  "file-tree": FileTree,
  "delete-cascade": DeleteCascade,
};

/** Renders a ```widget block from a post. Unknown names fall back to their text. */
export default function PostWidget({ name, props, fallback }: PostWidgetData) {
  const Widget = REGISTRY[name];
  if (!Widget) {
    if (process.env.NODE_ENV !== "production") console.warn(`Unknown post widget: ${name}`);
    return fallback ? <pre>{fallback}</pre> : null;
  }
  return <Widget {...props} fallback={fallback} />;
}
