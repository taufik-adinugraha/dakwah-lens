import type { PDFOptions } from "puppeteer";

/** The sheet of the texts we offer as a PDF: A4, with our address and the page number at the foot, because printed
 *  sheets get mixed up. */
export const TEXT_SHEET: PDFOptions = {
  format: "A4",
  printBackground: true,
  preferCSSPageSize: false,
  margin: { top: "12mm", right: "12mm", bottom: "16mm", left: "12mm" },
  displayHeaderFooter: true,
  headerTemplate: "<span></span>",
  footerTemplate:
    '<div style="width:100%;font:9px sans-serif;color:#555;text-align:center">dakwah-lens.id · <span class="pageNumber"></span> / <span class="totalPages"></span></div>',
};
