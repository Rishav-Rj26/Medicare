import express from "express";
import {
  createService,
  deleteService,
  getServiceById,
  getServices,
  updateService,
} from "../controllers/serviceController.js";
import adminAuth from "../middlewares/adminAuth.js";
import upload, { autoCleanupTempFiles } from "../middlewares/multer.js";

const serviceRouter = express.Router();

serviceRouter.get("/", getServices);
serviceRouter.get("/:id", getServiceById);
serviceRouter.post("/", adminAuth, autoCleanupTempFiles, upload.single("image"), createService);
serviceRouter.put("/:id", adminAuth, autoCleanupTempFiles, upload.single("image"), updateService);
serviceRouter.delete("/:id", adminAuth, deleteService);

export default serviceRouter;
