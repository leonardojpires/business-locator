import { Dictionary, log, PlaywrightCrawler, RequestQueue } from "crawlee";
import { router } from "./routes.crawler.js";
import { request } from "node:http";

// log.setLevel(log.LEVELS.DEBUG);

// log.debug('Setting up Crawler...');

export interface IBusinessCrawler {
  crawl(url: string[]): Promise<Dictionary[]>;
}

export class BusinessCrawler implements IBusinessCrawler {
  private requestQueue: Promise<RequestQueue>;
  private readonly queueName: string;

  constructor() {
    this.queueName = "empresas-aveiro";
    this.requestQueue = RequestQueue.open(this.queueName);
  }

  private async checkQueue(startUrls: string[]) {
    let queue = await this.requestQueue;
    const info = await queue.getInfo();

    if (await queue.isFinished() && (info?.totalRequestCount ?? 0) > 0) {
        await queue.drop();
        this.requestQueue = RequestQueue.open(this.queueName);
        queue = await this.requestQueue;
    }

    if (await queue.isFinished()) {
        await queue.addRequests(startUrls.map((url) => ({ url })));
    }

    return queue;
  }

  async crawl(urls: string[]): Promise<Dictionary[]> {
    const requestQueue = await this.checkQueue(urls);
    let processed = 0;
    let crawler: PlaywrightCrawler;

    // await requestQueue.addRequests(urls.map((url) => ({
    //     url
    // })));

    crawler = new PlaywrightCrawler({
      requestQueue,
      maxConcurrency: 1,
      requestHandler: async (context) => {
        await router(context);

        if (++processed >= 30) {
            crawler.stop();
        }
      },
    //   maxRequestsPerCrawl: 30,
    });

    await crawler.run();

    // console.log({
    //   pending: await requestQueue.getPendingCount(),
    //   handled: await requestQueue.handledCount(),
    //   finished: await requestQueue.isFinished(),
    //   info: await requestQueue.getInfo(),
    // });

    const { items } = await crawler.getData();
    return items;
  }
}
