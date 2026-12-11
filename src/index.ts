import app from "./app";
import { pool } from "./config/database";

const PORT = Number(process.env.PORT) || 3000;

const startServer = async () => {
    try {
        await pool.query("SELECT 1");

        console.log("Database connection established");

        app.listen(PORT, () => {
            console.log(`Wiremit Transfer API running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Failed to start application:", error);
        await pool.end();
        process.exit(1);
    }
};

startServer();