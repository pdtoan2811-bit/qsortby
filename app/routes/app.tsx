import type { HeadersFunction, LoaderFunctionArgs } from "@remix-run/node";
import { Link, Outlet, useLoaderData, useRouteError } from "@remix-run/react";
import { boundary } from "@shopify/shopify-app-remix/server";
import { AppProvider } from "@shopify/shopify-app-remix/react";
import { NavMenu } from "@shopify/app-bridge-react";
import polarisStyles from "@shopify/polaris/build/esm/styles.css?url";

import { authenticate } from "../shopify.server";

export const links = () => [{ rel: "stylesheet", href: polarisStyles }];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);

  return { apiKey: process.env.SHOPIFY_API_KEY || "" };
};

export default function App() {
  const { apiKey } = useLoaderData<typeof loader>();

  return (
    <AppProvider isEmbeddedApp apiKey={apiKey}>
      {/*
        The first link (rel="home") is the app title in the Shopify admin nav.
        It points at the Dashboard. The remaining links are the menu slots.
      */}
      <NavMenu>
        <Link to="/app" rel="home">
          Dashboard
        </Link>
        <Link to="/app/collections">Collections</Link>
        <Link to="/app/segment-rules">Segment Rules</Link>
        <Link to="/app/analytics">Analytics</Link>
        <Link to="/app/insights">Insights</Link>
        <Link to="/app/settings">Settings</Link>
        <Link to="/app/plans">Plans &amp; Billing</Link>
      </NavMenu>
      <Outlet />
      {/* Bottom breathing room so page content never sits flush against the viewport edge. */}
      <div style={{ height: "var(--p-space-1600)" }} aria-hidden />
    </AppProvider>
  );
}

// Shopify needs Remix to catch some thrown responses, so that their headers are included in the response.
export function ErrorBoundary() {
  return boundary.error(useRouteError());
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
