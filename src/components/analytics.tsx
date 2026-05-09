import Script from "next/script";

function getUmamiScriptUrl() {
  const explicitScriptUrl = process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL?.trim();

  if (explicitScriptUrl) {
    return explicitScriptUrl;
  }

  const analyticsUrl = process.env.NEXT_PUBLIC_UMAMI_URL?.trim();

  if (!analyticsUrl) {
    return "";
  }

  if (analyticsUrl.endsWith(".js")) {
    return analyticsUrl;
  }

  return `${analyticsUrl.replace(/\/+$/, "")}/script.js`;
}

export function Analytics() {
  const websiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID?.trim();
  const scriptUrl = getUmamiScriptUrl();

  if (!websiteId || !scriptUrl) {
    return null;
  }

  return (
    <Script
      id="umami-analytics"
      src={scriptUrl}
      data-website-id={websiteId}
      strategy="afterInteractive"
    />
  );
}
