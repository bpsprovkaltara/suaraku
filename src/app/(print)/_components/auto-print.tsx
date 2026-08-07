"use client";

import { useEffect } from "react";

// Auto-triggers the browser print dialog shortly after the report finishes
// rendering. Extracted as a client component so no dangerouslySetInnerHTML
// is needed.
export function AutoPrint() {
	useEffect(() => {
		const timer = setTimeout(() => window.print(), 300);
		return () => clearTimeout(timer);
	}, []);
	return null;
}
