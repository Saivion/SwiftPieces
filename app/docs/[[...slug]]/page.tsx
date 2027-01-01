import type { Metadata } from "next";
import { DoorLock } from "@/components/advent/door-lock";
import { doorOf } from "@/lib/advent";
import { doorMetadata } from "@/lib/advent-metadata";
import { NewBadge } from "@/components/ui/new-badge";
import { ProBadge } from "@/components/ui/pro-badge";
import { notFound, redirect } from "next/navigation";
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
} from "fumadocs-ui/layouts/docs/page";
import { createRelativeLink } from "fumadocs-ui/mdx";
import { source } from "@/lib/source";
import { getMDXComponents } from "@/components/mdx";
import { Showcase } from "@/components/docs/showcase";
import { Byline } from "@/components/docs/byline";
import lastmod from "@/registry/__registry__/lastmod.json";
import { pieceImage, pieceImageAlt } from "@/lib/piece-media";
import { PieceInstall } from "@/components/docs/piece-install";
import {
  getBlock,
  getProBlock,
  getRegistryItem,
  getRegistryIndex,
  piecePath,
} from "@/lib/registry";
import { BlockGrid } from "@/components/blocks/block-grid";
import { blockCards } from "@/lib/block-cards";
import { blockCategories } from "@/lib/blocks";
import { ShowcaseGrid } from "@/components/sections/showcase";
import { GameCardGrid, ProCardGrid } from "@/components/docs/pro-cards";
import { DocsAside, DocsAsideColumn } from "@/components/docs/docs-aside";
import { PieceRelated } from "@/components/docs/piece-related";
import { JsonLd } from "@/components/seo/json-ld";
import { choosingFaqs } from "@/lib/choosing";
import {
  AUTHOR_ID,
  authorJsonLd,
  breadcrumbJsonLd,
  faqJsonLd,
  ORG_ID,
  pageMetadata,
  SOFTWARE_ID,
  WEBSITE_ID,
} from "@/lib/seo";
import { pieceDescription, piecePhrase, pieceTitle } from "@/lib/piece-seo";
import { categoryHubPath, getHub } from "@/lib/hubs";
import { categories } from "@/lib/categories";
import { site } from "@/lib/site";
import type {
  BlockIndexEntry,
  RegistryIndexEntry,
} from "@/lib/registry-schema";

type Props = { params: Promise<{ slug?: string[] }> };

export default async function Page(props: Props) {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) {
    const legacy =
      params.slug?.length === 2 ? getRegistryItem(params.slug[1]) : null;
    if (legacy) redirect(piecePath(legacy));
    notFound();
  }

  const MDX = page.data.body;
  const item = page.data.piece ? getRegistryItem(page.data.piece) : null;
  const block = page.data.block ? getBlock(page.data.block) : null;
  const proBlock = page.data.proBlock ? getProBlock(page.data.proBlock) : null;
  const isBlocksIndex = Boolean(page.data.blocks);
  const isIndex = Boolean(page.data.index);
  const proType = page.data.pro;
  // Grids and Pro blocks' pages (a few lines and a still) take the full width, without "On this page".
  const wide =
    isIndex || isBlocksIndex || Boolean(proType) || Boolean(proBlock);
  const hasToc = !wide && page.data.toc.length > 0;
  const fresh = item?.isNew || block?.isNew || proBlock?.isNew;
  // A block page ends with its neighbours: the same category first, then the rest.
  const related =
    block || proBlock
      ? blockCards()
          .filter((c) => c.name !== (block ?? proBlock)!.name)
          .sort(
            (a, b) =>
              Number(b.category === (block ?? proBlock)!.category) -
              Number(a.category === (block ?? proBlock)!.category),
          )
      : [];
  const aside = <DocsAside seed={params.slug?.join("/") ?? "index"} />;

  return (
    <DoorLock door={doorOf(item?.added)}>
      <DocsPage
        toc={hasToc ? page.data.toc : []}
        full={wide}
        // Pro sits at the foot of the right column on every docs page: under "On this page" where there
        // is one, on its own where there is not (the full-width grids). What's new is in the sidebar.
        tableOfContent={
          hasToc
            ? { footer: aside }
            : {
                enabled: true,
                component: <DocsAsideColumn>{aside}</DocsAsideColumn>,
              }
        }
      >
        <JsonLd
          data={structuredData(
            page.url,
            page.data.title,
            page.data.description,
            page.slugs,
            item,
            block,
          )}
        />
        <DocsTitle
          className={
            fresh || proType === "game" ? "flex items-center gap-3" : undefined
          }
        >
          {page.data.title}
          {fresh ? <NewBadge /> : null}
          {/* The Games page under Explore Pro wears the Games badge, as Pro's game guides do. */}
          {proType === "game" ? (
            <ProBadge tone="games" label="Games" className="tracking-normal" />
          ) : null}
        </DocsTitle>
        <DocsDescription>{page.data.description}</DocsDescription>
        {/* Guides and component pages name their author and their last real change (A7 in docs/seo/CHANGELOG-2026-11.md). */}
        {item ||
        page.url.startsWith("/docs/guides/") ||
        page.url === "/docs/liquid-glass" ? (
          <Byline path={page.url} />
        ) : null}
        {/* The page body opens on Preview and Code, with the install line right under them (components/docs/showcase.tsx), then the facts. */}
        {isIndex ? (
          <div className="not-prose mb-10">
            <ShowcaseGrid items={getRegistryIndex()} />
          </div>
        ) : null}
        {isBlocksIndex ? (
          <div className="not-prose mb-10">
            <BlockGrid cards={blockCards()} narrow />
          </div>
        ) : null}
        {proType === "game" ? (
          <GameCardGrid />
        ) : proType ? (
          <ProCardGrid type={proType} />
        ) : null}
        <DocsBody>
          <MDX
            components={getMDXComponents({
              a: createRelativeLink(source, page),
              ...(item
                ? {
                    Showcase: (props: ShowcaseProps) => (
                      <Showcase {...props} poster={posterFor(item)} />
                    ),
                  }
                : {}),
            })}
          />
          {item ? <PieceInstall item={item} /> : null}
          {block ? <PieceInstall item={block} /> : null}
          {item ? <PieceRelated item={item} /> : null}
          {related.length ? (
            <section
              className="not-prose mt-16"
              aria-labelledby="related-heading"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 id="related-heading" className="t-h3">
                  More patterns
                </h2>
                <a
                  href="/patterns"
                  className="u-link text-[13px] font-medium text-foreground"
                >
                  All patterns →
                </a>
              </div>
              <div className="mt-5">
                <BlockGrid cards={related} filters={false} limit={3} narrow />
              </div>
            </section>
          ) : null}
        </DocsBody>
      </DocsPage>
    </DoorLock>
  );
}

type ShowcaseProps = Parameters<typeof Showcase>[0];

/** A piece's still for its Showcase (lib/piece-media.ts), with alt text and a caption written for that piece. */
function posterFor(item: RegistryIndexEntry): ShowcaseProps["poster"] {
  const media = pieceImage(item);
  if (!media) return undefined;
  const phrase = piecePhrase(item);
  const what =
    phrase.toLowerCase() === item.title.toLowerCase()
      ? "SwiftUI component"
      : `SwiftUI ${phrase}`;
  return {
    light: media.light,
    dark: media.dark,
    width: media.width,
    height: media.height,
    alt: pieceImageAlt(item, "light"),
    altDark: pieceImageAlt(item, "dark"),
    caption: `${item.title}, a ${what} for iOS ${item.minIOSVersion.replace(/\.0$/, "")}+, in its live preview. Open Code for the Swift source.`,
  };
}

export async function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();
  const item = page.data.piece ? getRegistryItem(page.data.piece) : null;
  const shut = doorMetadata(doorOf(item?.added), page.url);
  if (shut) return shut;
  // Canonical, share tags and a snippet-length description for every docs and piece page. A piece
  // page is titled with what people search for ("Swipe Deck: SwiftUI Swipeable Card Stack").
  // A pattern is titled as the section it is ("Sign In: SwiftUI Sign In Pattern").
  if (page.data.block || page.data.proBlock) {
    const title = `${page.data.title}: SwiftUI ${page.data.title} Pattern${page.data.proBlock ? " (Pro)" : ""}`;
    return pageMetadata({
      title,
      description: page.data.description ?? site.description,
      path: page.url,
      type: "article",
    });
  }
  if (item) {
    const { title, absolute } = pieceTitle(item);
    const media = pieceImage(item);
    return pageMetadata({
      title,
      absoluteTitle: absolute,
      description: pieceDescription(item),
      path: page.url,
      image: media ? new URL(media.og, site.url).href : item.preview.poster,
      type: "article",
    });
  }
  return pageMetadata({
    title: page.data.title,
    description: page.data.description ?? site.description,
    path: page.url,
    type: page.data.index ? "website" : "article",
  });
}

/** Docs section names for breadcrumbs, by first path segment. */
const SECTIONS: Record<string, [string, string]> = {
  components: ["Components", "/components"],
  patterns: ["Patterns", "/patterns"],
  guides: ["Guides", "/docs/guides"],
};

/**
 * Structured data for a docs page. A piece is SoftwareSourceCode (what it is, in which language,
 * for which platform, under which license, where the source lives); a guide or reference page is a
 * TechArticle. Both carry the breadcrumb trail up through the category hub or docs section.
 */
function structuredData(
  path: string,
  title: string,
  description: string | undefined,
  slugs: string[],
  item: RegistryIndexEntry | null,
  block: BlockIndexEntry | null = null,
) {
  const url = new URL(path, site.url).href;
  const trail: [string, string][] = [["SwiftPieces", "/"]];
  if (block) {
    trail.push(
      ["Patterns", "/patterns"],
      [blockCategories[block.category].title, "/patterns"],
      [block.title, path],
    );
    return {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "SoftwareSourceCode",
          "@id": `${url}#code`,
          name: `${block.title}: SwiftUI ${block.title} Pattern`,
          alternateName: block.name,
          description: block.description,
          url,
          programmingLanguage: { "@type": "ComputerLanguage", name: "Swift" },
          runtimePlatform: `iOS ${block.minIOSVersion}+`,
          version: block.version,
          keywords: ["SwiftUI", "block", ...block.tags].join(", "),
          codeRepository: `${site.github}/blob/develop/${block.files[0].path}`,
          license: `${site.url}/license`,
          isAccessibleForFree: true,
          isPartOf: { "@id": WEBSITE_ID },
          publisher: { "@id": ORG_ID },
        },
        breadcrumbJsonLd(trail),
      ],
    };
  }
  if (item) {
    const hub = getHub(categories[item.category].slug);
    trail.push(
      ["Components", "/components"],
      [
        hub?.name ?? categories[item.category].title,
        categoryHubPath(item.category),
      ],
      [item.title, path],
    );
    const media = pieceImage(item);
    const image = media
      ? [
          {
            "@type": "ImageObject",
            "@id": `${url}#preview`,
            contentUrl: new URL(media.light, site.url).href,
            url: new URL(media.light, site.url).href,
            width: media.width,
            height: media.height,
            caption: pieceImageAlt(item, "light"),
          },
          {
            "@type": "WebPage",
            "@id": `${url}#webpage`,
            url,
            name: `${item.title}: SwiftUI ${piecePhrase(item)}`,
            primaryImageOfPage: { "@id": `${url}#preview` },
            mainEntity: { "@id": `${url}#code` },
            isPartOf: { "@id": WEBSITE_ID },
          },
        ]
      : [];
    return {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "SoftwareSourceCode",
          "@id": `${url}#code`,
          name: `${item.title}: SwiftUI ${piecePhrase(item)}`,
          alternateName: item.name,
          description: item.description,
          url,
          ...(media
            ? { image: { "@id": `${url}#preview` } }
            : item.preview.poster
              ? { image: item.preview.poster }
              : {}),
          author: { "@id": AUTHOR_ID },
          programmingLanguage: { "@type": "ComputerLanguage", name: "Swift" },
          runtimePlatform: `iOS ${item.minIOSVersion}+`,
          version: item.version,
          keywords: ["SwiftUI", ...item.tags].join(", "),
          codeRepository: `${site.github}/blob/develop/${item.files[0].path}`,
          license: `${site.url}/license`,
          isAccessibleForFree: true,
          isPartOf: { "@id": WEBSITE_ID },
          targetProduct: { "@id": SOFTWARE_ID },
          publisher: { "@id": ORG_ID },
        },
        ...image,
        authorJsonLd(),
        breadcrumbJsonLd(trail),
      ],
    };
  }
  const guide =
    path.startsWith("/docs/guides/") || path === "/docs/liquid-glass";
  const modified = (lastmod as Record<string, string>)[path];
  const section = SECTIONS[slugs[0] ?? ""];
  if (section && slugs.length > 1) trail.push(section);
  trail.push([title, path]);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TechArticle",
        "@id": `${url}#article`,
        headline: title,
        ...(description ? { description } : {}),
        url,
        inLanguage: "en",
        isPartOf: { "@id": WEBSITE_ID },
        author: guide ? { "@id": AUTHOR_ID } : { "@id": ORG_ID },
        ...(guide && modified ? { dateModified: modified } : {}),
        publisher: { "@id": ORG_ID },
      },
      ...(guide ? [authorJsonLd()] : []),
      breadcrumbJsonLd(trail),
      ...(slugs.join("/") === "choosing" ? [faqJsonLd(choosingFaqs)] : []),
    ],
  };
}
