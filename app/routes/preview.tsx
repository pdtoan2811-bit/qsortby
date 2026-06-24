/**
 * Standalone local preview — renders the same Polaris pages WITHOUT Shopify.
 *
 * No App Bridge, no authentication, no embedding. Run `npm run preview` and
 * open http://localhost:3000/preview to click through the whole UI in a normal
 * browser. The real embedded app lives under /app and is unchanged.
 */
import { forwardRef } from "react";
import { Link as RemixLink, Outlet, useLocation, useNavigate } from "@remix-run/react";
import { AppProvider, Frame, Navigation, Banner, Box } from "@shopify/polaris";
import enTranslations from "@shopify/polaris/locales/en.json";
import polarisStyles from "@shopify/polaris/build/esm/styles.css?url";
import {
  HomeIcon,
  CollectionIcon,
  SortIcon,
  ChartVerticalIcon,
  PersonIcon,
  SettingsIcon,
  CreditCardIcon,
} from "@shopify/polaris-icons";

export const links = () => [{ rel: "stylesheet", href: polarisStyles }];

// Let Polaris `url` props navigate via Remix (SPA) instead of full reloads.
// forwardRef so Polaris's UnstyledLink can attach its ref without warning.
const PolarisLink = forwardRef<HTMLAnchorElement, any>(function PolarisLink(
  { url = "", external, children, ...rest },
  ref,
) {
  if (external || url.startsWith("http") || url.startsWith("mailto:")) {
    return (
      <a ref={ref} href={url} target="_blank" rel="noopener noreferrer" {...rest}>
        {children}
      </a>
    );
  }
  return (
    <RemixLink ref={ref} to={url} {...rest}>
      {children}
    </RemixLink>
  );
});

const NAV = [
  { label: "Dashboard", url: "/preview", icon: HomeIcon },
  { label: "Collections", url: "/preview/collections", icon: CollectionIcon },
  { label: "Segment Rules", url: "/preview/segment-rules", icon: SortIcon },
  { label: "Analytics", url: "/preview/analytics", icon: ChartVerticalIcon },
  { label: "Insights", url: "/preview/insights", icon: PersonIcon },
  { label: "Settings", url: "/preview/settings", icon: SettingsIcon },
  { label: "Plans & Billing", url: "/preview/plans", icon: CreditCardIcon },
];

export default function PreviewLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (url: string) =>
    url === "/preview" ? location.pathname === "/preview" : location.pathname.startsWith(url);

  const navMarkup = (
    <Navigation location={location.pathname}>
      <Navigation.Section
        title="Collection Sorter (preview)"
        items={NAV.map((item) => ({
          label: item.label,
          icon: item.icon,
          selected: isActive(item.url),
          onClick: () => navigate(item.url),
        }))}
      />
    </Navigation>
  );

  return (
    <AppProvider i18n={enTranslations} linkComponent={PolarisLink}>
      <Frame navigation={navMarkup}>
        <Box padding="200" background="bg-surface-secondary">
          <Banner tone="warning">
            Local preview — Shopify is not connected. Data is mocked. The real embedded app runs
            under <code>/app</code> via the Shopify CLI.
          </Banner>
        </Box>
        <Outlet />
        {/* Bottom breathing room so page content never sits flush against the viewport edge. */}
        <div style={{ height: "var(--p-space-1600)" }} aria-hidden />
      </Frame>
    </AppProvider>
  );
}
