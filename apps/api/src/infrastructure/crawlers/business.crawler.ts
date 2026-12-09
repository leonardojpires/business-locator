import { Dictionary, log, PlaywrightCrawler } from "crawlee";
import { router } from "./routes.crawler.js";
import type { BusinessData } from "../../domain/entities/business.domain.js";

// log.setLevel(log.LEVELS.DEBUG);

// log.debug('Setting up Crawler...');

export interface IBusinessCrawler {
    crawl(url: string[]): Promise<Dictionary[]>
}

export class BusinessCrawler implements IBusinessCrawler {
    private readonly crawler: PlaywrightCrawler;

    constructor() {
        this.crawler = new PlaywrightCrawler({
            requestHandler: router,
            maxRequestsPerCrawl: 100
        });
    }

    async crawl(url: string[]): Promise<Dictionary[]> {
        await this.crawler.run(url);

        const { items } = await this.crawler.getData();
        return items;
    }
}