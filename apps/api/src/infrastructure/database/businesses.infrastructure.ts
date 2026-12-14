import {
  type Pool,
  type PoolConnection,
  type RowDataPacket,
} from "mysql2/promise";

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

  async readTotalRows() {
    let conn: PoolConnection | undefined;
    
    try {
      conn = await this.pool.getConnection();
      const [rows] = await conn.execute<RowDataPacket[]>(
        'SELECT COUNT(*) AS total_items FROM records'
      );

      const totalItems = Number(rows[0]?.total_items);

      return totalItems;
    } catch(error: unknown) {
      throw new DatabaseReadError({ cause: error });
    } finally {
      conn?.release();
    }
  }

  async readRecords(limit: number, offset: number): Promise<RowDataPacket[]> {
    let conn: PoolConnection | undefined;

    try {
      conn = await this.pool.getConnection();
      const [rows] = await conn.execute<RowDataPacket[]>(
        `SELECT * 
        FROM records
        ORDER BY name
        LIMIT ? OFFSET ?
        `,
        [limit, offset]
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
