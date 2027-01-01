/** The Premium designs that draw their own page, by the header kind their catalogue entry names. */
import type { PremiumDesign } from "./kit";
import { emerald } from "./emerald";
import { poster } from "./poster";
import { navyrail } from "./navyrail";
import { terracotta } from "./terracotta";
import { blueprint } from "./blueprint";
import { tearoff } from "./tearoff";
import { frontpage } from "./frontpage";
import { auroraglow } from "./aurora";

export const PREMIUM: Record<string, PremiumDesign | undefined> = { emerald, poster, navyrail, terracotta, blueprint, tearoff, frontpage, auroraglow };
