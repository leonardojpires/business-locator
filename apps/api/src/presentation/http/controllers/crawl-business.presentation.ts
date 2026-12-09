import { Request, Response } from "express";
import { BusinessCrawlerService } from "../../../application/services/crawl-businesses.service.js";
import {
  DatabaseReadError,
  DatabaseWriteError,
} from "../../../infrastructure/database/businesses.infrastructure.js";

export class CrawlingBusinessController {
  constructor(private businessCrawlerService: BusinessCrawlerService) {
    this.businessCrawlerService = businessCrawlerService;
  }

  loadBusinesses = async (_req: Request, res: Response) => {
    try {
      const businesses = await this.businessCrawlerService.loadBusinesses([
        "https://www.infoempresas.com.pt/Distrito_AVEIRO.html",
      ]);

      return res.status(201).json({
        businesses,
      });
    } catch (error: unknown) {
      if (
        error instanceof DatabaseReadError ||
        error instanceof DatabaseWriteError
      ) {
        console.error("Business database operation failed: ", error);

        return res.status(500).json({
          error: "BUSINESS_STORAGE_ERROR",
          message: "Business data is temporarily unavailable.",
        });
      }
      return res.status(500).json({
        error: "INTERNAL_ERROR",
        message:
          error instanceof Error
            ? error.message
            : "The crawl failed. Please try again.",
      });
    }
  };

  crawl = async (_req: Request, res: Response) => {
    try {
      const businesses = await this.businessCrawlerService.crawl([
        "https://www.infoempresas.com.pt/Distrito_AVEIRO.html",
      ]);

      return res.status(201).json({
        businesses,
      });
    } catch (error: unknown) {
      if (
        error instanceof DatabaseReadError ||
        error instanceof DatabaseWriteError
      ) {
        console.error("Business database operation failed: ", error);

        return res.status(500).json({
          error: "BUSINESS_STORAGE_ERROR",
          message: "Business data is temporarily unavailable.",
        });
      }
      return res.status(500).json({
        error: "INTERNAL_ERROR",
        message:
          error instanceof Error
            ? error.message
            : "The crawl failed. Please try again.",
      });
    }
  };
}
