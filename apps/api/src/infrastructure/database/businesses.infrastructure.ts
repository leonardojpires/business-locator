import type { Dictionary } from "crawlee";
import type { Pool } from "mysql2/promise";


export class BusinessInfrastructure {
    constructor(private pool: Pool) {};

    async saveRecords(records: Dictionary) {
        const conn = await this.pool.getConnection();

        try {
            await conn.beginTransaction();

            // Temporarily logging each record
            console.log(records);

        } catch(error: unknown) {
            await conn.rollback();
        } finally {
            conn.release();
        }
    }
}