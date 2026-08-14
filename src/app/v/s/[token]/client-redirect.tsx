"use client";

import { useEffect } from "react";

export function ClientRedirect({ targetUrl }: { targetUrl: string }) {
	useEffect(() => {
		window.location.replace(targetUrl);
	}, [targetUrl]);

	return null;
}
