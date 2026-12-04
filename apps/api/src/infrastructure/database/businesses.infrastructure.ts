import type { Dictionary } from "crawlee";
import { RowDataPacket, type Pool } from "mysql2/promise";
import { BusinessData } from "../../domain/entities/business.domain.js";


export class BusinessInfrastructure {
    constructor(private pool: Pool) {};

    async saveRecords(records: BusinessData[]) {
        const conn = await this.pool.getConnection();

        try {
            await conn.beginTransaction();

            const added_on = new Date();

            for (const record of records) {
                console.log(`Inserting ${record.name} record into the database`)
                await conn.execute(
                    "INSERT INTO records (url, name, address, city, department, added_on) VALUES (?, ?, ?, ?, ?, ?)", 
                    [
                        record.url,
                        record.name,
                        record.address,
                        record.city,
                        record.department,
                        added_on
                    ]
                )
                console.log("Records added sucessfuly!");
            }
            await conn.commit();
        } catch(error: unknown) {
            await conn.rollback();
        } finally {
            conn.release();
        }
    }

    async readRecords() {
        const conn = await this.pool.getConnection();

        try {
            const [rows] = await conn.execute<RowDataPacket[]>(
                "SELECT * FROM records"
            );

            return rows;
        } catch(error: unknown) {
            console.log(error);
        } finally {
            conn.release();
        }
    }
}
