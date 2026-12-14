import type { IBusinessCrawler } from "../../infrastructure/crawlers/business.crawler.js";
import type {
  BusinessInfrastructure,
  NewBusinessData,
} from "../../infrastructure/database/businesses.infrastructure.js";

export class BusinessCrawlerService {
  constructor(
    private businessCrawlerRepository: IBusinessCrawler,
    private businessInfrastructureRepository: BusinessInfrastructure,
  ) {
    this.businessCrawlerRepository = businessCrawlerRepository;
    this.businessInfrastructureRepository = businessInfrastructureRepository;
  }

  async loadTotalBusiness() {
    let totalRecords = await this.businessInfrastructureRepository.readTotalRows();

    return totalRecords;
  }

  async loadBusinesses(limit: number, offset: number) {
    let records = await this.businessInfrastructureRepository.readRecords(limit, offset);

    // if (!records || records.length === 0) console.log("There are logs in the database.");

    return records;
  }

  async crawl(url: string[]) {
    if (!url || url.length === 0)
      throw new Error(
        "A URL is required to proceed with the crawling process.",
      );

    console.log("No logs in the database. Crawling...");

    const existingUrlsObject =
      await this.businessInfrastructureRepository.findExistingUrls();
    const existingUrls = existingUrlsObject.map((business) => business.url);

    const seenUrls = new Set(existingUrls);

    const items = await this.businessCrawlerRepository.crawl(url);

    const businesses: NewBusinessData[] = items.map((item) => ({
      url: item.url,
      name: item.name,
      address: item.address,
      city: item.city,
      department: item.department,
    }));

    const newBusinesses = businesses.filter((business) => {
      if (seenUrls.has(business.url)) return false;

      seenUrls.add(business.url);
      return true;
    });

    // console.log({
    //   scrapedItems: items.length,
    //   existingUrls: existingUrls.length,
    //   newBusinesses: newBusinesses.length,
    // });

    await this.businessInfrastructureRepository.saveRecords(newBusinesses);
    return newBusinesses;
  }
}
