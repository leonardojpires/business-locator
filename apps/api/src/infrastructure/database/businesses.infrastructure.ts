import type { Dictionary } from "crawlee";
import {
  type Pool,
  type PoolConnection,
  type RowDataPacket,
} from "mysql2/promise";
import { BusinessData } from "../../domain/entities/business.domain.js";

export interface NewBusinessData {
  url: string;
  name: string | null;
  address: string | null;
  city: string | null;
  department: string | null;
}

export class DatabaseReadError extends Error {
  constructor(options?: ErrorOptions) {
    super("Failed to read business records from the database.", options);
    this.name = "DatabaseReadError";
  }
}

export class DatabaseWriteError extends Error {
  constructor(options?: ErrorOptions) {
    super("Failed to insert business records into the database", options);
    this.name = "DatabaseWriteError";
  }
}

export class BusinessInfrastructure {
  constructor(private pool: Pool) {}

  async saveRecords(records: NewBusinessData[]) {
    let conn: PoolConnection | undefined;
    try {
      conn = await this.pool.getConnection();
      await conn.beginTransaction();

      const added_on = new Date();

      for (const record of records) {
        console.log(`Inserting ${record.name} record into the database`);
        await conn.execute(
          "INSERT INTO records (url, name, address, city, department, added_on) VALUES (?, ?, ?, ?, ?, ?)",
          [
            record.url,
            record.name,
            record.address,
            record.city,
            record.department,
            added_on,
          ],
        );
      }
      console.log("Records added sucessfuly!");
      await conn.commit();
    } catch (error: unknown) {
      await conn?.rollback();
      throw new DatabaseWriteError({ cause: error });
    } finally {
      conn?.release();
    }
  }

  async readRecords(): Promise<RowDataPacket[]> {
    let conn: PoolConnection | undefined;

    try {
      conn = await this.pool.getConnection();
      const [rows] = await conn.execute<RowDataPacket[]>(
        "SELECT * FROM records",
      );

      return rows;
    } catch (error: unknown) {
      throw new DatabaseReadError({ cause: error });
    } finally {
      conn?.release();
    }
  }

  async findExistingUrls() {
    let conn: PoolConnection | undefined;

    try {
      conn = await this.pool.getConnection();
      const [rows] = await conn.execute<RowDataPacket[]>(
        "SELECT url FROM records",
      );

      return rows;
    } catch (error: unknown) {
      throw new DatabaseReadError({ cause: error });
    } finally {
      conn?.release();
    }
  }
}
