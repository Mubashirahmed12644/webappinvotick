// A Premium stamp stays off what a free account prints. The app saves such a stamp for a free account (Premium is asked
// at Send, Download and Print there), and the stamp syncs, so the web has to leave it off itself.
//
// The app's rule, mirrored (invoice-kmp-app: StampDesignTag and StampDesigns): a saved stamp says which design it was
// drawn from in its own `description`, as `design:<key>`; a design is Premium unless it is one of the four free ones.
// A stamp with no tag, or a design this list does not know (a newer app), is not Premium: a check that cannot tell fails
// open, as the app's does. A design added in the app is added here too.

const PREMIUM_STAMP_DESIGNS = new Set(
  (
    "roundClassic roundThin roundArabic roundUrdu roundMono roundDate ovalCompany ovalReceived address addressArabic " +
    "forSignature proprietor paidDate receivedLines boxApproved barsApproved perforated rubberReceived urduPaid " +
    "arabicPaid dater triangle vintage thanks boldInvoice boldThankPaid boldFullyPaid boldTaxInvoice boldPaidBox " +
    "boldInvoiceBars boldBanner boldPaidOff boldCompany boldDatePaid boldOval boldDiamond boldWavy boldSolidDisc " +
    "boldPaidFull"
  ).split(" "),
);

export function isPremiumStamp(description: string | null | undefined): boolean {
  return !!description?.startsWith("design:") && PREMIUM_STAMP_DESIGNS.has(description.slice("design:".length));
}

/** Whether this stamp's picture is left off. `premium` is the account's; null means the server could not say. */
export function withheldStamp(description: string | null | undefined, premium: boolean | null): boolean {
  return premium === false && isPremiumStamp(description);
}
