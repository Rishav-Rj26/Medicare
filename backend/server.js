import express from 'express';
import cors from 'cors';
import 'dotenv/config';

import { clerkMiddleware } from '@clerk/express'
import { connectDB } from './config/db.js';

const app = express();
const port = process.env.PORT || 4000;

// Middlewares
app.use(cors());
app.use(clerkMiddleware());
app.use(express.json({limit: "20mb"}));
app.use(express.urlencoded({ limit: "20mb", extended: true}));

// Routes

app.get('/', (req,res) => {
    res.send("API WORKING");
});

try {
    await connectDB();
    app.listen(port, () => {
        console.log(`Server Started on http://localhost:${port}`);
    });
} catch (error) {
    console.error("Unable to start server:", error.message);
    process.exitCode = 1;
}