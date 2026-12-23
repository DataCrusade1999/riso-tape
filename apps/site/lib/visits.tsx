"use client";
import { Analytics } from "@vercel/analytics/next";

/** The address to count: without what follows "#", where a code link holds its code (play/link.ts). */
export const counted = <E extends { url: string }>(event: E): E => ({ ...event, url: event.url.split("#")[0]! });

/** Counts visits, without cookies. Its script exists only on Vercel. */
export const Visits = () => <Analytics beforeSend={counted} />;
