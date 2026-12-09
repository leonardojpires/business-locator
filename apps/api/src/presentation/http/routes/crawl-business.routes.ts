import { Router } from "express";
import { BusinessCrawler } from "../../../infrastructure/crawlers/business.crawler.js";
import { BusinessCrawlerService } from "../../../application/services/crawl-businesses.service.js";
import { CrawlingBusinessController } from "../controllers/crawl-business.presentation.js";
import { BusinessInfrastructure } from './../../../infrastructure/database/businesses.infrastructure.js';
import { pool } from "../../../infrastructure/mysql/pool.js";


const crawlBusinessRoute = Router();

const businessInfrastructure = new BusinessInfrastructure(pool);
const crawlBusinessRepository = new BusinessCrawler();
const crawlBusinessService = new BusinessCrawlerService(crawlBusinessRepository, businessInfrastructure);
const crawlBusinessController = new CrawlingBusinessController(crawlBusinessService);

crawlBusinessRoute.get("/", crawlBusinessController.loadBusinesses);
crawlBusinessRoute.get("/crawl", crawlBusinessController.crawl);

export default crawlBusinessRoute;
