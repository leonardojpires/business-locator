import type { Business } from "../../domain/entities/business.domain.js";
import { IBusinessCrawler } from "../../infrastructure/crawlers/business.crawler.js";
import type { BusinessInfrastructure } from "../../infrastructure/database/businesses.infrastructure.js";

export class BusinessCrawlerService {
  constructor(
    private businessCrawlerRepository: IBusinessCrawler,
    private businessInfrastructureRepository: BusinessInfrastructure,
  ) {
    this.businessCrawlerRepository = businessCrawlerRepository;
    this.businessInfrastructureRepository = businessInfrastructureRepository;
  }

  async crawl(url: string[]) {
    if (!url || url.length === 0)
      throw new Error(
        "A URL is required to proceed with the crawling process.",
      );

    const businesses = await this.businessCrawlerRepository.crawl(url);

    await this.businessInfrastructureRepository.saveRecords(businesses);

    return businesses;
  }
}
