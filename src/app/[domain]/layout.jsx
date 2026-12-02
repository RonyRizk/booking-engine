import "../globals.css";
import { headers } from "next/headers";
import { v4 } from "uuid";
import { getExposedProperty } from "../../lib/actions";
import { escapeJsonLd } from "../../lib/jsonld";
import { bookingEngineScriptUrl, isTestingEnvironment } from "../../lib/app-env";
import { isPrintingRequest } from "../../lib/printing-route";

export async function generateMetadata({ params }, parent) {
  if (isPrintingRequest()) {
    return { title: "igloorooms" };
  }
  const parentMetadata = await parent;
  const domain = decodeURIComponent(params.domain).split('.');
  const result = await getExposedProperty({ perma_link: domain[0], aName: "" });
  const previousImages = parentMetadata.openGraph?.images || [];
  const logo = result?.space_theme?.favicon;
  let title = "igloorooms";
  if (result?.name) {
    title = `${result?.name}, ${(result?.country?.name) ?? ""} - Book direct`;
  }

  const galleryImages = result?.images ?? [];
  const propertyName = result?.name ?? 'igloorooms';
  const imageAlt = (img) => (img.tooltip ? `${propertyName} - ${img.tooltip}` : propertyName);
  const structuredImages = galleryImages.flatMap((img) => ([
    {
      url: img.url,
      width: 1800,
      height: 1600,
      alt: imageAlt(img),
      type: 'image/png',
    },
    {
      url: img.url,
      width: 800,
      height: 600,
      alt: imageAlt(img),
      type: 'image/png',
    },
  ]));

  const logoImage = logo
    ? [{ url: logo, alt: propertyName, width: 512, height: 512, type: 'image/png' }]
    : [];

  return {
    metadataBase: new URL(`https://${decodeURIComponent(params.domain)}`),
    title,
    images: structuredImages,
    icons: {
      icon: logo,
    },
    description: `${result?.name}, ${result?.country?.name} prices and availability`,
    openGraph: {
      title,
      images: [
        ...structuredImages,
        ...logoImage,
        ...previousImages,
      ].filter(Boolean),
    },
  };
}
const rootPages = new Set(['/', '/signin', '/booked'])
// Dynamic routes that also need the root-page treatment: /[id]/signin and /[id]/booked.
const rootPagePatterns = [/^\/[^/]+\/(signin|booked)\/?$/]
const isRootPagePath = (path) =>
  rootPages.has(path) || rootPagePatterns.some((re) => re.test(path))
// In testing, /[id] and the /[id]/widget playground show the web components too.
const TESTING_ONLY_PATH = /^\/[^/]+(\/widget)?\/?$/
export default async function layout({ children, params }) {
  // The web-component loader and the JSON-LD structured data belong to the root
  // booking page only, not to any nested route ([id], booked, signin, ...).
  // `x-current-path` is set by src/middleware.js from the pre-rewrite pathname.
  const currentPath = headers().get("x-current-path");
  const isRootPage = isRootPagePath(currentPath);
  // Those testing-only pages get no JSON-LD: it would be the domain's, not their property's.
  const loadsBookingEngine = isRootPage || (isTestingEnvironment() && TESTING_ONLY_PATH.test(currentPath));

  let jsonld = null;
  if (isRootPage) {
    try {
      const domain = decodeURIComponent(params.domain).split(".");
      const property = await getExposedProperty({ perma_link: domain[0], aName: "" });
      jsonld = property?.jsonld ? escapeJsonLd(property.jsonld) : null;
    } catch {
      jsonld = null;
    }
  }
  return (
    <html lang="en" suppressHydrationWarning>
      {loadsBookingEngine && (
        <head>
          <script
            type="module"
            src={`${bookingEngineScriptUrl()}?v=${v4()}`}
            defer
          ></script>
          {jsonld ? (
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: jsonld }}
            />
          ) : null}
        </head>
      )}
      <body>
        {children}
      </body>
    </html>
  );
}
