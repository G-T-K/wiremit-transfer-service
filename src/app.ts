import express from "express";
import cors from "cors";
import transfersRouter from "./routes/transfers.routes";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api", transfersRouter);

app.use((req, res) => {
    res.status(404).json({
        error: "Route not found",
    });
});

export default app;