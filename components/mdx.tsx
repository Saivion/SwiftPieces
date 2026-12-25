import defaultMdxComponents from "fumadocs-ui/mdx";
import type { MDXComponents } from "mdx/types";
import { Tab, Tabs } from "fumadocs-ui/components/tabs";
import { Callout as FdCallout } from "fumadocs-ui/components/callout";
import type { ComponentProps } from "react";
import { Step, Steps } from "fumadocs-ui/components/steps";
import { Showcase } from "@/components/docs/showcase";
import { PieceFacts } from "@/components/docs/piece-facts";
import { BlockFacts, ProBlockFacts } from "@/components/blocks/block-facts";
import { CompactCode } from "@/components/docs/compact-code";

/** Fumadocs' callout as a flat Clear glass panel (app/globals.css, .docs-callout). */
function Callout({ className, ...props }: ComponentProps<typeof FdCallout>) {
  return <FdCallout {...props} className={className ? `docs-callout ${className}` : "docs-callout"} />;
}

export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    Tab,
    Tabs,
    Callout,
    Step,
    Steps,
    // A piece's or block's page: Preview and Code, then its facts (scripts/build-registry.ts writes them in).
    Showcase,
    PieceFacts,
    BlockFacts,
    ProBlockFacts,
    // A highlighted code block's contents, compacted at compile time (lib/compact-code.ts).
    CompactCode,
    ...components,
  } satisfies MDXComponents;
}

export const useMDXComponents = getMDXComponents;

declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>;
}
