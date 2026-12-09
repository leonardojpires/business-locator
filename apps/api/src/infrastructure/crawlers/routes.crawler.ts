import { createPlaywrightRouter, Dataset } from "crawlee";
import { Locator } from "playwright";

export const router = createPlaywrightRouter();

// CATEGORY pages list activity types and businesses. Follow both kinds of links
// so the crawler can discover more categories and queue individual company pages.
router.addHandler("CATEGORY", async ({ page, enqueueLinks, request, log }) => {
  // Keep the current URL in the log to make pagination and category discovery traceable.
  log.info(`Enqueing pagination for: ${request.url}`);

  // Queue activity links as CATEGORY requests; those pages are handled here again.
  await enqueueLinks({
    selector: '[data-title="Atividades"] > a',
    label: "CATEGORY",
  });

  // Queue company links as DETAIL requests; each opens a single business record.
  await enqueueLinks({
    selector: '[data-title="Empresa"] > a',
    label: "DETAIL",
  });

  await enqueueLinks({
    selector: '.pagination a.next',
    label: 'CATEGORY'
  });
});

// DETAIL pages represent one company. Read its fields and save one dataset record.
router.addHandler("DETAIL", async ({ request, page, log }) => {
  log.info(`DETAIL HANDLER REACHED: ${request.url}`);

  // Use the requested page URL as the source link for this record.
  const url = request.url;
  // Read the business name directly from the page's labeled field.
  const name: string | null = await page
    .locator('[data-title="Nome"]')
    .textContent();
  // Read the complete address, then remove directions text and the district label.
  const full_address: string | null = await page
    .locator('[data-title="Morada"]')
    .textContent()
  const address = full_address
    ?.replace("Como chegar", "")
    .replace("AVEIRO", "")
    .trim();
  // The penultimate comma-separated address segment is treated as the city.
  const city: string | undefined = address
                                    ?.split(",")
                                    .at(-2)
                                    ?.trim();
  // Read the company's activity or department from its labeled field.
  const department: string | null = await page
    .locator('[data-title="Atividade"]')
    .textContent();

  // Bundle the extracted fields into the business record shape used downstream.
  const results = {
    url,
    name,
    address,
    city,
    department,
  };

  // Persist the record in Crawlee's dataset for later retrieval/export.
  await Dataset.pushData(results);
});

// The default handler is used for starting pages without an explicit request label.
router.addDefaultHandler(async ({ request, page, enqueueLinks, log }) => {
  log.debug(`Enqueing categories from page: ${request.url}`);

  // Wait until activity links exist, then queue them as CATEGORY requests.
  await page.waitForSelector('[data-title="Atividades"] > a');
  await enqueueLinks({
    selector: '[data-title="Atividades"] > a',
    label: "CATEGORY",
  });
});
