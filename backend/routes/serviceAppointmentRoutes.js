import express from "express";
import {
  cancelServiceAppointment,
  confirmServiceAppointmentPayment,
  createServiceAppointment,
  getMyServiceAppointments,
} from "../controllers/serviceAppointmentController.js";
import clerkAuth from "../middlewares/clerkAuth.js";

const serviceAppointmentRouter = express.Router();

serviceAppointmentRouter.post("/", clerkAuth, createServiceAppointment);
serviceAppointmentRouter.get("/me", clerkAuth, getMyServiceAppointments);
serviceAppointmentRouter.get("/confirm", clerkAuth, confirmServiceAppointmentPayment);
serviceAppointmentRouter.patch("/:id/cancel", clerkAuth, cancelServiceAppointment);

export default serviceAppointmentRouter;
