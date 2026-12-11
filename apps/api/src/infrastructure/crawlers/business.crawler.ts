import { Dictionary, log, PlaywrightCrawler, RequestQueue } from "crawlee";
import { router } from "./routes.crawler.js";
import { request } from "node:http";

// log.setLevel(log.LEVELS.DEBUG);

// log.debug('Setting up Crawler...');

export interface IBusinessCrawler {
    crawl(url: string[]): Promise<Dictionary[]>
}

export class BusinessCrawler implements IBusinessCrawler {
    private readonly requestQueue: Promise<RequestQueue>;

    constructor() {
        this.requestQueue = RequestQueue.open("c-new-infoempresas-aveiro");
    }

    async crawl(urls: string[]): Promise<Dictionary[]> {
        const requestQueue = await this.requestQueue;

        await requestQueue.addRequests(urls.map((url) => ({
            url
        })));

        const crawler = new PlaywrightCrawler({
            requestQueue,
            requestHandler: router,
            maxRequestsPerCrawl: 30
        });

        await crawler.run();

        const { items } = await crawler.getData();
        return items;
    }
}