"use client";
import { createContext, useContext } from "react";
import { BUSINESS_INFO } from "@/lib/constants/business";
import type { SiteInfo } from "@/lib/site";
const Ctx = createContext<SiteInfo>(BUSINESS_INFO as unknown as SiteInfo);
export const SiteProvider = ({ value, children }: { value: SiteInfo; children: React.ReactNode }) => <Ctx.Provider value={value}>{children}</Ctx.Provider>;
export const useSite = () => useContext(Ctx);
