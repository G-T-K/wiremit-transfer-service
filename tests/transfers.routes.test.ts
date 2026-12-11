import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";

// Mock the database so tests do not depend on PostgreSQL.
const { pool } = vi.hoisted(() => ({
    pool: {
        query: vi.fn(),
        connect: vi.fn()
    }
}));

vi.mock("../src/config/database", () => ({
    pool
}));

import app from "../src/app";

describe("Transfer API", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("should return healthy status when database is available", async () => {
        pool.query.mockResolvedValue({
            rows: [{ result: 1 }],
            rowCount: 1
        });

        const response = await request(app).get("/api/health");

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            status: "ok"
        });
    });

    it("should reject a transfer below the minimum amount", async () => {
        const response = await request(app)
            .post("/api/transfers")
            .send({
                customerId: 1,
                recipientId: 1,
                amount: 5
            });

        expect(response.status).toBe(400);
        expect(response.body.error).toBe("Invalid transfer details");

        // Invalid input must be rejected before accessing the database.
        expect(pool.connect).not.toHaveBeenCalled();
    });

    it("should retrieve an existing transfer", async () => {
        const transfer = {
            id: 1,
            customer_id: 1,
            recipient_id: 1,
            amount: "100.00",
            fee: "3.00",
            total: "103.00",
            status: "PENDING"
        };

        pool.query.mockResolvedValue({
            rows: [transfer],
            rowCount: 1
        });

        const response = await request(app).get("/api/transfers/1");

        expect(response.status).toBe(200);
        expect(response.body).toEqual(transfer);
    });

    it("should return 404 when a transfer does not exist", async () => {
        pool.query.mockResolvedValue({
            rows: [],
            rowCount: 0
        });

        const response = await request(app).get("/api/transfers/99999");

        expect(response.status).toBe(404);
        expect(response.body.error).toBe("Transfer not found");
    });
});