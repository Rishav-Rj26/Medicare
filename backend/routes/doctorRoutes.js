import express from "express";
import { createDoctor, getDoctors } from "../controllers/doctorController.js";
import upload, { autoCleanupTempFiles } from "../middlewares/multer.js";

const doctorRouter = express.Router();

doctorRouter.get("/", getDoctors);
doctorRouter.post("/", autoCleanupTempFiles, upload.single("image"), createDoctor);

export default doctorRouter;
