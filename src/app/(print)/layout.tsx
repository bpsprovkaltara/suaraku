import "@/presentation/styles/chrome.css";

// Standalone layout for printable report pages — no AppShell, no sidebar,
// no topbar. Renders the report document with its own professional typography
// and print-optimised CSS (.rpt-* classes in chrome.css).
export default function PrintLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return <div className="rpt-root">{children}</div>;
}
