import { Router, Request, Response } from "express";
import { z } from "zod";
import { pool } from "../config/database";
import { calculateFee } from "../services/fee.service";
import type { PoolClient } from "pg";

const router = Router();

const transferSchema = z.object({
    customerId: z.number().int().positive(),
    recipientId: z.number().int().positive(),
    amount: z.number().finite().min(10).max(1000)
});

const validStatuses = [
    "PENDING",
    "PAID",
    "FAILED",
    "CANCELLED"
] as const;

// GET /api/health
router.get("/health", async (_req: Request, res: Response) => {
    try {
        await pool.query("SELECT 1");

        return res.status(200).json({
            status: "ok"
        });
    } catch {
        return res.status(503).json({
            status: "error",
            message: "Database unavailable"
        });
    }
});

// POST /api/transfers
router.post("/transfers", async (req: Request, res: Response) => {
    const validation = transferSchema.safeParse(req.body);

    if (!validation.success) {
        return res.status(400).json({
            error: "Invalid transfer details",
            details: validation.error.issues
        });
    }

    const { customerId, recipientId, amount } = validation.data;

    let client: PoolClient | undefined;

    try {
      client = await pool.connect();

    await client.query("BEGIN");

        const customer = await client.query(
            "SELECT id FROM customers WHERE id = $1 FOR KEY SHARE",
            [customerId]
        );

        if (customer.rowCount === 0) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                error: "Customer does not exist"
            });
        }

        const recipient = await client.query(
            `SELECT id FROM recipients
             WHERE id = $1 AND customer_id = $2
             FOR KEY SHARE`,
            [recipientId, customerId]
        );

        if (recipient.rowCount === 0) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                error: "Recipient does not belong to this customer"
            });
        }

        const fee = calculateFee(amount);
        const total = Math.round(amount * 100 + fee * 100) / 100;

        const result = await client.query(
            `INSERT INTO transfers
             (customer_id, recipient_id, amount, fee, total, status)
             VALUES ($1, $2, $3, $4, $5, 'PENDING')
             RETURNING *`,
            [customerId, recipientId, amount, fee, total]
        );

        await client.query("COMMIT");

        return res.status(201).json({
            message: "Transfer created successfully",
            transfer: result.rows[0]
        });

    } catch (error) {
    if (client) {
        await client.query("ROLLBACK").catch(() => undefined);
    }

    console.error("Transfer creation failed:", error);

    return res.status(500).json({
        error: "Unable to create transfer"
    });

} finally {
    client?.release();
}
});

// GET /api/transfers/:id
router.get("/transfers/:id", async (req: Request, res: Response) => {
    const id = String(req.params.id);

    if (!/^[1-9]\d*$/.test(id)) {
        return res.status(400).json({
            error: "Invalid transfer ID"
        });
    }

    try {
        const result = await pool.query(
            "SELECT * FROM transfers WHERE id = $1",
            [id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                error: "Transfer not found"
            });
        }

        return res.status(200).json(result.rows[0]);

    } catch (error) {
        console.error("Transfer retrieval failed:", error);

        return res.status(500).json({
            error: "Unable to retrieve transfer"
        });
    }
});

// PATCH /api/transfers/:id/cancel
router.patch(
    "/transfers/:id/cancel",
    async (req: Request, res: Response) => {
        const id = String(req.params.id);

        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({
                error: "Invalid transfer ID"
            });
        }

        let client: PoolClient | undefined;

    try {
    client = await pool.connect();

    await client.query("BEGIN");

            const result = await client.query(
                `UPDATE transfers
                 SET status = 'CANCELLED'
                 WHERE id = $1 AND status = 'PENDING'
                 RETURNING *`,
                [id]
            );

            if (result.rowCount === 0) {
                const existing = await client.query(
                    "SELECT status FROM transfers WHERE id = $1",
                    [id]
                );

                await client.query("ROLLBACK");

                if (existing.rowCount === 0) {
                    return res.status(404).json({
                        error: "Transfer not found"
                    });
                }

                return res.status(409).json({
                    error: "Only pending transfers can be cancelled"
                });
            }

            await client.query("COMMIT");

            return res.status(200).json({
                message: "Transfer cancelled successfully",
                transfer: result.rows[0]
            });

        } catch (error) {
    if (client) {
        await client.query("ROLLBACK").catch(() => undefined);
    }

    console.error("Transfer cancellation failed:", error);

    return res.status(500).json({
        error: "Unable to cancel transfer"
    });

} finally {
    client?.release();
}
    }
);

// GET /api/customers/:id/transfers
router.get(
    "/customers/:id/transfers",
    async (req: Request, res: Response) => {
        const customerId = String(req.params.id);
        const status = req.query.status;

        if (!/^[1-9]\d*$/.test(customerId)) {
            return res.status(400).json({
                error: "Invalid customer ID"
            });
        }

        if (
            status !== undefined &&
            (typeof status !== "string" ||
             !validStatuses.includes(status as typeof validStatuses[number]))
        ) {
            return res.status(400).json({
                error: "Invalid transfer status filter"
            });
        }

        try {
            const customer = await pool.query(
                "SELECT id FROM customers WHERE id = $1",
                [customerId]
            );

            if (customer.rowCount === 0) {
                return res.status(404).json({
                    error: "Customer not found"
                });
            }

            const result = status
                ? await pool.query(
                    `SELECT * FROM transfers
                     WHERE customer_id = $1 AND status = $2
                     ORDER BY created_at DESC`,
                    [customerId, status]
                )
                : await pool.query(
                    `SELECT * FROM transfers
                     WHERE customer_id = $1
                     ORDER BY created_at DESC`,
                    [customerId]
                );

            return res.status(200).json({
                customerId,
                count: result.rowCount,
                transfers: result.rows
            });

        } catch (error) {
            console.error("Customer transfers retrieval failed:", error);

            return res.status(500).json({
                error: "Unable to retrieve customer transfers"
            });
        }
    }
);

export default router;