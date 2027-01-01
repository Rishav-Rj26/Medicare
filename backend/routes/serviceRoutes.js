import express from "express";
import {
  createService,
  deleteService,
  getServiceById,
  getServices,
  updateService,
} from "../controllers/serviceController.js";
import upload, { autoCleanupTempFiles } from "../middlewares/multer.js";

const serviceRouter = express.Router();

serviceRouter.get("/", getServices);
serviceRouter.get("/:id", getServiceById);
serviceRouter.post("/", autoCleanupTempFiles, upload.single("image"), createService);
serviceRouter.put("/:id", autoCleanupTempFiles, upload.single("image"), updateService);
serviceRouter.delete("/:id", deleteService);

export default serviceRouter;
