import { Request, Response } from "express";
import { BusinessCrawlerService } from "../../../application/services/crawl-businesses.service.js";
import {
  DatabaseReadError,
  DatabaseWriteError,
} from "../../../infrastructure/database/businesses.infrastructure.js";

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

export class CrawlingBusinessController {
  constructor(private businessCrawlerService: BusinessCrawlerService) {
    this.businessCrawlerService = businessCrawlerService;
  }

  loadBusinesses = async (req: Request, res: Response) => {
    try {
      const page = this.parsePositiveInteger(req.query.page, 1);
      const requestedPageSize = this.parsePositiveInteger(req.query.pageSize, DEFAULT_PAGE_SIZE);

      if (page === null || requestedPageSize === null) {
        return res.status(400).json({
          error: "PAGINATION_VALUE_ERROR",
          message: "Pagination values must be positive"
        });
      }

      const pageSize = Math.min(requestedPageSize, MAX_PAGE_SIZE);
      const offset = (page - 1) * pageSize;

      const totalItems = Number(await this.businessCrawlerService.loadTotalBusiness());
      const totalPages = Math.ceil(totalItems / pageSize);

      if (!Number.isSafeInteger(offset)) return res.status(400).json({ message: "Requested page is too large." });

      const businesses = await this.businessCrawlerService.loadBusinesses(pageSize, offset);
      
      return res.status(201).json({
        businesses,
        pagination: {
          totalPages,
          pageSize,
          totalItems,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1
        }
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

  private parsePositiveInteger(value: unknown, fallback: number): number | null {
    if (value === undefined) return fallback;
    if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) return null;

    const number = Number(value);
    return Number.isSafeInteger(number) ? number : null;
  }
}
